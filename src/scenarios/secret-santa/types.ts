import type { Participant } from "../../types.ts";
import type { ScenarioRun } from "../types.ts";

export interface SecretSantaConfig {
  allowMutual: boolean;
}

export interface GiftAssignment {
  giver: Participant;
  recipient: Participant;
}

export interface SecretSantaResult {
  assignments: GiftAssignment[];
  cycles: Participant[][];
}

export type SecretSantaRun = ScenarioRun<"secret-santa", SecretSantaConfig, SecretSantaResult>;
