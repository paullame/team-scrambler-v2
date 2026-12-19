import { Armchair, Check, Coffee, Gift, Link2, Network, Users } from "lucide-react";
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
  return (
    <fieldset className="scenario-picker" disabled={disabled} aria-describedby="recipe-picker-description">
      <legend className="section-heading">Choose a recipe</legend>
      <p className="section-description" id="recipe-picker-description">
        Each recipe keeps its own settings and relationship rules.
      </p>
      <div className="recipe-grid">
        {scenarioList.map((scenario) => {
          const { description, icon: Icon } = recipeDetails[scenario.id];
          const selected = value === scenario.id;
          return (
            <label key={scenario.id} className="recipe-card" data-selected={selected}>
              <input
                className="recipe-card__input"
                type="radio"
                name="scenario-recipe"
                value={scenario.id}
                checked={selected}
                onChange={() => onChange(scenario.id)}
              />
              <span className="recipe-card__icon" aria-hidden="true">
                <Icon className="size-5" strokeWidth={1.8} />
              </span>
              <span className="recipe-card__copy">
                <span className="recipe-card__title">{scenario.label}</span>
                <span className="recipe-card__description">{description}</span>
              </span>
              <span className="recipe-card__check" aria-hidden="true">
                {selected && <Check className="size-4" strokeWidth={2.5} />}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
