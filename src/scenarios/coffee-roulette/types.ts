import type { ScenarioRun, ParticipantGroup } from "../types.ts";

export type CoffeeRouletteConfig = Record<string, never>;

export interface CoffeeRouletteResult {
  groups: ParticipantGroup[];
}

export type CoffeeRouletteRun = ScenarioRun<"coffee-roulette", CoffeeRouletteConfig, CoffeeRouletteResult>;
