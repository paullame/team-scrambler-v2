import { ArrowRight, Gift, RotateCcw } from "lucide-react";
import type { SecretSantaRun } from "../../scenarios/secret-santa/types.ts";

export function SecretSantaResults({ run }: { run: SecretSantaRun }) {
  return (
    <div className="result-stack">
      <div className="result-intro">
        <Gift className="size-5" aria-hidden="true" />
        <div>
          <h3>Gift circles</h3>
          <p>Each arrow is one gift. Every circle closes back to its first giver.</p>
        </div>
      </div>
      <div className="gift-circle-grid">
        {run.result.cycles.map((cycle, cycleIndex) => (
          <section key={cycle.map((person) => person.id).join(":")} className="gift-circle" aria-labelledby={`gift-circle-${cycleIndex}`}>
            <div className="result-card-header">
              <h4 id={`gift-circle-${cycleIndex}`}>Circle {cycleIndex + 1}</h4>
              <span>
                {cycle.length} {cycle.length === 1 ? "gift" : "gifts"}
              </span>
            </div>
            <ol className="gift-assignment-list" aria-label={`Gift assignments for circle ${cycleIndex + 1}`}>
              {cycle.map((person, personIndex) => {
                const recipient = cycle[(personIndex + 1) % cycle.length];
                const closesCircle = personIndex === cycle.length - 1;
                return (
                  <li key={person.id} className="gift-assignment">
                    <span className="person-token" aria-hidden="true">
                      {person.displayName}
                    </span>
                    <span className="gift-assignment__arrow" aria-hidden="true">
                      {closesCircle ? <RotateCcw className="size-4" /> : <ArrowRight className="size-4" />}
                    </span>
                    <span className="person-token person-token--recipient" aria-hidden="true">
                      {recipient.displayName}
                    </span>
                    <span className="sr-only">
                      {person.displayName} gives to {recipient.displayName}
                      {closesCircle ? ", closing the circle" : ""}
                    </span>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>
      {!run.config.allowMutual && <p className="result-hint">Mutual pairs are off: nobody receives from the person they give to.</p>}
    </div>
  );
}
