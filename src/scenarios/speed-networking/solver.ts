import type { PairConstraint, Participant } from "../../types.ts";
import { ConstraintSolverError, validatePairConstraints } from "../../core/constraints.ts";
import { seededRandom, shuffleInPlace, shuffled } from "../../core/random.ts";
import type { SpeedNetworkingConfig, SpeedNetworkingResult, SpeedNetworkingRound } from "./types.ts";

const pairKey = (firstId: string, secondId: string) => [firstId, secondId].sort().join("\u0000");

type IndexedPair = [number, number];

interface TemplateRound {
  pairs: Array<[Participant, Participant]>;
  bye: Participant | null;
}

export function maximumSpeedNetworkingRounds(participantCount: number): number {
  if (participantCount < 2) return 0;
  return participantCount % 2 === 0 ? participantCount - 1 : participantCount;
}

export function validateSpeedNetworkingRules(participants: Participant[], constraints: PairConstraint[], config: SpeedNetworkingConfig): string[] {
  const errors: string[] = [];
  if (participants.length < 2) errors.push("Speed Networking needs at least 2 participants.");
  const maximum = maximumSpeedNetworkingRounds(participants.length);
  if (!Number.isInteger(config.rounds) || config.rounds < 1) errors.push("Rounds must be a positive whole number.");
  else if (config.rounds > maximum) errors.push(`At most ${maximum} rounds are possible without repeating a pair.`);

  const required = new Map<string, PairConstraint>();
  for (const constraint of constraints) {
    if (constraint.kind === "together") required.set(pairKey(constraint.firstId, constraint.secondId), constraint);
  }
  if (required.size > config.rounds * Math.floor(participants.length / 2)) {
    errors.push("There are more required meetings than the available pair slots.");
  }
  const requiredDegree = new Map<string, number>();
  for (const constraint of required.values()) {
    for (const id of [constraint.firstId, constraint.secondId]) {
      const degree = (requiredDegree.get(id) ?? 0) + 1;
      requiredDegree.set(id, degree);
      if (degree > config.rounds) errors.push("One person has more required meetings than the available rounds.");
    }
  }
  return [...new Set(errors)];
}

