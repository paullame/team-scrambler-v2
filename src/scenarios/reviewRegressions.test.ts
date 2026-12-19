import { describe, expect, it } from "vitest";
import { createPairConstraint, validatePairConstraints } from "../core/constraints.ts";
import { normalizeCriterionValue } from "../core/criteria.ts";
import { createTestPerson } from "../core/testHelpers.ts";
import type { Participant } from "../types.ts";
import { solveIntroductionChain, validateIntroductionChainRules } from "./introduction-chain/solver.ts";
import { solveSecretSanta } from "./secret-santa/solver.ts";
import { solveSpeedNetworking } from "./speed-networking/solver.ts";

function people(count: number): Participant[] {
  return Array.from({ length: count }, (_, index) => createTestPerson({ id: `p${index + 1}`, displayName: `P${index + 1}` }));
}

const key = (first: string, second: string) => [first, second].sort().join(":");

describe("independent review regressions", () => {
  it("solves a constrained odd Speed Networking schedule that no whole-round template can provide", () => {
    const rules = [createPairConstraint("apart", "p2", "p3"), createPairConstraint("apart", "p3", "p4"), createPairConstraint("apart", "p2", "p4")];
    const result = solveSpeedNetworking(people(5), rules, { rounds: 3 }, 1);
    const meetings = new Set(result.rounds.flatMap((round) => round.pairs.map(([first, second]) => key(first.id, second.id))));
    expect(meetings.has(key("p2", "p3"))).toBe(false);
    expect(meetings.has(key("p3", "p4"))).toBe(false);
    expect(meetings.has(key("p2", "p4"))).toBe(false);
    expect(result.rounds).toHaveLength(3);
  });

  it("solves required and forbidden meetings together in Speed Networking", () => {
    const rules = [
      createPairConstraint("together", "p1", "p6"),
      createPairConstraint("apart", "p1", "p2"),
      createPairConstraint("apart", "p1", "p5"),
      createPairConstraint("apart", "p2", "p5"),
    ];
    const result = solveSpeedNetworking(people(6), rules, { rounds: 3 }, 1);
    const meetings = new Set(result.rounds.flatMap((round) => round.pairs.map(([first, second]) => key(first.id, second.id))));
    expect(meetings.has(key("p1", "p6"))).toBe(true);
    expect(meetings.has(key("p1", "p2"))).toBe(false);
    expect(meetings.has(key("p1", "p5"))).toBe(false);
    expect(meetings.has(key("p2", "p5"))).toBe(false);
  });

  it("places disjoint required meetings in one round even for larger groups", () => {
    const participants = people(50);
    const rules = [createPairConstraint("together", "p1", "p2"), createPairConstraint("together", "p3", "p4")];
    const result = solveSpeedNetworking(participants, rules, { rounds: 1 }, 1);
    const meetings = new Set(result.rounds[0].pairs.map(([first, second]) => key(first.id, second.id)));
    expect(meetings.has(key("p1", "p2"))).toBe(true);
    expect(meetings.has(key("p3", "p4"))).toBe(true);
  });

  it("solves multiple symmetric Introduction Chain segments without exhausting the budget", () => {
    const rules = [
      createPairConstraint("together", "p1", "p2"),
      createPairConstraint("together", "p2", "p3"),
      createPairConstraint("together", "p3", "p4"),
      createPairConstraint("together", "p5", "p6"),
      createPairConstraint("together", "p6", "p7"),
      createPairConstraint("together", "p8", "p9"),
    ];
    const result = solveIntroductionChain(people(11), rules, 1);
    expect(result.chain).toHaveLength(11);
    const position = new Map(result.chain.map((person, index) => [person.id, index]));
    const adjacent = (first: string, second: string) => {
      const difference = Math.abs((position.get(first) ?? -1) - (position.get(second) ?? -1));
      return difference === 1 || difference === 10;
    };
    for (const rule of rules) expect(adjacent(rule.firstId, rule.secondId)).toBe(true);
  });

  it("rejects direct Secret Santa calls below the minimum group size", () => {
    expect(() => solveSecretSanta(people(2), [], { allowMutual: false }, 1)).toThrow(/at least 3/);
    expect(() => solveSecretSanta(people(1), [], { allowMutual: true }, 1)).toThrow(/at least 2/);
  });

  it("normalizes criterion values independently of locale", () => {
    expect(normalizeCriterionValue("I")).toBe("i");
    expect(normalizeCriterionValue("İ")).toBe("i̇");
  });

  it("allows reciprocal directed introductions in a two-person closed chain", () => {
    const rules = [createPairConstraint("together", "p1", "p2", "directed"), createPairConstraint("together", "p2", "p1", "directed")];
    const result = solveIntroductionChain(people(2), rules, 7);
    expect(result.chain.map((person) => person.id).sort()).toEqual(["p1", "p2"]);
  });

  it("rejects mixed-direction gift contradictions", () => {
    const participants = people(4);
    const rules = [createPairConstraint("together", "p1", "p2"), createPairConstraint("apart", "p1", "p2", "directed")];
    expect(validatePairConstraints(participants, rules, "gift")).toEqual([expect.stringMatching(/required together and apart/)]);
    expect(() => solveSecretSanta(participants, rules, { allowMutual: true }, 7)).toThrow(/required together and apart/);
  });

  it("keeps valid one-way introduction rules distinct from contradictions", () => {
    const participants = people(4);
    const rules = [createPairConstraint("together", "p1", "p2"), createPairConstraint("apart", "p1", "p2", "directed")];
    expect(validatePairConstraints(participants, rules, "introduction")).toEqual([]);
    const result = solveIntroductionChain(participants, rules, 7);
    const position = new Map(result.chain.map((person, index) => [person.id, index]));
    const introduces = (from: string, to: string) => position.get(to) === ((position.get(from) ?? -1) + 1) % participants.length;
    expect(introduces("p1", "p2") || introduces("p2", "p1")).toBe(true);
    expect(introduces("p1", "p2")).toBe(false);
  });

  it("rejects closed introduction subcircles during validation", () => {
    const participants = people(4);
    const rules = [createPairConstraint("together", "p1", "p2"), createPairConstraint("together", "p2", "p3"), createPairConstraint("together", "p3", "p1")];
    expect(validateIntroductionChainRules(participants, rules)).toEqual([expect.stringMatching(/closed subcircle/)]);
    expect(() => solveIntroductionChain(participants, rules, 7)).toThrow(/closed subcircle/);
  });
});
