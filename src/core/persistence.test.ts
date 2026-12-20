import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createDefaultScenarioConfigs, emptyScenarioConstraints } from "../scenarios/index.ts";
import { clearPersistedGroup, GROUP_STORAGE_KEY, loadPersistedGroup, savePersistedGroup } from "./persistence.ts";

const sampleState = {
  people: [{ id: "1", displayName: "Alice", criteria: { gender: "female" } }],
  criteria: [{ key: "gender", label: "Gender", values: ["female"] }],
  configs: createDefaultScenarioConfigs([{ key: "gender", label: "Gender", values: ["female"] }], 1),
  constraintsByScenario: emptyScenarioConstraints(),
  activeScenario: "team-balancing" as const,
  fileName: "example.csv",
  exampleId: "office",
  participantRevision: 3,
};

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe("persistence", () => {
  it("round-trips a saved payload with its version", () => {
    savePersistedGroup(sampleState);
    expect(loadPersistedGroup()).toEqual({ version: 1, ...sampleState });
  });

  it("returns null when the key is absent", () => {
    expect(loadPersistedGroup()).toBeNull();
  });

  it("returns null on corrupt JSON without throwing", () => {
    localStorage.setItem(GROUP_STORAGE_KEY, "{not valid json");
    expect(loadPersistedGroup()).toBeNull();
  });

  it("returns null on a wrong schema version", () => {
    localStorage.setItem(GROUP_STORAGE_KEY, JSON.stringify({ version: 99, ...sampleState }));
    expect(loadPersistedGroup()).toBeNull();
  });

  it("returns null when required fields are missing", () => {
    localStorage.setItem(GROUP_STORAGE_KEY, JSON.stringify({ version: 1, people: [] }));
    expect(loadPersistedGroup()).toBeNull();
  });

  it("clear removes the stored payload", () => {
    savePersistedGroup(sampleState);
    clearPersistedGroup();
    expect(localStorage.getItem(GROUP_STORAGE_KEY)).toBeNull();
    expect(loadPersistedGroup()).toBeNull();
  });

  it("never throws when storage is unavailable", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {
        throw new Error("denied");
      },
      removeItem: () => {
        throw new Error("denied");
      },
    });
    expect(loadPersistedGroup()).toBeNull();
    expect(() => savePersistedGroup(sampleState)).not.toThrow();
    expect(() => clearPersistedGroup()).not.toThrow();
  });
});
