import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { createPairConstraint } from "../core/constraints.ts";
import { useAppState } from "./useAppState.ts";

beforeEach(() => localStorage.clear());

describe("useAppState scenario lifecycle", () => {
  it("switches scenario result shapes and keeps independent rules", () => {
    const { result } = renderHook(() => useAppState());
    act(() => result.current.handleLoadExample("office"));
    const [first, second] = result.current.people;
    const teamRule = createPairConstraint("apart", first.id, second.id);
    act(() => result.current.setConstraints([teamRule]));
    act(() => result.current.setActiveScenario("secret-santa"));
    expect(result.current.constraints).toEqual([]);
    const giftRule = createPairConstraint("apart", first.id, second.id, "directed");
    act(() => result.current.setConstraints([giftRule]));
    act(() => result.current.handleScramble(42));
    expect(result.current.run?.kind).toBe("secret-santa");
    expect(result.current.teams).toEqual([]);
    act(() => result.current.setActiveScenario("team-balancing"));
    expect(result.current.constraints).toEqual([teamRule]);
    expect(result.current.run).toBeNull();
  });

  it("prunes rules when a participant is deleted", () => {
    const { result } = renderHook(() => useAppState());
    act(() => result.current.handleLoadExample("office"));
    const [first, second, third] = result.current.people;
    const retained = createPairConstraint("apart", first.id, second.id);
    const removed = createPairConstraint("apart", second.id, third.id);
    act(() => result.current.setConstraints([retained, removed]));
    act(() => result.current.setPeople(result.current.people.filter((person) => person.id !== third.id)));
    expect(result.current.constraints).toEqual([retained]);
  });

  it("marks results stale when pair rules change", () => {
    const { result } = renderHook(() => useAppState());
    act(() => result.current.handleLoadExample("office"));
    act(() => result.current.handleScramble(42));
    expect(result.current.run).not.toBeNull();
    const [first, second] = result.current.people;
    act(() => result.current.setConstraints([createPairConstraint("apart", first.id, second.id)]));
    expect(result.current.run).not.toBeNull();
    expect(result.current.runStale).toBe(true);
  });

  it("rejects a manual team move that violates an apart rule", () => {
    const { result } = renderHook(() => useAppState());
    act(() => result.current.handleLoadExample("office"));
    act(() => result.current.setConfig({ ...result.current.config, teamCount: 2, balanceCriteria: [] }));
    const [first, second] = result.current.people;
    act(() => result.current.setConstraints([createPairConstraint("apart", first.id, second.id)]));
    act(() => result.current.handleScramble(42));
    const source = result.current.teams.find((team) => team.members.some((member) => member.id === first.id))!;
    const destination = result.current.teams.find((team) => team.id !== source.id)!;
    expect(destination.members.some((member) => member.id === second.id)).toBe(true);
    act(() => result.current.handleMoveMember(second.id, destination.id, source.id));
    expect(result.current.error?.source).toBe("move");
    expect(result.current.error?.messages).toEqual([
      `${first.displayName} and ${second.displayName} must be in different groups — move one to another group or remove the rule.`,
    ]);
    expect(result.current.teams.find((team) => team.id === source.id)?.members.some((member) => member.id === second.id)).toBe(false);
  });
});
