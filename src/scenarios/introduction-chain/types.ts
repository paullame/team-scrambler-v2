import type { Participant } from "../../types.ts";
import type { ScenarioRun } from "../types.ts";

export type IntroductionChainConfig = Record<string, never>;

export interface IntroductionChainResult {
  chain: Participant[];
}

export type IntroductionChainRun = ScenarioRun<"introduction-chain", IntroductionChainConfig, IntroductionChainResult>;
