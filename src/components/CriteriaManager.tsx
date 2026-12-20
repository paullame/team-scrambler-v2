import { useState } from "react";
import { Plus, X } from "lucide-react";
import type { CriteriaField } from "../types.ts";

interface Props {
  criteria: CriteriaField[];
  onAdd: (label: string) => void;
  onRemove: (key: string) => void;
  disabled?: boolean;
}

export function CriteriaManager({ criteria, onAdd, onRemove, disabled = false }: Props) {
  const [adding, setAdding] = useState(false);
  const [label, setLabel] = useState("");

  function submit() {
    const trimmed = label.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setLabel("");
    setAdding(false);
  }

  function cancel() {
    setAdding(false);
    setLabel("");
  }

  return (
    <div className="criteria-manager">
      <span className="criteria-manager__label" id="columns-label">
        Columns
      </span>
      <ul className="criteria-manager__list" aria-labelledby="columns-label">
        <li className="criteria-chip" data-fixed="true">
          Name
        </li>
        {criteria.map((criterion) => (
          <li key={criterion.key} className="criteria-chip">
            {criterion.label}
            <button
              type="button"
              className="criteria-chip__remove"
              aria-label={`Remove column ${criterion.label}`}
              disabled={disabled}
              onClick={() => {
                if (globalThis.confirm(`Remove the column "${criterion.label}" and its values for everyone?`)) onRemove(criterion.key);
              }}
            >
              <X className="size-3" aria-hidden="true" />
            </button>
          </li>
        ))}
        <li>
          <button type="button" className="btn btn-xs btn-outline" onClick={() => setAdding((current) => !current)} aria-expanded={adding} disabled={disabled}>
            <Plus className="size-3.5" aria-hidden="true" /> Add column
          </button>
        </li>
      </ul>

      {adding && (
        <form
          className="criteria-manager__form"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <label className="sr-only" htmlFor="new-column-label">
            New column name
          </label>
          <input
            id="new-column-label"
            type="text"
            className="input input-sm input-bordered"
            placeholder="e.g. Gender, Team, Group…"
            autoComplete="off"
            autoFocus
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") cancel();
            }}
            disabled={disabled}
          />
          <button type="submit" className="btn btn-sm btn-primary" disabled={disabled || !label.trim()}>
            Add
          </button>
          <button type="button" className="btn btn-sm btn-ghost" onClick={cancel} disabled={disabled}>
            Cancel
          </button>
        </form>
      )}
    </div>
  );
}
