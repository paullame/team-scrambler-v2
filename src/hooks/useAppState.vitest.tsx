import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { useAppState } from "./useAppState.ts";

beforeEach(() => localStorage.clear());

function renderLoadedAppState() {
  const utils = renderHook(() => useAppState());
  act(() => utils.result.current.handleLoadExample("office"));
  return utils;
}

describe("useAppState result lifecycle", () => {
  it("stores a reproducible result snapshot", () => {
    const { result } = renderLoadedAppState();
    act(() => result.current.handleScramble(123));
    expect(result.current.run?.seed).toBe(123);
    expect(result.current.run?.kind).toBe("team-balancing");
    expect(result.current.teams.length).toBeGreaterThan(0);
  });

  it("marks results stale after participant changes", () => {
    const { result } = renderLoadedAppState();
    act(() => result.current.handleScramble(123));
    const remaining = result.current.people.slice(1);
    act(() => result.current.setPeople(remaining));
    expect(result.current.run).not.toBeNull();
    expect(result.current.runStale).toBe(true);
  });

  it("marks results stale after configuration changes", () => {
    const { result } = renderLoadedAppState();
    act(() => result.current.handleScramble(123));
    act(() => result.current.setConfig({ ...result.current.config, teamCount: 3 }));
    expect(result.current.run).not.toBeNull();
    expect(result.current.runStale).toBe(true);
  });

  it("recomputes quality after moving a participant", () => {
    const { result } = renderLoadedAppState();
    act(() => result.current.handleScramble(123));
    const [source, destination] = result.current.teams;
    act(() => result.current.handleMoveMember(source.members[0].id, source.id, destination.id));
    expect(result.current.quality).not.toBeNull();
    expect(result.current.teams.every((team) => team.metrics.length === result.current.config.balanceCriteria.length)).toBe(true);
  });
});

describe("useAppState group entry", () => {
  it("starts with an empty group", () => {
    const { result } = renderHook(() => useAppState());
    expect(result.current.people).toEqual([]);
    expect(result.current.criteria).toEqual([]);
    expect(result.current.fileName).toBe("");
  });

  it("adds people by name and skips duplicates", () => {
    const { result } = renderHook(() => useAppState());
    let outcome = { added: 0, skipped: [] as string[] };
    act(() => {
      outcome = result.current.addPeople(["Alice", "Bob", " alice ", ""]);
    });
    expect(outcome.added).toBe(2);
    expect(outcome.skipped).toEqual(["alice"]);
    expect(result.current.people.map((person) => person.displayName)).toEqual(["Alice", "Bob"]);
  });

  it("adds a column with empty values and selects it for balancing", () => {
    const { result } = renderLoadedAppState();
    act(() => result.current.addCriterion("Hair color"));
    const column = result.current.criteria.find((criterion) => criterion.label === "Hair color");
    expect(column?.key).toBe("hair-color");
    expect(result.current.people.every((person) => person.criteria["hair-color"] === "")).toBe(true);
    expect(result.current.config.balanceCriteria).toContain("hair-color");
  });

  it("generates unique keys for repeated column labels", () => {
    const { result } = renderHook(() => useAppState());
    act(() => result.current.addCriterion("Team"));
    act(() => result.current.addCriterion("Team"));
    expect(result.current.criteria.map((criterion) => criterion.key)).toEqual(["team", "team-2"]);
  });

  it("removes a column and prunes it from people and configs", () => {
    const { result } = renderLoadedAppState();
    const key = result.current.criteria[0].key;
    act(() => result.current.removeCriterion(key));
    expect(result.current.criteria.some((criterion) => criterion.key === key)).toBe(false);
    expect(result.current.people.every((person) => !(key in person.criteria))).toBe(true);
    expect(result.current.config.balanceCriteria).not.toContain(key);
  });

  it("clears the whole group", () => {
    const { result } = renderLoadedAppState();
    act(() => result.current.clearGroup());
    expect(result.current.people).toEqual([]);
    expect(result.current.criteria).toEqual([]);
    expect(result.current.fileName).toBe("");
    expect(result.current.constraints).toEqual([]);
  });
});

