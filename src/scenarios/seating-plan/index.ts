import type { CriteriaField, PairConstraint, Participant } from "../../types.ts";
import { validatePairConstraints } from "../../core/constraints.ts";
import type { ScenarioDefinition } from "../types.ts";
import { solveSeatingPlan } from "./solver.ts";
import type { SeatingPlanConfig, SeatingPlanResult, SeatingPlanRun } from "./types.ts";

function validate(participants: Participant[], _criteria: CriteriaField[], config: SeatingPlanConfig, constraints: PairConstraint[]): string[] {
  const errors: string[] = [];
  if (participants.length === 0) errors.push("Add at least 1 participant before generating a seating plan.");
  const value = config.mode === "tableCount" ? config.tableCount : config.tableSize;
  if (!Number.isFinite(value) || value < 1) errors.push("Table count and table size must be positive whole numbers.");
  errors.push(...validatePairConstraints(participants, constraints, "group"));
  return errors;
}

export const seatingPlanScenario: ScenarioDefinition<"seating-plan", SeatingPlanConfig, SeatingPlanResult> = {
  id: "seating-plan",
  label: "Seating Plan",
  validate,
  generate(participants, criteria, config, constraints, seed, participantRevision): SeatingPlanRun {
    const configSnapshot = structuredClone(config);
    const constraintSnapshot = structuredClone(constraints);
    return {
      schemaVersion: 2,
      kind: "seating-plan",
      seed,
      config: configSnapshot,
      constraints: constraintSnapshot,
      participantRevision,
      result: solveSeatingPlan(participants, criteria, constraintSnapshot, configSnapshot, seed),
    };
  },
};

export * from "./solver.ts";
export type * from "./types.ts";
