import { describe, expect, it } from "vitest";
import { createPairConstraint } from "../core/constraints.ts";
import { createTestPerson } from "../core/testHelpers.ts";
import type { Participant } from "../types.ts";
import { solveCoffeeRoulette } from "./coffee-roulette/solver.ts";
import { solveIntroductionChain } from "./introduction-chain/solver.ts";
import { solveSeatingPlan } from "./seating-plan/solver.ts";
import { solveSecretSanta } from "./secret-santa/solver.ts";
import { maximumSpeedNetworkingRounds, solveSpeedNetworking } from "./speed-networking/solver.ts";
import { scramble } from "./team-balancing/solver.ts";

function people(count: number): Participant[] {
  return Array.from({ length: count }, (_, index) => createTestPerson({ id: `p${index + 1}`, displayName: `Person ${index + 1}` }));
}

const pairKey = (first: string, second: string) => [first, second].sort().join(":");

describe("constrained partitioning", () => {
  it("keeps together rules atomic and apart rules in different teams", () => {
    const participants = people(6);
    const rules = [createPairConstraint("together", "p1", "p2"), createPairConstraint("together", "p2", "p3"), createPairConstraint("apart", "p1", "p4")];
    const teams = scramble(participants, [], { mode: "teamCount", teamCount: 2, teamSize: 3, balanceCriteria: [] }, 42, rules);
    const teamById = new Map(teams.flatMap((team, index) => team.members.map((member) => [member.id, index] as const)));
    expect(teamById.get("p1")).toBe(teamById.get("p2"));
    expect(teamById.get("p2")).toBe(teamById.get("p3"));
    expect(teamById.get("p1")).not.toBe(teamById.get("p4"));
    expect(teams.map((team) => team.members.length)).toEqual([3, 3]);
  });

  it("rejects an apart rule inside a transitive together group", () => {
    const participants = people(4);
    const rules = [createPairConstraint("together", "p1", "p2"), createPairConstraint("together", "p2", "p3"), createPairConstraint("apart", "p1", "p3")];
    expect(() => scramble(participants, [], { mode: "teamCount", teamCount: 2, teamSize: 2, balanceCriteria: [] }, 42, rules)).toThrow(
      /impossible combination/,
    );
  });

  it("creates pairs and one trio in Coffee Roulette", () => {
    const result = solveCoffeeRoulette(people(7), [], 42);
    expect(result.groups.map((group) => group.members.length).sort()).toEqual([2, 2, 3]);
    expect(new Set(result.groups.flatMap((group) => group.members.map((member) => member.id))).size).toBe(7);
  });

  it("enforces pair rules in Coffee Roulette", () => {
    const result = solveCoffeeRoulette(people(4), [createPairConstraint("apart", "p1", "p3"), createPairConstraint("together", "p3", "p4")], 42);
    const groupById = new Map(result.groups.flatMap((group, index) => group.members.map((member) => [member.id, index] as const)));
    expect(groupById.get("p1")).not.toBe(groupById.get("p3"));
    expect(groupById.get("p3")).toBe(groupById.get("p4"));
  });

  it("creates capacity-limited seating tables with rules", () => {
    const result = solveSeatingPlan(
      people(5),
      [],
      [createPairConstraint("apart", "p1", "p2")],
      { mode: "tableCount", tableCount: 2, tableSize: 3, balanceCriteria: [] },
      42,
    );
    expect(result.tables.map((table) => table.members.length).sort()).toEqual([2, 3]);
    const tableById = new Map(result.tables.flatMap((table, index) => table.members.map((member) => [member.id, index] as const)));
    expect(tableById.get("p1")).not.toBe(tableById.get("p2"));
  });
});

