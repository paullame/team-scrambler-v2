import { Check } from "lucide-react";
import { exampleDatasetOptions } from "../data/exampleDatasets.ts";
import type { ExampleDatasetId } from "../data/exampleDatasets.ts";

interface Props {
  value: ExampleDatasetId | "custom";
  fileName: string;
  onChange: (id: ExampleDatasetId) => void;
  disabled?: boolean;
}

export function ExampleDatasetPicker({ value, fileName, onChange, disabled = false }: Props) {
  return (
    <fieldset className="dataset-picker" disabled={disabled}>
      <legend className="prep-heading">Ingredients</legend>
      <div className="dataset-options">
        {exampleDatasetOptions.map((option) => {
          const selected = value === option.id;
          return (
            <label key={option.id} className="dataset-option" data-selected={selected}>
              <input
                className="dataset-option__input"
                type="radio"
                name="example-dataset"
                value={option.id}
                checked={selected}
                onChange={() => onChange(option.id)}
              />
              <span className="dataset-option__copy">
                <span className="dataset-option__label">{option.label}</span>
                <span className="dataset-option__description">{option.description}</span>
              </span>
              <span className="dataset-option__check" aria-hidden="true">
                {selected && <Check className="size-4" strokeWidth={2.5} />}
              </span>
            </label>
          );
        })}
      </div>
      {value === "custom" && <p className="dataset-custom">Custom ingredients: {fileName}</p>}
      {value === "got" && (
        <p className="dataset-note">Fan-curated relationships for demonstration, not canonical assignment advice. Every preset rule remains editable.</p>
      )}
    </fieldset>
  );
}
