import type { CriteriaField, PairConstraint, Participant } from "../types.ts";
import type { ScenarioConfigs, ScenarioId } from "../scenarios/index.ts";

/** localStorage key for the persisted group session (follows the "team-scrambler-theme" convention). */
export const GROUP_STORAGE_KEY = "team-scrambler-group";

/** Schema version of the persisted payload; bump on breaking shape changes. */
const STORAGE_VERSION = 1;

export interface PersistedGroupState {
  version: number;
  people: Participant[];
  criteria: CriteriaField[];
  configs: ScenarioConfigs;
  constraintsByScenario: Record<ScenarioId, PairConstraint[]>;
  activeScenario: ScenarioId;
  fileName: string;
  exampleId: string;
  participantRevision: number;
}

function isPersistedGroupState(value: unknown): value is PersistedGroupState {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    candidate.version === STORAGE_VERSION &&
    Array.isArray(candidate.people) &&
    Array.isArray(candidate.criteria) &&
    typeof candidate.configs === "object" &&
    candidate.configs !== null &&
    typeof candidate.constraintsByScenario === "object" &&
    candidate.constraintsByScenario !== null &&
    typeof candidate.activeScenario === "string" &&
    typeof candidate.fileName === "string" &&
    typeof candidate.exampleId === "string" &&
    typeof candidate.participantRevision === "number"
  );
}

/**
 * Reads and validates the persisted payload. Returns null on any failure —
 * missing key, corrupt JSON, wrong version, or unavailable storage — so the
 * app starts empty, silently.
 */
export function loadPersistedGroup(): PersistedGroupState | null {
  try {
    const raw = localStorage.getItem(GROUP_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isPersistedGroupState(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Write-through save. Storage unavailable or full (private browsing, quota) is
 * swallowed — the app keeps working without persistence.
 */
export function savePersistedGroup(state: Omit<PersistedGroupState, "version">): void {
  try {
    const payload: PersistedGroupState = { version: STORAGE_VERSION, ...state };
    localStorage.setItem(GROUP_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Persistence is best-effort; never block the app on storage failures.
  }
}

export function clearPersistedGroup(): void {
  try {
    localStorage.removeItem(GROUP_STORAGE_KEY);
  } catch {
    // Nothing to clear when storage is unavailable.
  }
}
