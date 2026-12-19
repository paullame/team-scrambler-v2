import type { PairConstraint, PairConstraintSemantics, Participant } from "../types.ts";

export class ConstraintSolverError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConstraintSolverError";
  }
}

export function createPairConstraint(
  kind: PairConstraint["kind"],
  firstId: string,
  secondId: string,
  direction: PairConstraint["direction"] = "symmetric",
): PairConstraint {
  return { id: crypto.randomUUID(), kind, firstId, secondId, direction };
}

export function sameParticipantPair(constraint: PairConstraint, firstId: string, secondId: string): boolean {
  return (
    (constraint.firstId === firstId && constraint.secondId === secondId) ||
    (constraint.direction === "symmetric" && constraint.firstId === secondId && constraint.secondId === firstId)
  );
}

export function directedRuleApplies(constraint: PairConstraint, fromId: string, toId: string): boolean {
  if (constraint.firstId === fromId && constraint.secondId === toId) return true;
  return constraint.direction === "symmetric" && constraint.firstId === toId && constraint.secondId === fromId;
}

export function validatePairConstraints(participants: Participant[], constraints: PairConstraint[], semantics: PairConstraintSemantics): string[] {
  const errors: string[] = [];
  const participantIds = new Set(participants.map((participant) => participant.id));
  const seen = new Set<string>();
  const validConstraints: PairConstraint[] = [];
  const directedSemantics = semantics === "gift" || semantics === "introduction";

  for (const constraint of constraints) {
    if (!participantIds.has(constraint.firstId) || !participantIds.has(constraint.secondId)) {
      errors.push("A pair rule references someone who is no longer in the participant list.");
      continue;
    }
    if (constraint.firstId === constraint.secondId) {
      errors.push("A pair rule must involve two different people.");
      continue;
    }
    if (constraint.direction === "directed" && !directedSemantics) {
      errors.push("One-way rules are only available for Secret Santa and Introduction Chain.");
      continue;
    }
    const pairKey =
      constraint.direction === "symmetric" ? [constraint.firstId, constraint.secondId].sort().join(":") : `${constraint.firstId}:${constraint.secondId}`;
    const key = `${constraint.kind}:${constraint.direction}:${pairKey}`;
    if (seen.has(key)) errors.push("Duplicate pair rules are not allowed.");
    seen.add(key);

    for (const previous of validConstraints) {
      if (!sameUnorderedPair(previous, constraint) || previous.kind === constraint.kind) continue;
      if (oppositeRulesContradict(previous, constraint, semantics)) {
        errors.push("The same pair cannot be required together and apart.");
      }
    }
    validConstraints.push(constraint);
  }
  return [...new Set(errors)];
}

function sameUnorderedPair(first: PairConstraint, second: PairConstraint): boolean {
  return (first.firstId === second.firstId && first.secondId === second.secondId) || (first.firstId === second.secondId && first.secondId === second.firstId);
}

function oppositeRulesContradict(first: PairConstraint, second: PairConstraint, semantics: PairConstraintSemantics): boolean {
  const together = first.kind === "together" ? first : second;
  const apart = first.kind === "apart" ? first : second;
  if (semantics === "group" || semantics === "meeting") return true;

  if (semantics === "gift") {
    // Symmetric gift-together rules require both directed edges, so any
    // opposing rule on the pair forbids at least one required edge.
    if (together.direction === "symmetric") return true;
    return directedRuleApplies(apart, together.firstId, together.secondId);
  }

  // Introduction-together is undirected unless explicitly directed. A
  // one-way apart rule leaves the opposite orientation available; a symmetric
  // apart rule closes both orientations and therefore always conflicts.
  if (apart.direction === "symmetric") return true;
  return together.direction === "directed" && directedRuleApplies(apart, together.firstId, together.secondId);
}

export function participantName(participants: Participant[], id: string): string {
  return participants.find((participant) => participant.id === id)?.displayName ?? "Unknown participant";
}

export function describePairConstraint(constraint: PairConstraint, participants: Participant[], semantics: PairConstraintSemantics): string {
  const first = participantName(participants, constraint.firstId);
  const second = participantName(participants, constraint.secondId);
  const directed = constraint.direction === "directed";

  if (semantics === "gift") {
    if (constraint.kind === "apart") return directed ? `${first} must not gift ${second}` : `${first} and ${second} must not gift each other`;
    return directed ? `${first} must gift ${second}` : `${first} and ${second} must gift each other`;
  }
  if (semantics === "introduction") {
    if (constraint.kind === "apart") return directed ? `${first} must not immediately introduce ${second}` : `${first} and ${second} must not be adjacent`;
    return directed ? `${first} must immediately introduce ${second}` : `${first} and ${second} must be adjacent`;
  }
  if (semantics === "meeting") {
    return constraint.kind === "apart" ? `${first} and ${second} must never meet` : `${first} and ${second} must meet at least once`;
  }
  return constraint.kind === "apart" ? `${first} and ${second} must be in different groups` : `${first} and ${second} must be in the same group`;
}

export function assertSearchBudget(exhausted: boolean): void {
  if (exhausted) {
    throw new ConstraintSolverError("No valid arrangement was found within the search limit. Relax some pair rules or reduce the group sizes and try again.");
  }
}
