import type { CSSProperties } from "react";
import { Armchair } from "lucide-react";
import type { GroupWithMetrics } from "../../scenarios/types.ts";
import type { SeatingPlanRun } from "../../scenarios/seating-plan/types.ts";
import { QualityBanner } from "../QualityBanner.tsx";

export function SeatingPlanResults({ run }: { run: SeatingPlanRun }) {
  return (
    <div className="result-stack">
      <QualityBanner quality={run.result.quality} />
      <div className="result-intro">
        <Armchair className="size-5" aria-hidden="true" />
        <div>
          <h3>Top-down seating map</h3>
          <p>Each chair is placed around its table in serving order.</p>
        </div>
      </div>
      <div className="seating-grid">
        {run.result.tables.map((table) => (
          <SeatingTable key={table.id} table={table} />
        ))}
      </div>
    </div>
  );
}

function SeatingTable({ table }: { table: GroupWithMetrics }) {
  return (
    <section className="seating-table-card" aria-labelledby={`${table.id}-title`}>
      <div className="result-card-header">
        <h4 id={`${table.id}-title`}>{table.name}</h4>
        <span>
          {table.members.length} {table.members.length === 1 ? "seat" : "seats"}
        </span>
      </div>
      <div className="seating-map" role="group" aria-label={`${table.name} top-down seating map`}>
        <div className="seating-map__surface" aria-hidden="true">
          <Armchair className="size-5" />
          <span>{table.name}</span>
        </div>
        <ol className="seating-map__seats">
          {table.members.map((person, index) => {
            const angle = (index / table.members.length) * Math.PI * 2 - Math.PI / 2;
            const style = {
              "--seat-x": `${50 + Math.cos(angle) * 37}%`,
              "--seat-y": `${50 + Math.sin(angle) * 40}%`,
            } as CSSProperties;
            return (
              <li key={person.id} className="seat" style={style}>
                <span className="seat__chair" aria-hidden="true" />
                <span className="seat__name">{person.displayName}</span>
              </li>
            );
          })}
        </ol>
      </div>
      {table.metrics.length > 0 && <GroupMetrics table={table} />}
    </section>
  );
}

function GroupMetrics({ table }: { table: GroupWithMetrics }) {
  return (
    <div className="group-metrics" aria-label={`${table.name} balance`}>
      {table.metrics.map((metric) => (
        <div key={metric.key} className="group-metric">
          <span>{metric.label}</span>
          <div>
            {Object.entries(metric.ratios)
              .sort(([, first], [, second]) => second - first)
              .map(([value, ratio]) => (
                <span key={value} className="metric-badge" title={`${metric.counts[value]} / ${table.members.length}`}>
                  {value} {Math.round(ratio * 100)}%
                </span>
              ))}
          </div>
        </div>
      ))}
    </div>
  );
}
