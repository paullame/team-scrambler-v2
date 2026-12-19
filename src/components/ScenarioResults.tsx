import type { AnyScenarioRun } from "../scenarios/index.ts";
import type { GroupWithMetrics, ParticipantGroup } from "../scenarios/types.ts";
import type { Team } from "../scenarios/team-balancing/types.ts";
import { QualityBanner } from "./QualityBanner.tsx";
import { TeamCard } from "./TeamCard.tsx";

interface Props {
  run: AnyScenarioRun;
  onRename: (teamId: string, name: string) => void;
  onMoveMember: (memberId: string, fromTeamId: string, toTeamId: string) => void;
  onCycleEmoji: (teamId: string) => void;
}

export function ScenarioResults({ run, onRename, onMoveMember, onCycleEmoji }: Props) {
  switch (run.kind) {
    case "team-balancing":
      return (
        <>
          <QualityBanner quality={run.result.quality} />
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(31rem,100%),1fr))] gap-4">
            {run.result.teams.map((team, index) => (
              <TeamCard
                key={team.id}
                index={index}
                team={team}
                onRename={onRename}
                onMoveMember={onMoveMember}
                onCycleEmoji={onCycleEmoji}
                availableTeams={run.result.teams.map(({ id, name }) => ({ id, name }))}
              />
            ))}
          </div>
        </>
      );
    case "seating-plan":
      return (
        <>
          <QualityBanner quality={run.result.quality} />
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(31rem,100%),1fr))] gap-4">
            {run.result.tables.map((table) => (
              <ReadOnlyGroupCard key={table.id} group={table} />
            ))}
          </div>
        </>
      );
    case "coffee-roulette":
      return (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(31rem,100%),1fr))] gap-4">
          {run.result.groups.map((group) => (
            <ReadOnlyGroupCard key={group.id} group={group} />
          ))}
        </div>
      );
    case "secret-santa":
      return (
        <div className="flex flex-col gap-4">
          <section className="card bg-base-100 border border-base-300">
            <div className="card-body py-4">
              <h2 className="card-title text-base">Gift assignments</h2>
              <p className="text-sm opacity-60">
                {run.result.cycles.length} gift {run.result.cycles.length === 1 ? "circle" : "circles"}
                {!run.config.allowMutual ? ", with no mutual pairs" : ""}
              </p>
              <div className="overflow-x-auto">
                <table className="table table-sm">
                  <thead>
                    <tr>
                      <th>Giver</th>
                      <th>Recipient</th>
                    </tr>
                  </thead>
                  <tbody>
                    {run.result.assignments.map(({ giver, recipient }) => (
                      <tr key={giver.id}>
                        <td>{giver.displayName}</td>
                        <td>{recipient.displayName}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(31rem,100%),1fr))] gap-4">
            {run.result.cycles.map((cycle, index) => (
              <section key={cycle.map((person) => person.id).join(":")} className="card bg-base-100 border border-base-300">
                <div className="card-body py-4 gap-2">
                  <h3 className="card-title text-sm">Circle {index + 1}</h3>
                  <ol className="text-sm flex flex-col gap-1">
                    {cycle.map((person, personIndex) => (
                      <li key={person.id}>
                        {person.displayName} gives to {cycle[(personIndex + 1) % cycle.length].displayName}
                      </li>
                    ))}
                  </ol>
                </div>
              </section>
            ))}
          </div>
        </div>
      );
    case "introduction-chain":
      return (
        <section className="card bg-base-100 border border-base-300 max-w-3xl">
          <div className="card-body py-4 gap-3">
            <h2 className="card-title text-base">Introduction order</h2>
            <p className="text-sm opacity-60">Each person introduces the next. The last person introduces the first.</p>
            <ol className="text-sm flex flex-col gap-2">
              {run.result.chain.map((person, index) => (
                <li key={person.id} className="rounded-border border border-base-300 px-3 py-2">
                  <span className="inline-block min-w-8 opacity-50">{index + 1}.</span>
                  {person.displayName} introduces {run.result.chain[(index + 1) % run.result.chain.length].displayName}
                </li>
              ))}
            </ol>
          </div>
        </section>
      );
    case "speed-networking":
      return (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(31rem,100%),1fr))] gap-4">
          {run.result.rounds.map((round) => (
            <section key={round.id} className="card bg-base-100 border border-base-300">
              <div className="card-body py-4 gap-3">
                <h2 className="card-title text-base">Round {round.round}</h2>
                <ul className="text-sm flex flex-col gap-1">
                  {round.pairs.map(([first, second]) => (
                    <li key={`${first.id}:${second.id}`}>
                      {first.displayName} meets {second.displayName}
                    </li>
                  ))}
                </ul>
                {round.bye && <p className="text-sm opacity-60">Bye: {round.bye.displayName}</p>}
              </div>
            </section>
          ))}
        </div>
      );
  }
}

function ReadOnlyGroupCard({ group }: { group: ParticipantGroup | GroupWithMetrics | Team }) {
  const metrics = "metrics" in group ? group.metrics : [];
  return (
    <section className="card bg-base-100 border border-base-300">
      <div className="card-body py-4 gap-3">
        <div className="flex items-center gap-2">
          <h2 className="card-title text-base">{group.name}</h2>
          <span className="text-xs opacity-40 ms-auto">
            {group.members.length} {group.members.length === 1 ? "person" : "people"}
          </span>
        </div>
        <ul className="text-sm flex flex-col gap-1">
          {group.members.map((person) => (
            <li key={person.id}>{person.displayName}</li>
          ))}
        </ul>
        {metrics.length > 0 && (
          <div className="flex flex-col gap-1.5 pt-1">
            {metrics.map((metric) => (
              <div key={metric.key} className="flex flex-col gap-1">
                <span className="text-xs opacity-50 uppercase tracking-wide">{metric.label}</span>
                <div className="flex flex-wrap gap-1">
                  {Object.entries(metric.ratios)
                    .sort(([, first], [, second]) => second - first)
                    .map(([value, ratio]) => (
                      <span key={value} className="badge badge-ghost badge-sm" title={`${metric.counts[value]} / ${group.members.length}`}>
                        {value} {Math.round(ratio * 100)}%
                      </span>
                    ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
