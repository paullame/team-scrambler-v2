import { expect, it } from "vitest";
import { parseCSV } from "./csvParser.ts";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const FULL_NAME_CSV = `firstName,lastName,gender,entity,mancom
Alice,MARTIN,female,MKT,false
Benjamin,DUPONT,male,OPS,true
Claire,DURAND,female,HR,false`;

const DISPLAY_NAME_CSV = `firstName,lastName,displayName,gender,entity
Alice,MARTIN,Alice MARTIN,female,MKT
Benjamin,DUPONT,Ben D,male,OPS`;

const EMAIL_ONLY_CSV = `email,displayName,gender,entity,mancom
alice@example.com,Alice M,female,MKT,false
bob@example.com,Bob D,male,OPS,true`;

const EMAIL_NO_DISPLAYNAME_CSV = `email,gender,entity
alice@example.com,female,MKT
bob@example.com,male,OPS`;

const WHITESPACE_CSV = `firstName,lastName,gender
  Alice ,  MARTIN  ,  female  
  Bob ,  DUPONT  ,  male  `;

const NO_NAME_CSV = `gender,entity,mancom
female,MKT,false
male,OPS,true`;

const EMPTY_ROWS_CSV = `firstName,lastName,gender`;

// ---------------------------------------------------------------------------
// People count
// ---------------------------------------------------------------------------

it("parseCSV – correct person count", () => {
  const { people } = parseCSV(FULL_NAME_CSV);
  expect(people.length).toEqual(3);
});

it("parseCSV – empty body returns empty lists", () => {
  const result = parseCSV(EMPTY_ROWS_CSV);
  expect(result.people).toEqual([]);
  expect(result.criteria).toEqual([]);
});

// ---------------------------------------------------------------------------
// displayName resolution
// ---------------------------------------------------------------------------

it("displayName – prefers explicit displayName column", () => {
  const { people } = parseCSV(DISPLAY_NAME_CSV);
  expect(people[0].displayName).toEqual("Alice MARTIN");
  expect(people[1].displayName).toEqual("Ben D");
});

it("displayName – builds from firstName + lastName", () => {
  const { people } = parseCSV(FULL_NAME_CSV);
  expect(people[0].displayName).toEqual("Alice MARTIN");
  expect(people[1].displayName).toEqual("Benjamin DUPONT");
});

it("displayName – uses displayName from email-style CSV", () => {
  const { people } = parseCSV(EMAIL_ONLY_CSV);
  expect(people[0].displayName).toEqual("Alice M");
  expect(people[1].displayName).toEqual("Bob D");
});

it("displayName – falls back to email when no other name column", () => {
  const { people } = parseCSV(EMAIL_NO_DISPLAYNAME_CSV);
  expect(people[0].displayName).toEqual("alice@example.com");
});

it("displayName – fallback label when no name can be derived", () => {
  // Construct a CSV that has a name column but empty values for all rows.
  const csv = `firstName,gender\n,female\n,male`;
  const { people } = parseCSV(csv);
  expect(people[0].displayName).toMatch(/^Person \d+$/);
});

// ---------------------------------------------------------------------------
// Criteria extraction
// ---------------------------------------------------------------------------

it("criteria – name columns are excluded from criteria", () => {
  const { criteria } = parseCSV(FULL_NAME_CSV);
  const keys = criteria.map((c) => c.key);
  expect(keys.includes("firstName")).toEqual(false);
  expect(keys.includes("lastName")).toEqual(false);
});

it("criteria – correct criterion keys", () => {
  const { criteria } = parseCSV(FULL_NAME_CSV);
  const keys = criteria.map((c) => c.key);
  expect(keys).toEqual(["gender", "entity", "mancom"]);
});

it("criteria – labels are title-cased", () => {
  const { criteria } = parseCSV(FULL_NAME_CSV);
  const labels = criteria.map((c) => c.label);
  expect(labels).toEqual(["Gender", "Entity", "Mancom"]);
});

