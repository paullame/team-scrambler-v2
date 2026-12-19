import { describe, expect, it } from "vitest";
import { createPairConstraint } from "../core/constraints.ts";
import { createTestPerson } from "../core/testHelpers.ts";
import type { Participant } from "../types.ts";
import { solveIntroductionChain } from "./introduction-chain/solver.ts";
import { solveSecretSanta } from "./secret-santa/solver.ts";
import { maximumSpeedNetworkingRounds, solveSpeedNetworking } from "./speed-networking/solver.ts";

function people(count: number): Participant[] {
  return Array.from({ length: count }, (_, index) => createTestPerson({ id: `p${index}`, displayName: `P${index}` }));
}

const key = (first: string, second: string) => [first, second].sort().join(":");

describe("seeded scenario invariants", () => {
  it("holds Secret Santa invariants across group sizes and seeds", () => {
    for (let count = 4; count <= 12; count++) {
      for (let seed = 1; seed <= 12; seed++) {
        const participants = people(count);
        const result = solveSecretSanta(participants, [createPairConstraint("apart", "p0", "p1")], { allowMutual: false }, seed);
        const recipients = new Map(result.assignments.map(({ giver, recipient }) => [giver.id, recipient.id]));
        expect(recipients.size).toBe(count);
        expect(new Set(recipients.values()).size).toBe(count);
        for (const [giver, recipient] of recipients) {
          expect(recipient).not.toBe(giver);
          expect(recipients.get(recipient)).not.toBe(giver);
        }
        expect(recipients.get("p0")).not.toBe("p1");
        expect(recipients.get("p1")).not.toBe("p0");
        expect(
          result.cycles
            .flat()
            .map((person) => person.id)
            .sort(),
        ).toEqual(participants.map((person) => person.id).sort());
      }
    }
  });

  it("holds Introduction Chain invariants across group sizes and seeds", () => {
    for (let count = 4; count <= 10; count++) {
      for (let seed = 1; seed <= 10; seed++) {
        const participants = people(count);
        const result = solveIntroductionChain(participants, [createPairConstraint("apart", "p0", "p1")], seed);
        expect(result.chain.map((person) => person.id).sort()).toEqual(participants.map((person) => person.id).sort());
        const position = new Map(result.chain.map((person, index) => [person.id, index]));
        const adjacent = (first: string, second: string) => {
          const difference = Math.abs((position.get(first) ?? -1) - (position.get(second) ?? -1));
          return difference === 1 || difference === count - 1;
        };
        expect(adjacent("p0", "p1")).toBe(false);
      }
    }
  });

  it("holds Speed Networking invariants across group sizes and seeds", () => {
    for (let count = 2; count <= 10; count++) {
      const maximum = maximumSpeedNetworkingRounds(count);
      for (let seed = 1; seed <= 8; seed++) {
        const participants = people(count);
        const rounds = Math.max(1, Math.min(3, maximum));
        const result = solveSpeedNetworking(participants, [], { rounds }, seed);
        const pairs = new Set<string>();
        const byeCounts = new Map<string, number>(participants.map((person) => [person.id, 0]));
        for (const round of result.rounds) {
          const seen = new Set<string>();
          for (const [first, second] of round.pairs) {
            const pair = key(first.id, second.id);
            expect(pairs.has(pair)).toBe(false);
            pairs.add(pair);
            expect(seen.has(first.id) || seen.has(second.id)).toBe(false);
            seen.add(first.id);
            seen.add(second.id);
          }
          if (round.bye) {
            expect(seen.has(round.bye.id)).toBe(false);
            seen.add(round.bye.id);
            byeCounts.set(round.bye.id, (byeCounts.get(round.bye.id) ?? 0) + 1);
          }
          expect(seen.size).toBe(count);
        }
        const counts = [...byeCounts.values()];
        expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
      }
    }
  });
});
