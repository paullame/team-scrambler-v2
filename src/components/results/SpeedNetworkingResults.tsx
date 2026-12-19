import { Coffee, Network, UserRound } from "lucide-react";
import type { SpeedNetworkingRun } from "../../scenarios/speed-networking/types.ts";

export function SpeedNetworkingResults({ run }: { run: SpeedNetworkingRun }) {
  return (
    <div className="result-stack">
      <div className="result-intro">
        <Network className="size-5" aria-hidden="true" />
        <div>
          <h3>Round timeline</h3>
          <p>Move to the next round when the timer ends. No pair repeats.</p>
        </div>
      </div>
      <ol className="speed-timeline">
        {run.result.rounds.map((round) => (
          <li key={round.id} className="speed-round">
            <div className="speed-round__marker" aria-hidden="true">
              <span>{round.round}</span>
            </div>
            <section className="speed-round__card" aria-labelledby={`${round.id}-title`}>
              <div className="result-card-header">
                <h4 id={`${round.id}-title`}>Round {round.round}</h4>
                <span>
                  {round.pairs.length} {round.pairs.length === 1 ? "meeting" : "meetings"}
                </span>
              </div>
              <ul className="speed-pair-grid" aria-label={`Round ${round.round} pairings`}>
                {round.pairs.map(([first, second]) => (
                  <li key={`${first.id}:${second.id}`} className="speed-pair">
                    <span>{first.displayName}</span>
                    <Coffee className="size-4" aria-hidden="true" />
                    <span>{second.displayName}</span>
                  </li>
                ))}
              </ul>
              {round.bye && (
                <p className="speed-bye">
                  <UserRound className="size-4" aria-hidden="true" />
                  <span>
                    <strong>{round.bye.displayName}</strong> has a bye this round.
                  </span>
                </p>
              )}
            </section>
          </li>
        ))}
      </ol>
    </div>
  );
}