it("criteria – unique values are sorted and deduplicated", () => {
  const { criteria } = parseCSV(FULL_NAME_CSV);
  const gender = criteria.find((c) => c.key === "gender")!;
  expect(gender.values).toEqual(["female", "male"]);

  const entity = criteria.find((c) => c.key === "entity")!;
  expect(entity.values).toEqual(["HR", "MKT", "OPS"]);
});

it("criteria – boolean-like strings are kept as strings", () => {
  const { criteria } = parseCSV(FULL_NAME_CSV);
  const mancom = criteria.find((c) => c.key === "mancom")!;
  expect(mancom.values).toEqual(["false", "true"]);
});

// ---------------------------------------------------------------------------
// Person criteria values
// ---------------------------------------------------------------------------

it("person – criteria values are correctly assigned", () => {
  const { people } = parseCSV(FULL_NAME_CSV);
  expect(people[0].criteria["gender"]).toEqual("female");
  expect(people[0].criteria["entity"]).toEqual("MKT");
  expect(people[0].criteria["mancom"]).toEqual("false");
  expect(people[1].criteria["gender"]).toEqual("male");
  expect(people[1].criteria["mancom"]).toEqual("true");
});

it("person – each person gets a unique UUID", () => {
  const { people } = parseCSV(FULL_NAME_CSV);
  const ids = new Set(people.map((p) => p.id));
  expect(ids.size).toEqual(people.length);
});

// ---------------------------------------------------------------------------
// Error handling
// ---------------------------------------------------------------------------

it("parseCSV – throws when no name column present", () => {
  expect(() => parseCSV(NO_NAME_CSV)).toThrow("CSV must contain at least one name column");
});

// ---------------------------------------------------------------------------
// Whitespace handling
// ---------------------------------------------------------------------------

it("parseCSV – strips surrounding whitespace from values", () => {
  const { people, criteria } = parseCSV(WHITESPACE_CSV);
  expect(people[0].criteria["gender"]).toEqual("female");
  expect(people[1].criteria["gender"]).toEqual("male");
  // Unique values should also be trimmed
  const gender = criteria.find((c) => c.key === "gender")!;
  expect(gender.values).toEqual(["female", "male"]);
});

// ---------------------------------------------------------------------------
// toLabel – camelCase and multi-word header conversion
// ---------------------------------------------------------------------------

it("toLabel – single lowercase word capitalised", () => {
  // "gender" → "Gender"
  const { criteria } = parseCSV(`firstName,gender\nAlice,female`);
  const g = criteria.find((c) => c.key === "gender")!;
  expect(g.label).toEqual("Gender");
});

it("toLabel – camelCase split into title-cased words", () => {
  // "entityName" → "Entity Name"
  const { criteria } = parseCSV(`firstName,entityName\nAlice,MKT`);
  const criterion = criteria.find((c) => c.key === "entityName")!;
  expect(criterion.label).toEqual("Entity Name");
});

it("toLabel – multi-word camelCase: managementCommittee → Management Committee", () => {
  const { criteria } = parseCSV(`firstName,managementCommittee\nAlice,true`);
  const criterion = criteria.find((c) => c.key === "managementCommittee")!;
  expect(criterion.label).toEqual("Management Committee");
});

it("toLabel – already title-cased header is not double-spaced", () => {
  // "Gender" → "Gender" (single capital letter at start should not produce " Gender")
  const { criteria } = parseCSV(`firstName,Gender\nAlice,female`);
  const criterion = criteria.find((c) => c.key === "Gender")!;
  expect(criterion.label).toEqual("Gender");
});

// ---------------------------------------------------------------------------
// displayName – name / fullName column branches
// ---------------------------------------------------------------------------

it("displayName – uses 'name' column (priority 3)", () => {
  const csv = `name,gender\nJohn Doe,male\nJane Doe,female`;
  const { people } = parseCSV(csv);
  expect(people[0].displayName).toEqual("John Doe");
  expect(people[1].displayName).toEqual("Jane Doe");
});

