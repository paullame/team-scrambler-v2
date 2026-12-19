import type { CriteriaField, PairConstraint, Participant } from "../../types.ts";
import { validatePairConstraints } from "../../core/constraints.ts";
import type { ScenarioDefinition } from "../types.ts";
import { solveSecretSanta, validateSecretSantaRules } from "./solver.ts";
import type { SecretSantaConfig, SecretSantaResult, SecretSantaRun } from "./types.ts";

function validate(participants: Participant[], _criteria: CriteriaField[], config: SecretSantaConfig, constraints: PairConstraint[]): string[] {
  return [...validatePairConstraints(participants, constraints, "gift"), ...validateSecretSantaRules(participants, constraints, config)];
}

export const secretSantaScenario: ScenarioDefinition<"secret-santa", SecretSantaConfig, SecretSantaResult> = {
  id: "secret-santa",
  label: "Secret Santa",
  validate,
  generate(participants, _criteria, config, constraints, seed, participantRevision): SecretSantaRun {
    const configSnapshot = structuredClone(config);
    const constraintSnapshot = structuredClone(constraints);
    return {
      schemaVersion: 2,
      kind: "secret-santa",
      seed,
      config: configSnapshot,
      constraints: constraintSnapshot,
      participantRevision,
      result: solveSecretSanta(participants, constraintSnapshot, configSnapshot, seed),
    };
  },
};

export * from "./solver.ts";
export type * from "./types.ts";
