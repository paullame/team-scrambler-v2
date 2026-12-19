import type { CriteriaField, PairConstraint, Participant } from "../../types.ts";
import { ConstraintSolverError } from "../../core/constraints.ts";
import { distributedGroupSizes, partitionParticipants, validateGroupingConstraints } from "../../core/partition.ts";
import { computeMetrics, computeQuality } from "../team-balancing/solver.ts";
import type { GroupWithMetrics } from "../types.ts";
import type { SeatingPlanConfig, SeatingPlanResult } from "./types.ts";

export function solveSeatingPlan(
  participants: Participant[],
  criteria: CriteriaField[],
  constraints: PairConstraint[],
  config: SeatingPlanConfig,
  seed: number,
): SeatingPlanResult {
  if (participants.length === 0) return { tables: [], quality: { criteria: [], overall: 1 } };
  const configuredValue = config.mode === "tableCount" ? config.tableCount : config.tableSize;
  const safeValue = Number.isFinite(configuredValue) ? Math.max(1, Math.floor(configuredValue)) : 1;
  const tableCount = config.mode === "tableCount" ? Math.min(safeValue, participants.length) : Math.ceil(participants.length / safeValue);
  const sizes = distributedGroupSizes(participants.length, tableCount, seed);
  const groups = partitionParticipants(participants, constraints, sizes, seed, {
    criteria,
    balanceCriteria: config.balanceCriteria,
  });
  const constraintErrors = validateGroupingConstraints(constraints, groups);
  if (constraintErrors.length > 0) throw new ConstraintSolverError(constraintErrors[0]);
  const tables: GroupWithMetrics[] = groups.map((members, index) => ({
    id: `table-${(seed >>> 0).toString(36)}-${index + 1}`,
    name: `Table ${index + 1}`,
    members,
    metrics: computeMetrics(members, criteria, config.balanceCriteria),
  }));
  return { tables, quality: computeQuality(tables, config.balanceCriteria, criteria) };
}
