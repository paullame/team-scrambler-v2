import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { createPairConstraint, describePairConstraint } from "../core/constraints.ts";
import type { PairConstraint, PairConstraintDirection, PairConstraintKind, PairConstraintSemantics, Participant } from "../types.ts";

interface Props {
  people: Participant[];
  constraints: PairConstraint[];
  semantics: PairConstraintSemantics;
  onChange: (constraints: PairConstraint[]) => void;
}

const kindLabels: Record<PairConstraintSemantics, { together: string; apart: string }> = {
  group: { together: "Must be together", apart: "Must be apart" },
  meeting: { together: "Must meet", apart: "Must never meet" },
  gift: { together: "Must gift", apart: "Must not gift" },
  introduction: { together: "Must be adjacent", apart: "Must not be adjacent" },
};

const descriptions: Record<PairConstraintSemantics, string> = {
  group: "Together means the same team, pair, or table. Apart means different groups.",
  meeting: "Rules apply across every round. Together means at least one meeting; apart means never paired.",
  gift: "Symmetric rules apply in both directions. Directed rules apply only from the first person to the second.",
  introduction: "Adjacency includes the last-to-first link. Directed rules specify who introduces whom.",
};

export function PairConstraintEditor({ people, constraints, semantics, onChange }: Props) {
  const [firstId, setFirstId] = useState("");
  const [secondId, setSecondId] = useState("");
  const [kind, setKind] = useState<PairConstraintKind>("apart");
  const [direction, setDirection] = useState<PairConstraintDirection>("symmetric");
  const directed = semantics === "gift" || semantics === "introduction";

  function addConstraint() {
    if (!firstId || !secondId || firstId === secondId) return;
    onChange([...constraints, createPairConstraint(kind, firstId, secondId, directed ? direction : "symmetric")]);
    setFirstId("");
    setSecondId("");
  }

  return (
    <section className="pair-rule-editor" aria-labelledby="pair-rules-heading">
      <div className="pair-rule-editor__body">
        <div className="pair-rules__header">
          <div>
            <h3 id="pair-rules-heading" className="prep-heading">
              Hard relationship rules
            </h3>
            <p className="field-description">{descriptions[semantics]}</p>
          </div>
          {constraints.length > 0 && (
            <button type="button" className="btn btn-ghost btn-sm gap-2" onClick={() => onChange([])} aria-label="Clear all pair rules">
              <Trash2 className="size-4" aria-hidden="true" /> Clear rules
            </button>
          )}
        </div>

        {people.length >= 2 ? (
          <div className="flex flex-col gap-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label className="text-xs opacity-70">
                First person
                <select
                  className="select select-sm select-bordered w-full mt-1"
                  aria-label="First person for pair rule"
                  value={firstId}
                  onChange={(event) => setFirstId(event.target.value)}
                >
                  <option value="">Choose person</option>
                  {people.map((person) => (
                    <option key={person.id} value={person.id}>
                      {person.displayName}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs opacity-70">
                Second person
                <select
                  className="select select-sm select-bordered w-full mt-1"
                  aria-label="Second person for pair rule"
                  value={secondId}
                  onChange={(event) => setSecondId(event.target.value)}
                >
                  <option value="">Choose person</option>
                  {people.map((person) => (
                    <option key={person.id} value={person.id}>
                      {person.displayName}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label className="text-xs opacity-70">
                Rule
                <select
                  className="select select-sm select-bordered w-full mt-1"
                  aria-label="Pair rule kind"
                  value={kind}
                  onChange={(event) => setKind(event.target.value as PairConstraintKind)}
                >
                  <option value="apart">{kindLabels[semantics].apart}</option>
                  <option value="together">{kindLabels[semantics].together}</option>
                </select>
              </label>
              {directed && (
                <label className="text-xs opacity-70">
                  Direction
                  <select
                    className="select select-sm select-bordered w-full mt-1"
                    aria-label="Pair rule direction"
                    value={direction}
                    onChange={(event) => setDirection(event.target.value as PairConstraintDirection)}
                  >
                    <option value="symmetric">Both directions</option>
                    <option value="directed">First to second only</option>
                  </select>
                </label>
              )}
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm gap-2 self-start"
              onClick={addConstraint}
              disabled={!firstId || !secondId || firstId === secondId}
            >
              <Plus className="size-4" aria-hidden="true" /> Add rule
            </button>
            {firstId && firstId === secondId && (
              <p className="text-xs text-error" role="alert">
                Choose two different people.
              </p>
            )}
          </div>
        ) : (
          <p className="text-sm opacity-60">Add at least two people to create pair rules.</p>
        )}

        {constraints.length > 0 && (
          <ul className="flex flex-col gap-2" aria-label="Current pair rules">
            {constraints.map((constraint) => (
              <li key={constraint.id} className="flex items-center gap-2 rounded-border border border-base-300 bg-base-200 px-3 py-2 text-sm">
                <span className="flex-1">{describePairConstraint(constraint, people, semantics)}</span>
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  aria-label={`Remove rule: ${describePairConstraint(constraint, people, semantics)}`}
                  onClick={() => onChange(constraints.filter((candidate) => candidate.id !== constraint.id))}
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