it("displayName – uses 'fullName' column when no firstName/lastName/displayName", () => {
  const csv = `fullName,gender\nJohn Smith,male\nJane Smith,female`;
  const { people } = parseCSV(csv);
  expect(people[0].displayName).toEqual("John Smith");
  expect(people[1].displayName).toEqual("Jane Smith");
});

it("displayName – only firstName present (no lastName)", () => {
  const csv = `firstName,gender\nAlice,female\nBob,male`;
  const { people } = parseCSV(csv);
  expect(people[0].displayName).toEqual("Alice");
  expect(people[1].displayName).toEqual("Bob");
});

it("displayName – only lastName present (no firstName)", () => {
  const csv = `lastName,gender\nDupont,female\nMartin,male`;
  const { people } = parseCSV(csv);
  expect(people[0].displayName).toEqual("Dupont");
  expect(people[1].displayName).toEqual("Martin");
});

it("displayName – displayName takes priority over name column", () => {
  const csv = `displayName,name,gender\nAlias Name,Full Name,female`;
  const { people } = parseCSV(csv);
  expect(people[0].displayName).toEqual("Alias Name");
});

// ---------------------------------------------------------------------------
// Quoted values and embedded commas
// ---------------------------------------------------------------------------

it("parseCSV – quoted values containing commas are parsed as single value", () => {
  // RFC 4180 quoting: "Smith, Jr." is a single field despite the comma
  const csv = `firstName,lastName,gender\nJohn,"Smith, Jr.",male`;
  const { people } = parseCSV(csv);
  expect(people[0].displayName).toEqual("John Smith, Jr.");
});

it("parseCSV – double-quoted value with embedded quote preserved", () => {
  // RFC 4180: "" inside a quoted field represents a literal "
  const csv = `firstName,note\nBob,"Say ""hello"""\n`;
  const { people } = parseCSV(csv);
  expect(people[0].criteria["note"]).toEqual(`Say "hello"`);
});

// ---------------------------------------------------------------------------
// Blank data rows
// ---------------------------------------------------------------------------

it("parseCSV – blank row produces Person with fallback displayName", () => {
  // A row that has no name value should fall back to "Person N"
  const csv = `firstName,gender\n,female\nAlice,male`;
  const { people } = parseCSV(csv);
  // First row has no firstName → fallback "Person 1"
  expect(people[0].displayName).toMatch(/^Person \d+$/);
  expect(people[1].displayName).toEqual("Alice");
});

it("parseCSV – completely blank rows are ignored", () => {
  const csv = "firstName,gender\nAlice,female\n,\nBob,male\n";
  const { people } = parseCSV(csv);
  expect(people.map((person) => person.displayName)).toEqual(["Alice", "Bob"]);
});

it("criteria – values are deduplicated case-insensitively", () => {
  const csv = "firstName,group\nAlice,Female\nBob,female\n";
  const { criteria } = parseCSV(csv);
  expect(criteria[0].values).toEqual(["Female"]);
});

// ---------------------------------------------------------------------------
// Hardening – real-world header variants (F1)
// ---------------------------------------------------------------------------

it("hardening – accepts spaced headers like 'First Name' / 'Last Name'", () => {
  const csv = `First Name,Last Name,Gender\nAlice,MARTIN,female\nBob,DUPONT,male`;
  const { people, criteria } = parseCSV(csv);
  expect(people[0].displayName).toEqual("Alice MARTIN");
  expect(people[1].displayName).toEqual("Bob DUPONT");
  // Criteria keep their original headers as keys
  expect(criteria.map((c) => c.key)).toEqual(["Gender"]);
  expect(criteria[0].label).toEqual("Gender");
});