describe("useAppState CSV mapping flow (F1 hardening)", () => {
  it("offers column mapping when no name column is found", () => {
    const { result } = renderHook(() => useAppState());
    act(() => result.current.handleLoad("gender,entity\nfemale,MKT\nmale,OPS", "hr-export.csv"));
    expect(result.current.error).toBeNull();
    expect(result.current.pendingMapping?.fileName).toBe("hr-export.csv");
    expect(result.current.pendingMapping?.headers).toEqual(["gender", "entity"]);
    expect(result.current.people).toEqual([]);
  });

  it("completes the import with the user's chosen column", () => {
    const { result } = renderHook(() => useAppState());
    act(() => result.current.handleLoad("Prénom,Équipe\nAlice,A\nBob,B", "equipe.csv"));
    expect(result.current.pendingMapping?.headers).toEqual(["Prénom", "Équipe"]);
    act(() => result.current.resolveMapping("Prénom"));
    expect(result.current.pendingMapping).toBeUndefined();
    expect(result.current.people.map((p) => p.displayName)).toEqual(["Alice", "Bob"]);
    expect(result.current.criteria.map((c) => c.key)).toEqual(["Équipe"]);
    expect(result.current.fileName).toBe("equipe.csv");
  });

  it("cancels a pending mapping without importing", () => {
    const { result } = renderHook(() => useAppState());
    act(() => result.current.handleLoad("gender,entity\nfemale,MKT", "hr-export.csv"));
    act(() => result.current.cancelMapping());
    expect(result.current.pendingMapping).toBeUndefined();
    expect(result.current.people).toEqual([]);
  });

  it("surfaces a notice when rows needed the Person N fallback", () => {
    const { result } = renderHook(() => useAppState());
    act(() => result.current.handleLoad("firstName,gender\n,female\nAlice,male", "partial.csv"));
    expect(result.current.importNotice).toContain("1 row had no name value");
    expect(result.current.people[0].displayName).toMatch(/^Person \d+$/);
  });

  it("clears the notice on the next load", () => {
    const { result } = renderHook(() => useAppState());
    act(() => result.current.handleLoad("firstName,gender\n,female", "partial.csv"));
    expect(result.current.importNotice).toBeDefined();
    act(() => result.current.handleLoad("firstName,gender\nAlice,female", "clean.csv"));
    expect(result.current.importNotice).toBeUndefined();
  });

  it("keeps plain parse errors on the error path", () => {
    const { result } = renderHook(() => useAppState());
    act(() => result.current.handleLoad("firstName,gender\nAlice,female,extra", "broken.csv"));
    expect(result.current.pendingMapping).toBeUndefined();
    expect(result.current.error?.source).toBe("csv");
    expect(result.current.error?.messages[0]).toMatch(/more fields than the header/);
  });
});