export function solveSpeedNetworking(
  participants: Participant[],
  constraints: PairConstraint[],
  config: SpeedNetworkingConfig,
  seed: number,
): SpeedNetworkingResult {
  const requiredByKey = new Map<string, IndexedPair>();
  const forbidden = new Set<string>();
  const indexById = new Map(participants.map((participant, index) => [participant.id, index]));
  for (const constraint of constraints) {
    const first = indexById.get(constraint.firstId);
    const second = indexById.get(constraint.secondId);
    if (first === undefined || second === undefined) throw new ConstraintSolverError("A pair rule references an unknown participant.");
    const key = pairKey(constraint.firstId, constraint.secondId);
    if (constraint.kind === "together") requiredByKey.set(key, [first, second]);
    else forbidden.add(key);
  }
  for (const key of requiredByKey.keys()) {
    if (forbidden.has(key)) throw new ConstraintSolverError("A required meeting is also forbidden by an ‘apart’ rule.");
  }
  const validationErrors = [
    ...validatePairConstraints(participants, constraints, "meeting"),
    ...validateSpeedNetworkingRules(participants, constraints, config),
  ];
  if (validationErrors.length > 0) throw new ConstraintSolverError(validationErrors[0]);

  if (constraints.length === 0) {
    const rounds = circleRounds(participants, config.rounds, seed);
    const result = { rounds: numberRounds(rounds, seed) };
    validateSchedule(participants, constraints, config, result);
    return result;
  }

  const random = seededRandom(seed);
  const requiredEdges = [...requiredByKey.values()];
  const requiredKeys = new Set(requiredByKey.keys());
  const canPair = (first: number, second: number, roundUsed: Set<string>): boolean => {
    const key = pairKey(participants[first].id, participants[second].id);
    return !forbidden.has(key) && !roundUsed.has(key) && !requiredKeys.has(key);
  };
  const requiredDegree = new Map<number, number>();
  for (const [first, second] of requiredEdges) {
    requiredDegree.set(first, (requiredDegree.get(first) ?? 0) + 1);
    requiredDegree.set(second, (requiredDegree.get(second) ?? 0) + 1);
  }
  const orderedRequired = requiredEdges
    .map((edge) => ({ edge, rank: random() }))
    .sort((a, b) => {
      const degreeDifference =
        requiredDegree.get(b.edge[0])! + requiredDegree.get(b.edge[1])! - (requiredDegree.get(a.edge[0])! + requiredDegree.get(a.edge[1])!);
      return degreeDifference || a.rank - b.rank;
    })
    .map(({ edge }) => edge);
  const requiredByRound: IndexedPair[][] = Array.from({ length: config.rounds }, () => []);
  const allIndices = participants.map((_, index) => index);
  const pairCapacity = Math.floor(participants.length / 2);
  let nodes = 0;
  const maxNodes = participants.length > 200 ? 100_000 : 300_000;
  const tick = () => {
    nodes += 1;
    if (nodes > maxNodes) {
      throw new ConstraintSolverError("No valid Speed Networking schedule was found within the search limit. Relax some pair rules or reduce the rounds.");
    }
  };

  const canAcceptRequired = (roundIndex: number, edge: IndexedPair): boolean => {
    const fixed = requiredByRound[roundIndex];
    if (fixed.length >= pairCapacity) return false;
    const usedVertices = new Set(fixed.flatMap(([first, second]) => [first, second]));
    return !usedVertices.has(edge[0]) && !usedVertices.has(edge[1]);
  };

  const requiredForwardCheck = (nextIndex: number): boolean => {
    const remaining = orderedRequired.slice(nextIndex);
    let availableSlots = 0;
    for (let round = 0; round < config.rounds; round++) availableSlots += pairCapacity - requiredByRound[round].length;
    if (remaining.length > availableSlots) return false;
    for (const edge of remaining) {
      if (!Array.from({ length: config.rounds }, (_, round) => round).some((round) => canAcceptRequired(round, edge))) return false;
    }
    return true;
  };

  const searchRound = (roundIndex: number, usedPairs: Set<string>, byeUsed: Set<number>, schedule: TemplateRound[]): TemplateRound[] | null => {
    tick();
    if (roundIndex === config.rounds) return schedule;
    const fixed = requiredByRound[roundIndex];
    const fixedVertices = new Set(fixed.flatMap(([first, second]) => [first, second]));
    const roundUsed = new Set(usedPairs);
    for (const [first, second] of fixed) {
      const key = pairKey(participants[first].id, participants[second].id);
      if (roundUsed.has(key)) return null;
      roundUsed.add(key);
    }
    const fixedPairs = fixed.map(([first, second]) => [participants[first], participants[second]] as [Participant, Participant]);
    const remaining = allIndices.filter((index) => !fixedVertices.has(index));

    const pairRemaining = (
      remainingIndices: number[],
      currentEdges: IndexedPair[],
      byeIndex: number | null,
      nextByeUsed: Set<number>,
    ): TemplateRound[] | null => {
      tick();
      if (remainingIndices.length === 0) {
        const nextUsed = new Set(roundUsed);
        for (const [first, second] of currentEdges) nextUsed.add(pairKey(participants[first].id, participants[second].id));
        const round: TemplateRound = {
          pairs: [...fixedPairs, ...currentEdges.map(([first, second]) => [participants[first], participants[second]] as [Participant, Participant])],
          bye: byeIndex === null ? null : participants[byeIndex],
        };
        return searchRound(roundIndex + 1, nextUsed, nextByeUsed, [...schedule, round]);
      }

      let selected = -1;
      let selectedCandidates: number[] = [];
      for (const first of remainingIndices) {
        const candidates = remainingIndices.filter((second) => first !== second && canPair(first, second, roundUsed));
        if (candidates.length === 0) return null;
        if (selected === -1 || candidates.length < selectedCandidates.length) {
          selected = first;
          selectedCandidates = candidates;
        }
      }

      for (const second of shuffleInPlace(selectedCandidates, random)) {
        const nextRemaining = remainingIndices.filter((index) => index !== selected && index !== second);
        let forwardCheckPassed = true;
        for (const first of nextRemaining) {
          if (!nextRemaining.some((secondCandidate) => first !== secondCandidate && canPair(first, secondCandidate, roundUsed))) {
            forwardCheckPassed = false;
            break;
          }
        }
        if (!forwardCheckPassed) continue;
        const result = pairRemaining(nextRemaining, [...currentEdges, [selected, second]], byeIndex, nextByeUsed);
        if (result) return result;
      }
      return null;
    };

    if (participants.length % 2 === 0) return pairRemaining(remaining, [], null, byeUsed);
    const byeCandidates = shuffleInPlace(
      remaining.filter((index) => !byeUsed.has(index)),
      random,
    );
    for (const bye of byeCandidates) {
      const nextByeUsed = new Set(byeUsed);
      nextByeUsed.add(bye);
      const result = pairRemaining(
        remaining.filter((index) => index !== bye),
        [],
        bye,
        nextByeUsed,
      );
      if (result) return result;
    }
    return null;
  };

  const assignRequired = (index: number): TemplateRound[] | null => {
    tick();
    if (index === orderedRequired.length) return searchRound(0, new Set(), new Set(), []);
    const edge = orderedRequired[index];
    const rounds = shuffleInPlace(
      Array.from({ length: config.rounds }, (_, round) => round),
      random,
    );
    for (const round of rounds) {
      if (!canAcceptRequired(round, edge)) continue;
      requiredByRound[round].push(edge);
      if (requiredForwardCheck(index + 1)) {
        const result = assignRequired(index + 1);
        if (result) return result;
      }
      requiredByRound[round].pop();
    }
    return null;
  };

  const schedule = orderedRequired.length > 0 ? assignRequired(0) : searchRound(0, new Set(), new Set(), []);
  if (!schedule) throw new ConstraintSolverError("No valid Speed Networking schedule satisfies the pair rules and round settings.");
  const result = { rounds: numberRounds(schedule, seed) };
  validateSchedule(participants, constraints, config, result);
  return result;
}

