import type { GroupWithMetrics, ScrambleQuality, ScenarioRun } from "../types.ts";

export type { CriterionDistribution, CriterionQuality, ScrambleQuality } from "../types.ts";

export type DistributionMode = "teamCount" | "teamSize";

export interface ScramblerConfig {
  mode: DistributionMode;
  teamCount: number;
  teamSize: number;
  balanceCriteria: string[];
}

export interface Team extends GroupWithMetrics {
  emoji: string;
}

export interface TeamBalancingResult {
  teams: Team[];
  quality: ScrambleQuality;
}

export type TeamBalancingRun = ScenarioRun<"team-balancing", ScramblerConfig, TeamBalancingResult>;
