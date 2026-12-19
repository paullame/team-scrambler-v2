import { TriangleAlert } from "lucide-react";
import type { ScrambleQuality } from "../scenarios/team-balancing/types.ts";

interface Props {
  quality: ScrambleQuality;
}

function scoreColorClass(score: number): string {
  if (score >= 0.8) return "text-success";
  if (score >= 0.55) return "text-warning";
  return "text-error";
}

function progressColorClass(score: number): string {
  if (score >= 0.8) return "progress-success";
  if (score >= 0.55) return "progress-warning";
  return "progress-error";
}

export function QualityBanner({ quality }: Props) {
  if (quality.criteria.length === 0) return null;

  const hasLimitedRatio = quality.criteria.some((c) => c.limited && c.mode === "ratio");
  const hasLimitedDiversity = quality.criteria.some((c) => c.limited && c.mode === "diversity");

  return (
    <section className="quality-banner" aria-label="Balance quality report">
      <div className="quality-banner__body">
        <div className="quality-banner__header">
          <h3>Balance quality</h3>
          <span className={`quality-banner__score ${scoreColorClass(quality.overall)}`}>{Math.round(quality.overall * 100)}%</span>
        </div>

        <div className="quality-criteria">
          {quality.criteria.map((criterion) => (
            <div key={criterion.key} className="quality-criterion">
              <span className="quality-criterion__label" title={criterion.label}>
                {criterion.label}
              </span>
              <progress
                className={`progress h-2 flex-1 ${progressColorClass(criterion.score)}`}
                value={criterion.score}
                max={1}
                aria-label={`${criterion.label} balance: ${Math.round(criterion.score * 100)}%`}
              />
              <span className={`quality-criterion__score ${scoreColorClass(criterion.score)}`}>{Math.round(criterion.score * 100)}%</span>
              {criterion.limited && (
                <span
                  className="quality-criterion__limited"
                  role="img"
                  title={
                    criterion.mode === "diversity"
                      ? "Teams are smaller than the number of distinct values — not all values can appear in every team"
                      : "Fewer people than teams share this value — perfect balance is not achievable"
                  }
                  aria-label="Balance limited by data constraints"
                >
                  <TriangleAlert className="size-4" aria-hidden="true" />
                </span>
              )}
            </div>
          ))}
        </div>

        {hasLimitedRatio && (
          <p className="quality-banner__note">
            Some values have fewer representatives than teams — perfect ratio balance is not achievable. Consider fewer teams or removing that criterion.
          </p>
        )}
        {hasLimitedDiversity && (
          <p className="quality-banner__note">
            Some criteria have more distinct values than people per team — not all values can appear in every team. This is measured as diversity (distinct
            values per team) rather than ratio balance.
          </p>
        )}
      </div>
    </section>
  );
}
