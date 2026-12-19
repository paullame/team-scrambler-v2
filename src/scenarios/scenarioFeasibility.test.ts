import { describe, expect, it } from "vitest";
import { createPairConstraint } from "../core/constraints.ts";
import { createTestPerson } from "../core/testHelpers.ts";
import type { Participant } from "../types.ts";
import { introductionChainScenario } from "./introduction-chain/index.ts";
import { secretSantaScenario } from "./secret-santa/index.ts";
import { solveCoffeeRoulette } from "./coffee-roulette/solver.ts";
import { solveIntroductionChain } from "./introduction-chain/solver.ts";
import { solveSecretSanta } from "./secret-santa/solver.ts";
import { solveSpeedNetworking } from "./speed-networking/solver.ts";

function people(count: number): Participant[] {
  return Array.from({ length: count }, (_, index) => createTestPerson({ id: `p${index + 1}`, displayName: `P${index + 1}` }));
}

describe("scenario feasibility boundaries", () => {
  it("allows two-person Secret Santa only when mutual pairs are enabled", () => {
    expect(secretSantaScenario.validate(people(2), [], { allowMutual: false }, [])).toMatchObject([expect.stringMatching(/at least 3/)]);
    expect(secretSantaScenario.validate(people(2), [], { allowMutual: true }, [])).toEqual([]);
    const result = solveSecretSanta(people(2), [], { allowMutual: true }, 42);
    expect(result.cycles).toHaveLength(1);
    expect(result.cycles[0]).toHaveLength(2);
  });

  it("rejects a symmetric apart rule in a three-person no-mutual gift group", () => {
    const rules = [createPairConstraint("apart", "p1", "p2")];
    expect(() => solveSecretSanta(people(3), rules, { allowMutual: false }, 42)).toThrow(/No valid Secret Santa/);
  });

  it("allows a directed apart rule in a three-person no-mutual gift group", () => {
    const rules = [createPairConstraint("apart", "p1", "p2", "directed")];
    const result = solveSecretSanta(people(3), rules, { allowMutual: false }, 42);
    const recipients = new Map(result.assignments.map(({ giver, recipient }) => [giver.id, recipient.id]));
    expect(recipients.get("p1")).not.toBe("p2");
  });

  it("rejects symmetric apart in a two-person introduction circle", () => {
    const rules = [createPairConstraint("apart", "p1", "p2")];
    expect(() => solveIntroductionChain(people(2), rules, 42)).toThrow(/No single introduction chain/);
  });

  it("validates Introduction Chain minimum participation", () => {
    expect(introductionChainScenario.validate(people(1), [], {}, [])).toMatchObject([expect.stringMatching(/at least 2/)]);
  });

  it("rejects a together component larger than every coffee pair", () => {
    const rules = [createPairConstraint("together", "p1", "p2"), createPairConstraint("together", "p2", "p3")];
    expect(() => solveCoffeeRoulette(people(4), rules, 42)).toThrow(/larger than the available capacity/);
  });

  it("allows one trio component in an odd Coffee Roulette group", () => {
    const rules = [createPairConstraint("together", "p1", "p2"), createPairConstraint("together", "p2", "p3")];
    const result = solveCoffeeRoulette(people(5), rules, 42);
    expect(result.groups.some((group) => group.members.length === 3)).toBe(true);
  });

  it("rejects a required meeting that is also forbidden", () => {
    const rules = [createPairConstraint("together", "p1", "p2"), createPairConstraint("apart", "p1", "p2")];
    expect(() => solveSpeedNetworking(people(4), rules, { rounds: 2 }, 42)).toThrow(/required meeting is also forbidden/);
  });
});
