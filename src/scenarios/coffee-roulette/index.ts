import type { CriteriaField, PairConstraint, Participant } from "../../types.ts";
import { validatePairConstraints } from "../../core/constraints.ts";
import type { ScenarioDefinition } from "../types.ts";
import { solveCoffeeRoulette } from "./solver.ts";
import type { CoffeeRouletteConfig, CoffeeRouletteResult, CoffeeRouletteRun } from "./types.ts";

function validate(participants: Participant[], _criteria: CriteriaField[], _config: CoffeeRouletteConfig, constraints: PairConstraint[]): string[] {
  const errors = validatePairConstraints(participants, constraints, "group");
  if (participants.length < 2) errors.push("Coffee Roulette needs at least 2 participants.");
  return errors;
}

export const coffeeRouletteScenario: ScenarioDefinition<"coffee-roulette", CoffeeRouletteConfig, CoffeeRouletteResult> = {
  id: "coffee-roulette",
  label: "Coffee Roulette",
  validate,
  generate(participants, _criteria, config, constraints, seed, participantRevision): CoffeeRouletteRun {
    const configSnapshot = structuredClone(config);
    const constraintSnapshot = structuredClone(constraints);
    return {
      schemaVersion: 2,
      kind: "coffee-roulette",
      seed,
      config: configSnapshot,
      constraints: constraintSnapshot,
      participantRevision,
      result: solveCoffeeRoulette(participants, constraintSnapshot, seed),
    };
  },
};

export * from "./solver.ts";
export type * from "./types.ts";
