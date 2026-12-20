import type { CriteriaField, PairConstraint, Participant } from "../types.ts";
import { normalizeCriterionValue } from "./criteria.ts";
import { ConstraintSolverError, describePairConstraint, validatePairConstraints } from "./constraints.ts";
import { seededRandom, shuffleInPlace, shuffled } from "./random.ts";

interface PartitionOptions {
  criteria?: CriteriaField[];
  balanceCriteria?: string[];
  maxSearchNodes?: number;
}

export function distributedGroupSizes(total: number, groupCount: number, seed: number): number[] {
  const base = Math.floor(total / groupCount);
  const remainder = total % groupCount;
  const sizes = Array.from({ length: groupCount }, (_, index) => base + (index < remainder ? 1 : 0));
  return shuffleInPlace(sizes, seededRandom(seed ^ 0x9e3779b9));
}

export function validateGroupingConstraints(constraints: PairConstraint[], groups: Participant[][]): string[] {
  const groupByParticipant = new Map<string, number>();
  groups.forEach((members, groupIndex) => members.forEach((member) => groupByParticipant.set(member.id, groupIndex)));
  const participants = groups.flat();
  const errors: string[] = [];
  for (const constraint of constraints) {
    const firstGroup = groupByParticipant.get(constraint.firstId);
    const secondGroup = groupByParticipant.get(constraint.secondId);
    if (firstGroup === undefined || secondGroup === undefined) continue;
    const description = describePairConstraint(constraint, participants, "group");
    if (constraint.kind === "together" && firstGroup !== secondGroup) {
      errors.push(`${description} — move them back together or remove the rule.`);
    }
    if (constraint.kind === "apart" && firstGroup === secondGroup) {
      errors.push(`${description} — move one to another group or remove the rule.`);
    }
  }
  return [...new Set(errors)];
}

export function partitionParticipants(
  participants: Participant[],
  constraints: PairConstraint[],
  groupSizes: number[],
  seed: number,
  options: PartitionOptions = {},
): Participant[][] {
  const expectedSize = groupSizes.reduce((sum, size) => sum + size, 0);
  if (expectedSize !== participants.length || groupSizes.some((size) => size < 0)) {
    throw new ConstraintSolverError("The group capacities do not match the number of participants.");
  }
  const constraintErrors = validatePairConstraints(participants, constraints, "group");
  if (constraintErrors.length > 0) throw new ConstraintSolverError(constraintErrors[0]);
  if (constraints.length === 0) return greedyPartition(participants, groupSizes, seed, options);
  return constrainedPartition(participants, constraints, groupSizes, seed, options);
}

function greedyPartition(participants: Participant[], groupSizes: number[], seed: number, options: PartitionOptions): Participant[][] {
  const groups: Participant[][] = groupSizes.map(() => []);
  const random = seededRandom(seed);
  const cost = createSoftCost(participants, options.criteria ?? [], options.balanceCriteria ?? []);
  for (const participant of shuffled(participants, seed)) {
    const candidates = groupSizes
      .map((size, index) => ({ index, remaining: size - groups[index].length }))
      .filter((candidate) => candidate.remaining > 0)
      .map((candidate) => ({
        index: candidate.index,
        cost: cost(groups[candidate.index], [participant]),
        tie: random(),
      }))
      .sort((a, b) => a.cost - b.cost || a.tie - b.tie);
    if (candidates.length === 0) throw new ConstraintSolverError("The group capacities do not match the number of participants.");
    groups[candidates[0].index].push(participant);
  }
  return groups;
}

interface Component {
  members: Participant[];
  conflicts: Set<number>;
  rank: number;
}

