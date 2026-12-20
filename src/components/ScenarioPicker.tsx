import { Armchair, Coffee, Gift, Link2, Network, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { scenarioList } from "../scenarios/index.ts";
import type { ScenarioId } from "../scenarios/index.ts";

interface Props {
  value: ScenarioId;
  onChange: (id: ScenarioId) => void;
  disabled?: boolean;
}

const recipeDetails: Record<ScenarioId, { description: string; icon: LucideIcon }> = {
  "team-balancing": { description: "Divide everyone into balanced teams.", icon: Users },
  "secret-santa": { description: "Draw directed circles of gift giving.", icon: Gift },
  "coffee-roulette": { description: "Mix people into coffee pairs or a trio.", icon: Coffee },
  "introduction-chain": { description: "Build one closed loop of introductions.", icon: Link2 },
  "seating-plan": { description: "Arrange balanced tables and place every seat.", icon: Armchair },
  "speed-networking": { description: "Rotate fresh one-to-one meetings by round.", icon: Network },
};

export function ScenarioPicker({ value, onChange, disabled = false }: Props) {
  const selected = scenarioList.find((scenario) => scenario.id === value);
  return (
    <fieldset className="scenario-picker" disabled={disabled}>
      <legend className="sr-only">Choose a recipe</legend>
      <div className="recipe-chips">
        {scenarioList.map((scenario) => {
          const { icon: Icon } = recipeDetails[scenario.id];
          const isSelected = value === scenario.id;
          return (
            <label key={scenario.id} className="recipe-chip" data-selected={isSelected}>
              <input
                className="recipe-chip__input"
                type="radio"
                name="scenario-recipe"
                value={scenario.id}
                checked={isSelected}
                onChange={() => onChange(scenario.id)}
              />
              <Icon className="size-4" strokeWidth={1.8} aria-hidden="true" />
              <span className="recipe-chip__label">{scenario.label}</span>
            </label>
          );
        })}
      </div>
      {selected && <p className="recipe-chip__description">{recipeDetails[selected.id].description}</p>}
    </fieldset>
  );
}
