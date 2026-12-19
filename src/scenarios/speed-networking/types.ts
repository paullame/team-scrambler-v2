import type { Participant } from "../../types.ts";
import type { ScenarioRun } from "../types.ts";

export interface SpeedNetworkingConfig {
  rounds: number;
}

export interface SpeedNetworkingRound {
  id: string;
  round: number;
  pairs: Array<[Participant, Participant]>;
  bye: Participant | null;
}

export interface SpeedNetworkingResult {
  rounds: SpeedNetworkingRound[];
}

export type SpeedNetworkingRun = ScenarioRun<"speed-networking", SpeedNetworkingConfig, SpeedNetworkingResult>;
