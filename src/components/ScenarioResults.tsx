import type { AnyScenarioRun } from "../scenarios/index.ts";
import { CoffeeRouletteResults } from "./results/CoffeeRouletteResults.tsx";
import { IntroductionChainResults } from "./results/IntroductionChainResults.tsx";
import { SeatingPlanResults } from "./results/SeatingPlanResults.tsx";
import { SecretSantaResults } from "./results/SecretSantaResults.tsx";
import { SpeedNetworkingResults } from "./results/SpeedNetworkingResults.tsx";
import { TeamBalancingResults } from "./results/TeamBalancingResults.tsx";

interface Props {
  run: AnyScenarioRun;
  onRename: (teamId: string, name: string) => void;
  onMoveMember: (memberId: string, fromTeamId: string, toTeamId: string) => void;
  onCycleEmoji: (teamId: string) => void;
}

export function ScenarioResults({ run, onRename, onMoveMember, onCycleEmoji }: Props) {
  switch (run.kind) {
    case "team-balancing":
      return <TeamBalancingResults run={run} onRename={onRename} onMoveMember={onMoveMember} onCycleEmoji={onCycleEmoji} />;
    case "seating-plan":
      return <SeatingPlanResults run={run} />;
    case "coffee-roulette":
      return <CoffeeRouletteResults run={run} />;
    case "secret-santa":
      return <SecretSantaResults run={run} />;
    case "introduction-chain":
      return <IntroductionChainResults run={run} />;
    case "speed-networking":
      return <SpeedNetworkingResults run={run} />;
  }
}
