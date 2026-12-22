import type { CriteriaField, PairConstraint, PairConstraintSemantics, Participant } from "../types.ts";
import { coffeeRouletteScenario } from "./coffee-roulette/index.ts";
import type { CoffeeRouletteRun } from "./coffee-roulette/types.ts";
import { introductionChainScenario } from "./introduction-chain/index.ts";
import type { IntroductionChainRun } from "./introduction-chain/types.ts";
import { seatingPlanScenario } from "./seating-plan/index.ts";
import type { SeatingPlanConfig, SeatingPlanRun } from "./seating-plan/types.ts";
import { secretSantaScenario } from "./secret-santa/index.ts";
import type { SecretSantaConfig, SecretSantaRun } from "./secret-santa/types.ts";
import { speedNetworkingScenario, maximumSpeedNetworkingRounds } from "./speed-networking/index.ts";
import type { SpeedNetworkingConfig, SpeedNetworkingRun } from "./speed-networking/types.ts";
import { teamBalancingScenario } from "./team-balancing/index.ts";
import type { ScramblerConfig, TeamBalancingRun } from "./team-balancing/types.ts";

export const scenarioRegistry = {
  "team-balancing": teamBalancingScenario,
  "secret-santa": secretSantaScenario,
  "coffee-roulette": coffeeRouletteScenario,
  "introduction-chain": introductionChainScenario,
  "seating-plan": seatingPlanScenario,
  "speed-networking": speedNetworkingScenario,
} as const;

export type ScenarioId = keyof typeof scenarioRegistry;

export interface ScenarioConfigMap {
  "team-balancing": ScramblerConfig;
  "secret-santa": SecretSantaConfig;
  "coffee-roulette": Record<string, never>;
  "introduction-chain": Record<string, never>;
  "seating-plan": SeatingPlanConfig;
  "speed-networking": SpeedNetworkingConfig;
}

export type ScenarioConfigs = { [K in ScenarioId]: ScenarioConfigMap[K] };
export type ScenarioConfig = ScenarioConfigMap[ScenarioId];
export type AnyScenarioRun = TeamBalancingRun | SecretSantaRun | CoffeeRouletteRun | IntroductionChainRun | SeatingPlanRun | SpeedNetworkingRun;
export type AnyScenarioResult = AnyScenarioRun["result"];

export const scenarioSemantics: Record<ScenarioId, PairConstraintSemantics> = {
  "team-balancing": "group",
  "secret-santa": "gift",
  "coffee-roulette": "group",
  "introduction-chain": "introduction",
  "seating-plan": "group",
  "speed-networking": "meeting",
};

export const scenarioList = Object.values(scenarioRegistry).map((scenario) => ({ id: scenario.id as ScenarioId, label: scenario.label }));

export function createDefaultScenarioConfigs(criteria: CriteriaField[], participantCount: number): ScenarioConfigs {
  const balanceCriteria = criteria.map((criterion) => criterion.key);
  return {
    "team-balancing": { mode: "teamCount", teamCount: 4, teamSize: 5, balanceCriteria },
    "secret-santa": { allowMutual: false },
    "coffee-roulette": {},
    "introduction-chain": {},
    "seating-plan": { mode: "tableCount", tableCount: 4, tableSize: 5, balanceCriteria: [...balanceCriteria] },
    "speed-networking": { rounds: Math.max(1, Math.min(3, maximumSpeedNetworkingRounds(participantCount))) },
  };
}

export function emptyScenarioConstraints(): Record<ScenarioId, PairConstraint[]> {
  return {
    "team-balancing": [],
    "secret-santa": [],
    "coffee-roulette": [],
    "introduction-chain": [],
    "seating-plan": [],
    "speed-networking": [],
  };
}

