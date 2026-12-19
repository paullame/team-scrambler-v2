import type { CriteriaField, PairConstraint, Participant } from "../types.ts";

/** Result envelope shared by every grouping scenario. */
export interface ScenarioRun<K extends string, C, R> {
  schemaVersion: 2;
  kind: K;
  seed: number;
  config: C;
  constraints: PairConstraint[];
  participantRevision: number;
  result: R;
}

/** Shared metadata for constraints; each scenario owns its parameter shape. */
export interface ScenarioConstraint<K extends string = string, P = unknown> {
  kind: K;
  strength: "hard" | "soft";
  parameters: P;
}

/** Contract implemented by an independently configurable grouping scenario. */
export interface ScenarioDefinition<K extends string, C, R> {
  id: K;
  label: string;
  validate(participants: Participant[], criteria: CriteriaField[], config: C, constraints: PairConstraint[]): string[];
  generate(
    participants: Participant[],
    criteria: CriteriaField[],
    config: C,
    constraints: PairConstraint[],
    seed: number,
    participantRevision: number,
  ): ScenarioRun<K, C, R>;
}

export interface ParticipantGroup {
  id: string;
  name: string;
  members: Participant[];
}

export interface CriterionDistribution {
  key: string;
  label: string;
  counts: Record<string, number>;
  ratios: Record<string, number>;
}

export interface CriterionQuality {
  key: string;
  label: string;
  mode: "ratio" | "diversity";
  score: number;
  limited: boolean;
}

export interface ScrambleQuality {
  criteria: CriterionQuality[];
  overall: number;
}

export interface GroupWithMetrics extends ParticipantGroup {
  metrics: CriterionDistribution[];
}