function circleRounds(participants: Participant[], rounds: number, seed: number): TemplateRound[] {
  const rotation: Array<Participant | null> = shuffled(participants, seed);
  if (rotation.length % 2 === 1) rotation.push(null);
  const count = rotation.length;
  const result: TemplateRound[] = [];
  for (let round = 0; round < rounds; round++) {
    const pairs: Array<[Participant, Participant]> = [];
    let bye: Participant | null = null;
    for (let index = 0; index < count / 2; index++) {
      const first = rotation[index];
      const second = rotation[count - 1 - index];
      if (first === null) bye = second;
      else if (second === null) bye = first;
      else pairs.push([first, second]);
    }
    result.push({ pairs, bye });
    const fixed = rotation[0];
    const rotating = rotation.slice(1);
    rotating.unshift(rotating.pop()!);
    rotation.splice(0, rotation.length, fixed, ...rotating);
  }
  return result;
}

function numberRounds(rounds: TemplateRound[], seed: number): SpeedNetworkingRound[] {
  return rounds.map((round, index) => ({
    id: `speed-${(seed >>> 0).toString(36)}-${index + 1}`,
    round: index + 1,
    pairs: round.pairs,
    bye: round.bye,
  }));
}

function validateSchedule(participants: Participant[], constraints: PairConstraint[], config: SpeedNetworkingConfig, result: SpeedNetworkingResult): void {
  if (result.rounds.length !== config.rounds) throw new ConstraintSolverError("Speed Networking produced the wrong number of rounds.");
  const seenPairs = new Set<string>();
  const meetingCounts = new Map<string, number>();
  const byeCounts = new Map<string, number>(participants.map((participant) => [participant.id, 0]));
  for (const round of result.rounds) {
    const participantsInRound = new Set<string>();
    for (const [first, second] of round.pairs) {
      const key = pairKey(first.id, second.id);
      if (seenPairs.has(key)) throw new ConstraintSolverError("Speed Networking repeated a pair.");
      seenPairs.add(key);
      meetingCounts.set(key, (meetingCounts.get(key) ?? 0) + 1);
      if (participantsInRound.has(first.id) || participantsInRound.has(second.id)) {
        throw new ConstraintSolverError("Speed Networking scheduled someone twice in one round.");
      }
      participantsInRound.add(first.id);
      participantsInRound.add(second.id);
    }
    if (round.bye) {
      if (participantsInRound.has(round.bye.id)) throw new ConstraintSolverError("Speed Networking scheduled a bye participant in a pair.");
      participantsInRound.add(round.bye.id);
      byeCounts.set(round.bye.id, (byeCounts.get(round.bye.id) ?? 0) + 1);
    }
    if (participantsInRound.size !== participants.length) throw new ConstraintSolverError("Speed Networking did not include everyone in a round.");
  }
  for (const constraint of constraints) {
    const count = meetingCounts.get(pairKey(constraint.firstId, constraint.secondId)) ?? 0;
    if (constraint.kind === "apart" && count > 0) throw new ConstraintSolverError("Speed Networking violated an ‘apart’ rule.");
    if (constraint.kind === "together" && count === 0) throw new ConstraintSolverError("Speed Networking violated a ‘together’ rule.");
  }
  const counts = [...byeCounts.values()];
  if (counts.length > 0 && Math.max(...counts) - Math.min(...counts) > 1) {
    throw new ConstraintSolverError("Speed Networking produced unbalanced byes.");
  }
}