export function validateScenario(
  id: ScenarioId,
  participants: Participant[],
  criteria: CriteriaField[],
  configs: ScenarioConfigs,
  constraints: PairConstraint[],
): string[] {
  switch (id) {
    case "team-balancing":
      return teamBalancingScenario.validate(participants, criteria, configs[id], constraints);
    case "secret-santa":
      return secretSantaScenario.validate(participants, criteria, configs[id], constraints);
    case "coffee-roulette":
      return coffeeRouletteScenario.validate(participants, criteria, configs[id], constraints);
    case "introduction-chain":
      return introductionChainScenario.validate(participants, criteria, configs[id], constraints);
    case "seating-plan":
      return seatingPlanScenario.validate(participants, criteria, configs[id], constraints);
    case "speed-networking":
      return speedNetworkingScenario.validate(participants, criteria, configs[id], constraints);
  }
}

export function generateScenario(
  id: ScenarioId,
  participants: Participant[],
  criteria: CriteriaField[],
  configs: ScenarioConfigs,
  constraints: PairConstraint[],
  seed: number,
  participantRevision: number,
): AnyScenarioRun {
  switch (id) {
    case "team-balancing":
      return teamBalancingScenario.generate(participants, criteria, configs[id], constraints, seed, participantRevision);
    case "secret-santa":
      return secretSantaScenario.generate(participants, criteria, configs[id], constraints, seed, participantRevision);
    case "coffee-roulette":
      return coffeeRouletteScenario.generate(participants, criteria, configs[id], constraints, seed, participantRevision);
    case "introduction-chain":
      return introductionChainScenario.generate(participants, criteria, configs[id], constraints, seed, participantRevision);
    case "seating-plan":
      return seatingPlanScenario.generate(participants, criteria, configs[id], constraints, seed, participantRevision);
    case "speed-networking":
      return speedNetworkingScenario.generate(participants, criteria, configs[id], constraints, seed, participantRevision);
  }
}

export function scenarioRunSummary(run: AnyScenarioRun): string {
  switch (run.kind) {
    case "team-balancing":
      return `${run.result.teams.length} teams`;
    case "secret-santa":
      return `${run.result.assignments.length} assignments`;
    case "coffee-roulette":
      return `${run.result.groups.length} groups`;
    case "introduction-chain":
      return "1 chain";
    case "seating-plan":
      return `${run.result.tables.length} tables`;
    case "speed-networking":
      return `${run.result.rounds.length} rounds`;
  }
}

/**
 * How many clusters the stir animation should settle into — mirrors the
 * group structure each scenario produces (teams, tables, pairs, one circle).
 */
export function scenarioClusterCount(id: ScenarioId, configs: ScenarioConfigs, peopleCount: number): number {
  if (peopleCount <= 0) return 0;
  switch (id) {
    case "team-balancing": {
      const config = configs["team-balancing"];
      return config.mode === "teamCount" ? Math.max(1, Math.floor(config.teamCount)) : Math.max(1, Math.ceil(peopleCount / Math.max(1, config.teamSize)));
    }
    case "seating-plan": {
      const config = configs["seating-plan"];
      return config.mode === "tableCount" ? Math.max(1, Math.floor(config.tableCount)) : Math.max(1, Math.ceil(peopleCount / Math.max(1, config.tableSize)));
    }
    case "secret-santa":
    case "introduction-chain":
      return 1;
    case "coffee-roulette":
    case "speed-networking":
      return Math.max(1, Math.ceil(peopleCount / 2));
  }
}

/** Noun for the stir animation's cluster labels — mirrors what each scenario calls its groups. */
export function scenarioClusterNoun(id: ScenarioId): string {
  switch (id) {
    case "team-balancing":
      return "Team";
    case "seating-plan":
      return "Table";
    case "coffee-roulette":
    case "speed-networking":
      return "Pair";
    case "secret-santa":
    case "introduction-chain":
      return "Circle";
  }
}

export type { ScenarioRun } from "./types.ts";
export type * from "./types.ts";
export { teamBalancingScenario };
