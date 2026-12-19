import type { PairConstraint, Participant } from "../../types.ts";
import { ConstraintSolverError } from "../../core/constraints.ts";
import { partitionParticipants } from "../../core/partition.ts";
import { seededRandom, shuffleInPlace, shuffled } from "../../core/random.ts";
import type { ParticipantGroup } from "../types.ts";
import type { CoffeeRouletteResult } from "./types.ts";

export function solveCoffeeRoulette(participants: Participant[], constraints: PairConstraint[], seed: number): CoffeeRouletteResult {
  if (participants.length < 2) throw new ConstraintSolverError("Coffee Roulette needs at least 2 participants.");
  const groupCount = Math.floor(participants.length / 2);
  const sizes = Array.from({ length: groupCount }, () => 2);
  if (participants.length % 2 === 1) sizes[groupCount - 1] = 3;
  shuffleInPlace(sizes, seededRandom(seed ^ 0x85ebca6b));
  const groups = constraints.length === 0 ? shuffledGroups(participants, sizes, seed) : partitionParticipants(participants, constraints, sizes, seed);
  let pairNumber = 0;
  let trioNumber = 0;
  const result: ParticipantGroup[] = groups.map((members, index) => {
    const name = members.length === 3 ? `Trio ${++trioNumber}` : `Pair ${++pairNumber}`;
    return { id: `coffee-${(seed >>> 0).toString(36)}-${index + 1}`, name, members };
  });
  validateGroups(participants, constraints, result);
  return { groups: result };
}

function shuffledGroups(participants: Participant[], sizes: number[], seed: number): Participant[][] {
  const shuffledPeople = shuffled(participants, seed);
  const groups: Participant[][] = [];
  let offset = 0;
  for (const size of sizes) {
    groups.push(shuffledPeople.slice(offset, offset + size));
    offset += size;
  }
  return groups;
}

function validateGroups(participants: Participant[], constraints: PairConstraint[], groups: ParticipantGroup[]): void {
  const groupById = new Map<string, number>();
  groups.forEach((group, index) => group.members.forEach((member) => groupById.set(member.id, index)));
  if (groupById.size !== participants.length) throw new ConstraintSolverError("Coffee Roulette did not include everyone exactly once.");
  for (const constraint of constraints) {
    const sameGroup = groupById.get(constraint.firstId) === groupById.get(constraint.secondId);
    if (constraint.kind === "together" && !sameGroup) throw new ConstraintSolverError("Coffee Roulette violated a ‘together’ rule.");
    if (constraint.kind === "apart" && sameGroup) throw new ConstraintSolverError("Coffee Roulette violated an ‘apart’ rule.");
  }
}