function constrainedPartition(
  participants: Participant[],
  constraints: PairConstraint[],
  groupSizes: number[],
  seed: number,
  options: PartitionOptions,
): Participant[][] {
  const random = seededRandom(seed);
  const participantIndex = new Map(participants.map((participant, index) => [participant.id, index]));
  const parent = participants.map((_, index) => index);
  const find = (index: number): number => {
    let root = index;
    while (parent[root] !== root) root = parent[root];
    while (parent[index] !== index) {
      const next = parent[index];
      parent[index] = root;
      index = next;
    }
    return root;
  };
  const union = (first: number, second: number) => {
    const firstRoot = find(first);
    const secondRoot = find(second);
    if (firstRoot !== secondRoot) parent[secondRoot] = firstRoot;
  };

  for (const constraint of constraints) {
    if (constraint.direction !== "symmetric") throw new ConstraintSolverError("Group scenarios only support symmetric pair rules.");
    const first = participantIndex.get(constraint.firstId);
    const second = participantIndex.get(constraint.secondId);
    if (first === undefined || second === undefined) throw new ConstraintSolverError("A pair rule references an unknown participant.");
    if (constraint.kind === "together") union(first, second);
  }

  const membersByRoot = new Map<number, Participant[]>();
  participants.forEach((participant, index) => {
    const root = find(index);
    const members = membersByRoot.get(root) ?? [];
    members.push(participant);
    membersByRoot.set(root, members);
  });
  const roots = [...membersByRoot.keys()];
  const componentByRoot = new Map(roots.map((root, index) => [root, index]));
  const components: Component[] = roots.map((root) => ({ members: membersByRoot.get(root)!, conflicts: new Set(), rank: random() }));

  for (const constraint of constraints) {
    if (constraint.kind !== "apart") continue;
    const firstRoot = find(participantIndex.get(constraint.firstId)!);
    const secondRoot = find(participantIndex.get(constraint.secondId)!);
    const first = componentByRoot.get(firstRoot)!;
    const second = componentByRoot.get(secondRoot)!;
    if (first === second) throw new ConstraintSolverError("A same-group rule and a different-groups rule form an impossible combination.");
    components[first].conflicts.add(second);
    components[second].conflicts.add(first);
  }

  const maximumGroupSize = Math.max(...groupSizes);
  if (components.some((component) => component.members.length > maximumGroupSize)) {
    throw new ConstraintSolverError("A same-group rule creates a group larger than the available capacity.");
  }

  const assignment = new Array<number>(components.length).fill(-1);
  const assignedComponents: number[][] = groupSizes.map(() => []);
  const groups: Participant[][] = groupSizes.map(() => []);
  const remaining = [...groupSizes];
  const softCost = createSoftCost(participants, options.criteria ?? [], options.balanceCriteria ?? []);
  const maxSearchNodes = options.maxSearchNodes ?? 100_000;
  let searchNodes = 0;

  const tick = () => {
    searchNodes += 1;
    if (searchNodes > maxSearchNodes) {
      throw new ConstraintSolverError("No valid grouping was found within the search limit. Relax some pair rules or adjust the group sizes.");
    }
  };

  const feasibleGroups = (componentIndex: number): number[] => {
    const component = components[componentIndex];
    const result: number[] = [];
    for (let groupIndex = 0; groupIndex < groupSizes.length; groupIndex++) {
      if (remaining[groupIndex] < component.members.length) continue;
      const conflict = assignedComponents[groupIndex].some((otherIndex) => component.conflicts.has(otherIndex));
      if (!conflict) result.push(groupIndex);
    }
    return result;
  };

  const search = (assignedCount: number): boolean => {
    tick();
    if (assignedCount === components.length) return true;

    let selected = -1;
    let selectedCandidates: number[] = [];
    for (let componentIndex = 0; componentIndex < components.length; componentIndex++) {
      if (assignment[componentIndex] !== -1) continue;
      const candidates = feasibleGroups(componentIndex);
      if (candidates.length === 0) return false;
      if (
        selected === -1 ||
        candidates.length < selectedCandidates.length ||
        (candidates.length === selectedCandidates.length && components[componentIndex].members.length > components[selected].members.length) ||
        (candidates.length === selectedCandidates.length &&
          components[componentIndex].members.length === components[selected].members.length &&
          components[componentIndex].rank < components[selected].rank)
      ) {
        selected = componentIndex;
        selectedCandidates = candidates;
      }
    }

    const component = components[selected];
    const orderedCandidates = selectedCandidates
      .map((groupIndex) => ({ groupIndex, cost: softCost(groups[groupIndex], component.members), tie: random() }))
      .sort((a, b) => a.cost - b.cost || a.tie - b.tie);

    for (const { groupIndex } of orderedCandidates) {
      assignment[selected] = groupIndex;
      assignedComponents[groupIndex].push(selected);
      groups[groupIndex].push(...component.members);
      remaining[groupIndex] -= component.members.length;

      let forwardCheckPassed = true;
      for (let next = 0; next < components.length; next++) {
        if (assignment[next] === -1 && feasibleGroups(next).length === 0) {
          forwardCheckPassed = false;
          break;
        }
      }
      if (forwardCheckPassed && search(assignedCount + 1)) return true;

      remaining[groupIndex] += component.members.length;
      groups[groupIndex].splice(groups[groupIndex].length - component.members.length, component.members.length);
      assignedComponents[groupIndex].pop();
      assignment[selected] = -1;
    }
    return false;
  };

  if (!search(0)) throw new ConstraintSolverError("No valid grouping satisfies the pair rules and group capacities.");
  return groups.map((members) => shuffleInPlace(members, random));
}

function createSoftCost(participants: Participant[], criteria: CriteriaField[], balanceCriteria: string[]) {
  const activeCriteria = criteria.filter((criterion) => balanceCriteria.includes(criterion.key));
  const globalCounts = new Map<string, Map<string, number>>();
  for (const criterion of activeCriteria) {
    const counts = new Map<string, number>();
    for (const participant of participants) {
      const value = normalizeCriterionValue(participant.criteria[criterion.key]);
      if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
    }
    globalCounts.set(criterion.key, counts);
  }

  return (currentMembers: Participant[], addedMembers: Participant[]): number => {
    const newSize = currentMembers.length + addedMembers.length;
    if (newSize === 0) return 0;
    let cost = currentMembers.length * (activeCriteria.length + 1);
    for (const criterion of activeCriteria) {
      const currentCounts = new Map<string, number>();
      for (const participant of currentMembers) {
        const value = normalizeCriterionValue(participant.criteria[criterion.key]);
        if (value) currentCounts.set(value, (currentCounts.get(value) ?? 0) + 1);
      }
      const addedCounts = new Map<string, number>();
      for (const participant of addedMembers) {
        const value = normalizeCriterionValue(participant.criteria[criterion.key]);
        if (value) addedCounts.set(value, (addedCounts.get(value) ?? 0) + 1);
      }
      for (const [value, addedCount] of addedCounts) {
        const globalRatio = (globalCounts.get(criterion.key)?.get(value) ?? 0) / participants.length;
        const newRatio = ((currentCounts.get(value) ?? 0) + addedCount) / newSize;
        cost += Math.max(0, newRatio - globalRatio);
      }
    }
    return cost;
  };
}
