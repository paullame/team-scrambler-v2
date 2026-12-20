import Papa from "papaparse";
import type { CriteriaField, ParsedCSV, Participant } from "../types.ts";
import { normalizeCriterionValue } from "./criteria.ts";

/**
 * Normalizes a column header for name-column matching: lower-cased with all
 * non-alphanumeric characters stripped, so "First Name", "first_name", and
 * "firstName" all match "firstname".
 */
function normalizeHeader(header: string): string {
  return header.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/**
 * Normalized column names treated as name fields rather than balancing
 * criteria. Includes common real-world export variants ("E-mail Address").
 */
const NAME_COLUMNS = new Set(["firstname", "lastname", "displayname", "name", "fullname", "email", "emailaddress"]);
const MAX_PARTICIPANTS = 5000;

/**
 * Thrown when no column can serve as the people's names. Carries the discovered
 * headers so the UI can offer a manual "which column holds names?" mapping.
 */
export class MissingNameColumnError extends Error {
  readonly headers: string[];

  constructor(headers: string[]) {
    super(`CSV must contain at least one name column. Expected a column like "Name", "First Name", or "Email" — found: ${headers.join(", ") || "(none)"}.`);
    this.name = "MissingNameColumnError";
    this.headers = headers;
  }
}

export interface ParseCSVOptions {
  /** Original header string to treat as the name column (manual mapping). */
  nameColumn?: string;
}

/**
 * Derives a display name from a CSV row. Returns null when no name column has
 * a value for this row, so the caller can count and label fallbacks.
 * Each role accepts its normalized header variants (e.g. email also matches
 * "E-mail Address"). Priority:
 *   0. manual mapping override (options.nameColumn)
 *   1. `displayName` column
 *   2. `firstName` + `lastName`
 *   3. `name` or `fullName`
 *   4. `email`
 */
function resolveDisplayName(row: Record<string, string>, headerByNormalized: Map<string, string>, override?: string): string | null {
  const colByRole = (variants: string[]) => {
    for (const variant of variants) {
      const original = headerByNormalized.get(variant);
      if (original) {
        const value = row[original]?.trim() ?? "";
        if (value) return value;
      }
    }
    return "";
  };

  if (override) {
    const mapped = row[override]?.trim() ?? "";
    if (mapped) return mapped;
  }

  const displayName = colByRole(["displayname"]);
  if (displayName) return displayName;

  const firstName = colByRole(["firstname"]);
  const lastName = colByRole(["lastname"]);
  if (firstName || lastName) {
    return [firstName, lastName].filter(Boolean).join(" ");
  }

  const name = colByRole(["name", "fullname"]);
  if (name) return name;

  return colByRole(["email", "emailaddress"]) || null;
}

/**
 * Converts a camelCase or multi-word column header to a Title-Cased label.
 * e.g. "mancom" → "Mancom", "firstName" → "First Name", "Team Name" → "Team Name"
 */
function toLabel(key: string): string {
  return key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^./, (c) => c.toUpperCase());
}

/**
 * Parses a CSV string into a list of `Participant` objects and `CriteriaField`
 * metadata.
 *
 * @param text - Raw CSV content.
 * @param options - Optional manual name-column mapping.
 * @returns Parsed people, criteria metadata, and the number of rows that needed
 *   the "Person N" fallback label.
 * @throws MissingNameColumnError if no recognisable name column exists.
 * @throws Error for row/header field-count mismatches or too many rows.
 */
export function parseCSV(text: string, options: ParseCSVOptions = {}): ParsedCSV {
  const result = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: true,
    transform: (value) => value.trim(),
  });
  // __parsed_extra (rows with more fields than the header) is an array, not a
  // string — guard the blank-row filter against non-string values.
  const rows = result.data.filter((row) => Object.values(row).some((value) => typeof value === "string" && value.trim().length > 0));

  if (rows.length > MAX_PARTICIPANTS) {
    throw new Error(`CSV contains ${rows.length} rows. Reduce it to ${MAX_PARTICIPANTS} participants or fewer and try again.`);
  }

  if (rows.length === 0) {
    return { people: [], criteria: [], nameFallbacks: 0 };
  }

  const headers = result.meta.fields ?? Object.keys(rows[0]);

  // Validate field counts in both directions. papaparse silently omits missing
  // trailing fields and collects extra ones in __parsed_extra; validate both.
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const extra = (row as Record<string, unknown>)["__parsed_extra"];
    if (Array.isArray(extra) && extra.length > 0) {
      throw new Error(`Row ${i + 2} has more fields than the header (${headers.length}). Remove the extra values or add the missing headers.`);
    }
    const missing = headers.filter((h) => !(h in row));
    if (missing.length > 0) {
      throw new Error(
        `Row ${i + 2} has ${Object.keys(row).length} fields but the header has ${headers.length}. ` +
          `Missing: ${missing.join(", ")}. Ensure every row has the same number of columns.`,
      );
    }
  }

  const override = options.nameColumn;

  // Map normalized headers to their original spelling (first occurrence wins).
  const headerByNormalized = new Map<string, string>();
  for (const header of headers) {
    const normalized = normalizeHeader(header);
    if (!headerByNormalized.has(normalized)) headerByNormalized.set(normalized, header);
  }

  const isNameColumn = (header: string) => NAME_COLUMNS.has(normalizeHeader(header)) || header === override;

  // Partition headers into name columns and criteria columns. Criteria keep
  // their original headers as keys; only matching is normalized.
  const criteriaKeys = headers.filter((header) => !isNameColumn(header));

  // Validate that we can derive a name from the available headers.
  const hasNameColumn = headers.some((header) => NAME_COLUMNS.has(normalizeHeader(header))) || (override !== undefined && headers.includes(override));
  if (!hasNameColumn) {
    throw new MissingNameColumnError(headers);
  }

  // Collect unique values per criterion as we iterate rows.
  const valuesMap = new Map<string, Map<string, string>>(criteriaKeys.map((key) => [key, new Map<string, string>()]));

  let nameFallbacks = 0;
  const people: Participant[] = rows.map((row, i) => {
    const resolved = resolveDisplayName(row, headerByNormalized, override);
    if (resolved === null) nameFallbacks += 1;
    const displayName = resolved ?? `Person ${i + 1}`;

    const criteria: Record<string, string> = {};
    for (const key of criteriaKeys) {
      const value = row[key]?.trim() ?? "";
      criteria[key] = value;
      if (value) {
        const canonicalValue = normalizeCriterionValue(value);
        if (!valuesMap.get(key)!.has(canonicalValue)) valuesMap.get(key)!.set(canonicalValue, value);
      }
    }

    return {
      id: crypto.randomUUID(),
      displayName,
      criteria,
    };
  });

  const criteria: CriteriaField[] = criteriaKeys.map((key) => ({
    key,
    label: toLabel(key),
    values: Array.from(valuesMap.get(key)!.values()).sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" })),
  }));

  return { people, criteria, nameFallbacks };
}
