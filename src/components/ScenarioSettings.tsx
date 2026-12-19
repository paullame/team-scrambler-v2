import type { CriteriaField } from "../types.ts";
import type { ScenarioConfig, ScenarioConfigs, ScenarioId } from "../scenarios/index.ts";
import { maximumSpeedNetworkingRounds } from "../scenarios/speed-networking/index.ts";
import { ScramblerSettings } from "./ScramblerSettings.tsx";

interface Props {
  scenarioId: ScenarioId;
  configs: ScenarioConfigs;
  criteria: CriteriaField[];
  peopleCount: number;
  onChange: (id: ScenarioId, config: ScenarioConfig) => void;
}

function positiveInteger(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(1, Math.floor(parsed)) : 1;
}

export function ScenarioSettings({ scenarioId, configs, criteria, peopleCount, onChange }: Props) {
  switch (scenarioId) {
    case "team-balancing":
      return <ScramblerSettings config={configs[scenarioId]} criteria={criteria} peopleCount={peopleCount} onChange={(next) => onChange(scenarioId, next)} />;
    case "secret-santa": {
      const config = configs[scenarioId];
      return (
        <section className="card bg-base-100 border border-base-300">
          <div className="card-body gap-3 py-5">
            <h3 className="card-title text-base">Secret Santa settings</h3>
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                className="checkbox checkbox-sm checkbox-primary mt-0.5"
                checked={config.allowMutual}
                onChange={(event) => onChange(scenarioId, { ...config, allowMutual: event.target.checked })}
              />
              <span className="text-sm">
                Allow mutual pairs
                <span className="block text-xs opacity-60">When off, somebody’s recipient cannot also be their giver.</span>
              </span>
            </label>
            <p className="text-xs opacity-60">Multiple independent gift circles are allowed.</p>
          </div>
        </section>
      );
    }
    case "coffee-roulette":
      return <InfoSettings title="Coffee Roulette settings" text="Everyone is placed in a pair. With an odd number of people, one trio is created." />;
    case "introduction-chain":
      return (
        <InfoSettings
          title="Introduction Chain settings"
          text="Everyone appears once in a single ordered circle. Each person introduces the next, and the last introduces the first."
        />
      );
    case "seating-plan": {
      const config = configs[scenarioId];
      const preview =
        peopleCount === 0
          ? ""
          : config.mode === "tableCount"
            ? `≈ ${Math.ceil(peopleCount / config.tableCount)} people / table`
            : `≈ ${Math.ceil(peopleCount / config.tableSize)} tables`;
      return (
        <section className="card bg-base-100 border border-base-300">
          <div className="card-body gap-5 py-5">
            <h3 className="card-title text-base">Seating settings</h3>
            <fieldset>
              <legend className="text-sm font-medium opacity-70 mb-3">Distribute By</legend>
              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="seating-mode"
                    className="radio radio-sm radio-primary"
                    checked={config.mode === "tableCount"}
                    onChange={() => onChange(scenarioId, { ...config, mode: "tableCount" })}
                  />
                  <span className="text-sm">Number of tables</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="seating-mode"
                    className="radio radio-sm radio-primary"
                    checked={config.mode === "tableSize"}
                    onChange={() => onChange(scenarioId, { ...config, mode: "tableSize" })}
                  />
                  <span className="text-sm">Table size</span>
                </label>
              </div>
            </fieldset>
            <div className="flex items-center gap-3">
              <label className="text-sm min-w-24" htmlFor="seating-value">
                {config.mode === "tableCount" ? "Tables" : "People / table"}
              </label>
              <input
                id="seating-value"
                type="number"
                className="input input-sm input-bordered w-24"
                min={1}
                max={peopleCount || 100}
                value={config.mode === "tableCount" ? config.tableCount : config.tableSize}
                onChange={(event) =>
                  onChange(
                    scenarioId,
                    config.mode === "tableCount"
                      ? { ...config, tableCount: positiveInteger(event.target.value) }
                      : { ...config, tableSize: positiveInteger(event.target.value) },
                  )
                }
              />
              {preview && <span className="text-sm opacity-50">{preview}</span>}
            </div>
            {criteria.length > 0 && (
              <fieldset>
                <legend className="text-sm font-medium opacity-70 mb-2">Balance By</legend>
                <div className="flex flex-wrap gap-x-6 gap-y-2">
                  {criteria.map((criterion) => (
                    <label key={criterion.key} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        className="checkbox checkbox-sm checkbox-primary"
                        checked={config.balanceCriteria.includes(criterion.key)}
                        onChange={() => {
                          const selected = config.balanceCriteria.includes(criterion.key)
                            ? config.balanceCriteria.filter((key) => key !== criterion.key)
                            : [...config.balanceCriteria, criterion.key];
                          onChange(scenarioId, { ...config, balanceCriteria: selected });
                        }}
                      />
                      <span className="text-sm">{criterion.label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
          </div>
        </section>
      );
    }
    case "speed-networking": {
      const config = configs[scenarioId];
      const maximum = maximumSpeedNetworkingRounds(peopleCount);
      return (
        <section className="card bg-base-100 border border-base-300">
          <div className="card-body gap-3 py-5">
            <h3 className="card-title text-base">Speed Networking settings</h3>
            <div className="flex items-center gap-3">
              <label className="text-sm" htmlFor="speed-rounds">
                Rounds
              </label>
              <input
                id="speed-rounds"
                type="number"
                className="input input-sm input-bordered w-24"
                min={1}
                max={maximum || 1}
                value={config.rounds}
                onChange={(event) => onChange(scenarioId, { ...config, rounds: positiveInteger(event.target.value) })}
              />
              <span className="text-sm opacity-50">Max {maximum} without repeats</span>
            </div>
            <p className="text-xs opacity-60">Everyone meets once per round. Odd groups rotate one bye, and no pair repeats.</p>
          </div>
        </section>
      );
    }
  }
}

function InfoSettings({ title, text }: { title: string; text: string }) {
  return (
    <section className="card bg-base-100 border border-base-300">
      <div className="card-body gap-2 py-5">
        <h3 className="card-title text-base">{title}</h3>
        <p className="text-sm opacity-70">{text}</p>
      </div>
    </section>
  );
}
