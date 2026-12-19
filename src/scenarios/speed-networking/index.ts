import type { CriteriaField, PairConstraint, Participant } from "../../types.ts";
import { validatePairConstraints } from "../../core/constraints.ts";
import type { ScenarioDefinition } from "../types.ts";
import { solveSpeedNetworking, validateSpeedNetworkingRules } from "./solver.ts";
import type { SpeedNetworkingConfig, SpeedNetworkingResult, SpeedNetworkingRun } from "./types.ts";

function validate(participants: Participant[], _criteria: CriteriaField[], config: SpeedNetworkingConfig, constraints: PairConstraint[]): string[] {
  return [...validatePairConstraints(participants, constraints, "meeting"), ...validateSpeedNetworkingRules(participants, constraints, config)];
}

export const speedNetworkingScenario: ScenarioDefinition<"speed-networking", SpeedNetworkingConfig, SpeedNetworkingResult> = {
  id: "speed-networking",
  label: "Speed Networking",
  validate,
  generate(participants, _criteria, config, constraints, seed, participantRevision): SpeedNetworkingRun {
    const configSnapshot = structuredClone(config);
    const constraintSnapshot = structuredClone(constraints);
    return {
      schemaVersion: 2,
      kind: "speed-networking",
      seed,
      config: configSnapshot,
      constraints: constraintSnapshot,
      participantRevision,
      result: solveSpeedNetworking(participants, constraintSnapshot, configSnapshot, seed),
    };
  },
};

export * from "./solver.ts";
export type * from "./types.ts";
