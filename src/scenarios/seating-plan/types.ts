import type { GroupWithMetrics, ScrambleQuality, ScenarioRun } from "../types.ts";

export type SeatingDistributionMode = "tableCount" | "tableSize";

export interface SeatingPlanConfig {
  mode: SeatingDistributionMode;
  tableCount: number;
  tableSize: number;
  balanceCriteria: string[];
}

export interface SeatingPlanResult {
  tables: GroupWithMetrics[];
  quality: ScrambleQuality;
}

export type SeatingPlanRun = ScenarioRun<"seating-plan", SeatingPlanConfig, SeatingPlanResult>;
