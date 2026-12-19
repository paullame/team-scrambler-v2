import { Coffee, Users } from "lucide-react";
import type { CoffeeRouletteRun } from "../../scenarios/coffee-roulette/types.ts";

export function CoffeeRouletteResults({ run }: { run: CoffeeRouletteRun }) {
  return (
    <div className="result-stack">
      <div className="result-intro">
        <Coffee className="size-5" aria-hidden="true" />
        <div>
          <h3>Coffee tickets</h3>
          <p>Hand each person their ticket and let the conversations start.</p>
        </div>
      </div>
      <div className="coffee-ticket-grid">
        {run.result.groups.map((group) => (
          <section key={group.id} className="coffee-ticket" aria-labelledby={`${group.id}-title`}>
            <div className="coffee-ticket__top">
              <span className="coffee-ticket__icon" aria-hidden="true">
                {group.members.length > 2 ? <Users className="size-5" /> : <Coffee className="size-5" />}
              </span>
              <div>
                <h4 id={`${group.id}-title`}>{group.name}</h4>
                <p>{group.members.length === 2 ? "Pair" : group.members.length === 3 ? "Trio" : `${group.members.length} people`}</p>
              </div>
            </div>
            <div className="coffee-ticket__perforation" aria-hidden="true" />
            <ul className="coffee-ticket__members" aria-label={`${group.name} members`}>
              {group.members.map((person) => (
                <li key={person.id}>
                  <span className="person-avatar" aria-hidden="true">
                    {initials(person.displayName)}
                  </span>
                  <span>{person.displayName}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}
