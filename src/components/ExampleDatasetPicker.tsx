import { exampleDatasetOptions } from "../data/exampleDatasets.ts";
import type { ExampleDatasetId } from "../data/exampleDatasets.ts";

interface Props {
  value: ExampleDatasetId | "custom";
  onChange: (id: ExampleDatasetId) => void;
  disabled?: boolean;
}

export function ExampleDatasetPicker({ value, onChange, disabled = false }: Props) {
  return (
    <div className="example-picker" role="group" aria-label="Example datasets">
      {exampleDatasetOptions.map((option) => (
        <button
          key={option.id}
          type="button"
          className="btn btn-sm btn-outline"
          data-selected={value === option.id}
          title={option.description}
          onClick={() => onChange(option.id)}
          disabled={disabled}
        >
          {option.label}
        </button>
      ))}
      {value === "got" && (
        <p className="dataset-note">Fan-curated relationships for demonstration, not canonical assignment advice. Every preset rule remains editable.</p>
      )}
    </div>
  );
}
