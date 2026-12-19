import type { TeamBalancingRun } from "../../scenarios/team-balancing/types.ts";
import { QualityBanner } from "../QualityBanner.tsx";
import { TeamCard } from "../TeamCard.tsx";

interface Props {
  run: TeamBalancingRun;
  onRename: (teamId: string, name: string) => void;
  onMoveMember: (memberId: string, fromTeamId: string, toTeamId: string) => void;
  onCycleEmoji: (teamId: string) => void;
}

export function TeamBalancingResults({ run, onRename, onMoveMember, onCycleEmoji }: Props) {
  const availableTeams = run.result.teams.map(({ id, name }) => ({ id, name }));
  return (
    <div className="result-stack">
      <QualityBanner quality={run.result.quality} />
      <div className="mixing-grid" aria-label="Team mixing bowls">
        {run.result.teams.map((team, index) => (
          <TeamCard
            key={team.id}
            index={index}
            team={team}
            onRename={onRename}
            onMoveMember={onMoveMember}
            onCycleEmoji={onCycleEmoji}
            availableTeams={availableTeams}
          />
        ))}
      </div>
      <p className="result-hint">Drag a person between bowls, or use their Move menu. Select a bowl name to rename it.</p>
    </div>
  );
}