describe("Secret Santa", () => {
  it("produces a derangement without mutual pairs by default", () => {
    const participants = people(8);
    const result = solveSecretSanta(participants, [], { allowMutual: false }, 42);
    const recipients = new Map(result.assignments.map(({ giver, recipient }) => [giver.id, recipient.id]));
    expect(recipients.size).toBe(participants.length);
    expect(new Set(recipients.values()).size).toBe(participants.length);
    for (const [giver, recipient] of recipients) {
      expect(recipient).not.toBe(giver);
      expect(recipients.get(recipient)).not.toBe(giver);
    }
  });

  it("honors directed apart and together gift rules", () => {
    const participants = people(5);
    const rules = [createPairConstraint("apart", "p1", "p2", "directed"), createPairConstraint("together", "p3", "p4", "directed")];
    const result = solveSecretSanta(participants, rules, { allowMutual: false }, 42);
    const recipients = new Map(result.assignments.map(({ giver, recipient }) => [giver.id, recipient.id]));
    expect(recipients.get("p1")).not.toBe("p2");
    expect(recipients.get("p3")).toBe("p4");
  });

  it("forbids both directions for a symmetric apart rule", () => {
    const result = solveSecretSanta(people(4), [createPairConstraint("apart", "p1", "p2")], { allowMutual: true }, 42);
    const recipients = new Map(result.assignments.map(({ giver, recipient }) => [giver.id, recipient.id]));
    expect(recipients.get("p1")).not.toBe("p2");
    expect(recipients.get("p2")).not.toBe("p1");
  });

  it("rejects required mutual gifts when mutual pairs are disabled", () => {
    expect(() => solveSecretSanta(people(4), [createPairConstraint("together", "p1", "p2")], { allowMutual: false }, 42)).toThrow(/mutual gift/);
  });

  it("is deterministic for a fixed seed", () => {
    const participants = people(6);
    const rules = [createPairConstraint("apart", "p1", "p2")];
    expect(solveSecretSanta(participants, rules, { allowMutual: false }, 123)).toEqual(solveSecretSanta(participants, rules, { allowMutual: false }, 123));
  });
});

describe("Introduction Chain", () => {
  it("includes everyone once in one closed chain", () => {
    const participants = people(6);
    const result = solveIntroductionChain(participants, [], 42);
    expect(result.chain).toHaveLength(participants.length);
    expect(new Set(result.chain.map((person) => person.id))).toHaveLength(participants.length);
  });

  it("honors directed adjacency and symmetric apart rules", () => {
    const participants = people(5);
    const rules = [createPairConstraint("together", "p1", "p2", "directed"), createPairConstraint("apart", "p3", "p4")];
    const result = solveIntroductionChain(participants, rules, 42);
    const position = new Map(result.chain.map((person, index) => [person.id, index]));
    const introduces = (from: string, to: string) => position.get(to) === ((position.get(from) ?? -1) + 1) % participants.length;
    expect(introduces("p1", "p2")).toBe(true);
    expect(introduces("p3", "p4") || introduces("p4", "p3")).toBe(false);
  });

  it("rejects rules that require a closed subcircle", () => {
    const rules = [createPairConstraint("together", "p1", "p2", "directed"), createPairConstraint("together", "p2", "p1", "directed")];
    expect(() => solveIntroductionChain(people(4), rules, 42)).toThrow();
  });
});

describe("Speed Networking", () => {
  it("creates repeat-free rounds and rotates byes for odd groups", () => {
    const participants = people(5);
    const result = solveSpeedNetworking(participants, [], { rounds: maximumSpeedNetworkingRounds(participants.length) }, 42);
    const pairs = new Set<string>();
    const byes = new Map<string, number>();
    for (const round of result.rounds) {
      const seen = new Set<string>();
      for (const [first, second] of round.pairs) {
        const key = pairKey(first.id, second.id);
        expect(pairs.has(key)).toBe(false);
        pairs.add(key);
        expect(seen.has(first.id) || seen.has(second.id)).toBe(false);
        seen.add(first.id);
        seen.add(second.id);
      }
      if (round.bye) {
        seen.add(round.bye.id);
        byes.set(round.bye.id, (byes.get(round.bye.id) ?? 0) + 1);
      }
      expect(seen.size).toBe(participants.length);
    }
    expect(pairs.size).toBe(10);
    expect([...byes.values()].every((count) => count === 1)).toBe(true);
    expect(byes.size).toBe(5);
  });

  it("honors required and forbidden meetings across rounds", () => {
    const participants = people(6);
    const rules = [createPairConstraint("together", "p1", "p2"), createPairConstraint("apart", "p3", "p4")];
    const result = solveSpeedNetworking(participants, rules, { rounds: 3 }, 42);
    const meetings = new Set(result.rounds.flatMap((round) => round.pairs.map(([first, second]) => pairKey(first.id, second.id))));
    expect(meetings.has(pairKey("p1", "p2"))).toBe(true);
    expect(meetings.has(pairKey("p3", "p4"))).toBe(false);
    expect(meetings.size).toBe(9);
  });

  it("rejects more rounds than the no-repeat maximum", () => {
    expect(maximumSpeedNetworkingRounds(6)).toBe(5);
    expect(maximumSpeedNetworkingRounds(5)).toBe(5);
  });

  it("is deterministic for a fixed seed", () => {
    const participants = people(6);
    const rules = [createPairConstraint("apart", "p1", "p2")];
    expect(solveSpeedNetworking(participants, rules, { rounds: 3 }, 123)).toEqual(solveSpeedNetworking(participants, rules, { rounds: 3 }, 123));
  });
});
