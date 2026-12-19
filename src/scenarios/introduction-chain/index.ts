import type { CriteriaField, PairConstraint, Participant } from "../../types.ts";
import { validatePairConstraints } from "../../core/constraints.ts";
import type { ScenarioDefinition } from "../types.ts";
import { solveIntroductionChain, validateIntroductionChainRules } from "./solver.ts";
import type { IntroductionChainConfig, IntroductionChainResult, IntroductionChainRun } from "./types.ts";

function validate(participants: Participant[], _criteria: CriteriaField[], _config: IntroductionChainConfig, constraints: PairConstraint[]): string[] {
  return [...validatePairConstraints(participants, constraints, "introduction"), ...validateIntroductionChainRules(participants, constraints)];
}

export const introductionChainScenario: ScenarioDefinition<"introduction-chain", IntroductionChainConfig, IntroductionChainResult> = {
  id: "introduction-chain",
  label: "Introduction Chain",
  validate,
  generate(participants, _criteria, config, constraints, seed, participantRevision): IntroductionChainRun {
    const configSnapshot = structuredClone(config);
    const constraintSnapshot = structuredClone(constraints);
    return {
      schemaVersion: 2,
      kind: "introduction-chain",
      seed,
      config: configSnapshot,
      constraints: constraintSnapshot,
      participantRevision,
      result: solveIntroductionChain(participants, constraintSnapshot, seed),
    };
  },
};

export * from "./solver.ts";
export type * from "./types.ts";