describe("useAppState persistence (F6)", () => {
  it("starts empty with no notice on a first visit", () => {
    const { result } = renderHook(() => useAppState());
    expect(result.current.people).toEqual([]);
    expect(result.current.restoreNotice).toBeUndefined();
    expect(localStorage.getItem("team-scrambler-group")).toBeNull();
  });

  it("restores a persisted group with a welcome notice after remount", () => {
    const first = renderHook(() => useAppState());
    act(() => first.result.current.addPeople(["Alice", "Bob"]));
    act(() => first.result.current.setActiveScenario("secret-santa"));
    first.unmount();

    const second = renderHook(() => useAppState());
    expect(second.result.current.people.map((p) => p.displayName)).toEqual(["Alice", "Bob"]);
    expect(second.result.current.activeScenario).toBe("secret-santa");
    expect(second.result.current.restoreNotice).toContain("2 people");
  });

  it("persists edits write-through with a versioned payload", () => {
    const { result } = renderHook(() => useAppState());
    act(() => result.current.addPeople(["Alice"]));
    const raw = localStorage.getItem("team-scrambler-group");
    expect(raw).toBeTruthy();
    const payload = JSON.parse(raw!) as { version: number; people: { displayName: string }[] };
    expect(payload.version).toBe(1);
    expect(payload.people.map((p) => p.displayName)).toEqual(["Alice"]);
  });

  it("does not persist the generated result", () => {
    const { result } = renderHook(() => useAppState());
    act(() => result.current.handleLoadExample("office"));
    act(() => result.current.handleScramble(123));
    expect(result.current.run).not.toBeNull();
    const payload = JSON.parse(localStorage.getItem("team-scrambler-group")!) as Record<string, unknown>;
    expect("run" in payload).toBe(false);
  });

  it("clearGroup wipes the stored payload and the notice", () => {
    const first = renderHook(() => useAppState());
    act(() => first.result.current.addPeople(["Alice"]));
    first.unmount();
    const second = renderHook(() => useAppState());
    expect(second.result.current.restoreNotice).toBeDefined();
    act(() => second.result.current.clearGroup());
    expect(localStorage.getItem("team-scrambler-group")).toBeNull();
    expect(second.result.current.restoreNotice).toBeUndefined();
    expect(second.result.current.people).toEqual([]);
  });

  it("ignores corrupt storage without crashing or notifying", () => {
    localStorage.setItem("team-scrambler-group", "{corrupt");
    const { result } = renderHook(() => useAppState());
    expect(result.current.people).toEqual([]);
    expect(result.current.restoreNotice).toBeUndefined();
  });

  it("dismisses the restore notice", () => {
    const first = renderHook(() => useAppState());
    act(() => first.result.current.addPeople(["Alice"]));
    first.unmount();
    const second = renderHook(() => useAppState());
    expect(second.result.current.restoreNotice).toBeDefined();
    act(() => second.result.current.dismissRestoreNotice());
    expect(second.result.current.restoreNotice).toBeUndefined();
  });

  it("wipes the key when the last person is deleted", () => {
    const { result } = renderHook(() => useAppState());
    act(() => result.current.addPeople(["Alice"]));
    expect(localStorage.getItem("team-scrambler-group")).toBeTruthy();
    act(() => result.current.setPeople([]));
    expect(localStorage.getItem("team-scrambler-group")).toBeNull();
  });
});

describe("useAppState error reporting (F8)", () => {
  it("reports every validation error, not just the first", () => {
    const { result } = renderHook(() => useAppState());
    act(() => result.current.setConfig({ ...result.current.config, teamCount: 0 }));
    act(() => result.current.handleScramble(42));
    expect(result.current.error?.source).toBe("validation");
    expect(result.current.error?.messages).toContain("Add at least 1 participant before scrambling.");
    expect(result.current.error?.messages).toContain("Team count and team size must be positive whole numbers.");
  });
});

describe("useAppState group replacement undo (F2)", () => {
  it("offers no undo when the group is empty", () => {
    const { result } = renderHook(() => useAppState());
    act(() => result.current.handleLoadExample("office"));
    expect(result.current.undoNotice).toBeNull();
  });

  it("restores the replaced group, its settings, and its result on undo", () => {
    const { result } = renderHook(() => useAppState());
    act(() => result.current.handleLoadExample("office"));
    act(() => result.current.handleScramble(42));
    act(() => result.current.handleLoadExample("got"));
    expect(result.current.undoNotice?.message).toContain("Game of Thrones");
    expect(result.current.people).toHaveLength(21);

    act(() => result.current.undoReplace());
    expect(result.current.undoNotice).toBeNull();
    expect(result.current.people).toHaveLength(20);
    expect(result.current.fileName).toBe("example.csv");
    expect(result.current.run).not.toBeNull();
    expect(result.current.runStale).toBe(false);
  });
});