it("hardening – accepts 'E-mail Address' as a name column", () => {
  const csv = `E-mail Address,Department\nalice@example.com,MKT\nbob@example.com,OPS`;
  const { people, criteria } = parseCSV(csv);
  expect(people[0].displayName).toEqual("alice@example.com");
  expect(criteria.map((c) => c.key)).toEqual(["Department"]);
});

it("hardening – accepts 'Full Name' and 'Display Name' variants", () => {
  const csv = `Full Name,Team\nJohn Smith,A\nJane Doe,B`;
  const { people } = parseCSV(csv);
  expect(people[0].displayName).toEqual("John Smith");

  const csv2 = `Display Name,Team\nAlias One,A`;
  expect(parseCSV(csv2).people[0].displayName).toEqual("Alias One");
});

it("hardening – accepts underscored and hyphenated header variants", () => {
  const csv = `first_name,last-name,group\nAlice,MARTIN,A`;
  const { people } = parseCSV(csv);
  expect(people[0].displayName).toEqual("Alice MARTIN");
});

it("hardening – toLabel keeps spaced headers readable", () => {
  const { criteria } = parseCSV(`firstName,Team Name\nAlice,A`);
  expect(criteria[0].label).toEqual("Team Name");
});

// ---------------------------------------------------------------------------
// Hardening – manual name-column mapping
// ---------------------------------------------------------------------------

it("hardening – nameColumn option maps a non-standard header", () => {
  const csv = `Prénom,Équipe\nAlice,A\nBob,B`;
  const { people, criteria } = parseCSV(csv, { nameColumn: "Prénom" });
  expect(people.map((p) => p.displayName)).toEqual(["Alice", "Bob"]);
  expect(criteria.map((c) => c.key)).toEqual(["Équipe"]);
});

it("hardening – MissingNameColumnError carries headers for the mapping UI", () => {
  const csv = `gender,entity\nfemale,MKT`;
  try {
    parseCSV(csv);
    expect.unreachable("should have thrown");
  } catch (error) {
    expect(error).toBeInstanceOf(Error);
    const err = error as Error & { headers?: string[]; name?: string };
    expect(err.name).toEqual("MissingNameColumnError");
    expect(err.headers).toEqual(["gender", "entity"]);
    expect(err.message).toContain("CSV must contain at least one name column");
    expect(err.message).toContain("gender, entity");
  }
});

it("hardening – mapping override takes priority for display names", () => {
  const csv = `displayName,Prénom\nAlias,Alice`;
  const { people } = parseCSV(csv, { nameColumn: "Prénom" });
  expect(people[0].displayName).toEqual("Alice");
});

// ---------------------------------------------------------------------------
// Hardening – fallback reporting and field-count validation
// ---------------------------------------------------------------------------

it("hardening – counts rows that needed the Person N fallback", () => {
  const csv = `firstName,gender\n,female\nAlice,male\n,male`;
  const { people, nameFallbacks } = parseCSV(csv);
  expect(nameFallbacks).toEqual(2);
  expect(people[0].displayName).toMatch(/^Person \d+$/);
  expect(people[1].displayName).toEqual("Alice");
});

it("hardening – nameFallbacks is zero for clean imports", () => {
  const { nameFallbacks } = parseCSV(FULL_NAME_CSV);
  expect(nameFallbacks).toEqual(0);
});

it("hardening – empty CSV reports zero fallbacks", () => {
  const result = parseCSV(EMPTY_ROWS_CSV);
  expect(result.nameFallbacks).toEqual(0);
});

it("hardening – rows with more fields than the header throw a clear error", () => {
  const csv = `firstName,gender\nAlice,female,unexpected`;
  expect(() => parseCSV(csv)).toThrow(/more fields than the header/);
});

it("hardening – extra-fields rows do not crash the blank-row filter", () => {
  // Regression: __parsed_extra is an array; the blank-row filter must not call .trim() on it.
  const csv = `firstName,gender\nAlice,female,extra\nBob,male`;
  expect(() => parseCSV(csv)).toThrow(/more fields than the header/);
});
