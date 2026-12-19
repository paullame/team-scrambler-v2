import type { PairConstraint, Participant } from "../../types.ts";
import { ConstraintSolverError, validatePairConstraints } from "../../core/constraints.ts";
import { seededRandom, shuffleInPlace, shuffled } from "../../core/random.ts";
import type { IntroductionChainResult } from "./types.ts";

const edge = (from: string, to: string) => `${from}\u0000${to}`;
const pair = (first: string, second: string) => [first, second].sort().join("\u0000");

interface ChainRules {
  requiredEdges: Map<string, string>;
  requiredNeighbors: Map<string, string>;
  forbiddenEdges: Set<string>;
  togetherPairs: Set<string>;
  requiredPairs: Array<[string, string]>;
  error?: string;
}

interface RequiredGraph {
  adjacency: Map<string, Set<string>>;
  components: string[][];
  fullCycle: boolean;
  error?: string;
}

interface Segment {
  variants: Participant[][];
  rank: number;
}

export function validateIntroductionChainRules(participants: Participant[], constraints: PairConstraint[]): string[] {
  const errors: string[] = [];
  if (participants.length < 2) errors.push("Introduction Chain needs at least 2 participants.");
  const rules = chainRules(constraints, participants.length);
  const graph = buildRequiredGraph(participants, rules);
  const error = rules.error ?? graph.error;
  if (error) errors.push(error);
  return [...new Set(errors)];
}

export function solveIntroductionChain(participants: Participant[], constraints: PairConstraint[], seed: number): IntroductionChainResult {
  const validationErrors = [
    ...validatePairConstraints(participants, constraints, "introduction"),
    ...validateIntroductionChainRules(participants, constraints),
  ];
  if (validationErrors.length > 0) throw new ConstraintSolverError(validationErrors[0]);
  const rules = chainRules(constraints, participants.length);
  const graph = buildRequiredGraph(participants, rules);
  const error = rules.error ?? graph.error;
  if (error) throw new ConstraintSolverError(error);
  if (constraints.length === 0) return { chain: shuffled(participants, seed) };

  const random = seededRandom(seed);
  if (graph.fullCycle) return solveFullRequiredCycle(participants, constraints, graph.adjacency, seed, random);

  const byId = new Map(participants.map((participant) => [participant.id, participant]));
  const singleSegment = graph.components.length === 1;
  const segments: Segment[] = graph.components.map((component) => {
    const path = tracePath(component, graph.adjacency, byId);
    const variants = uniqueVariants([path, path.toReversed()]).filter((variant) => segmentOrientationAllowed(variant, constraints, singleSegment));
    return { variants, rank: random() };
  });
  if (segments.some((segment) => segment.variants.length === 0)) {
    throw new ConstraintSolverError("No single introduction chain satisfies the pair rules.");
  }

  const orderedSegments = shuffleInPlace(segments, random);
  let nodes = 0;
  const tick = () => {
    nodes += 1;
    if (nodes > 200_000) {
      throw new ConstraintSolverError("No valid introduction chain was found within the search limit. Relax some pair rules and try again.");
    }
  };

  const search = (order: number[], chosen: Participant[][], used: Set<number>, current: Participant, first: Participant): Participant[] | null => {
    tick();
    if (order.length === orderedSegments.length) {
      if (!connectionAllowed(current, first, constraints)) return null;
      const chain = chosen.flat();
      try {
        validateChain(participants, constraints, chain);
        return chain;
      } catch {
        return null;
      }
    }

    const options = orderedSegments.flatMap((segment, segmentIndex) => {
      if (used.has(segmentIndex)) return [];
      return segment.variants
        .map((variant) => ({ segmentIndex, variant, rank: segment.rank }))
        .filter(({ variant }) => connectionAllowed(current, variant[0], constraints));
    });
    options.sort((a, b) => a.rank - b.rank);

    for (const { segmentIndex, variant } of shuffleInPlace(options, random)) {
      const nextUsed = new Set(used);
      nextUsed.add(segmentIndex);
      const nextCurrent = variant[variant.length - 1];
      const result = search([...order, segmentIndex], [...chosen, variant], nextUsed, nextCurrent, first);
      if (result) return result;
    }
    return null;
  };

  for (const firstVariant of shuffleInPlace([...orderedSegments[0].variants], random)) {
    const result = search([0], [firstVariant], new Set([0]), firstVariant[firstVariant.length - 1], firstVariant[0]);
    if (result) return { chain: result };
  }
  throw new ConstraintSolverError("No single introduction chain satisfies the pair rules.");
}

function chainRules(constraints: PairConstraint[], participantCount: number): ChainRules {
  const requiredEdges = new Map<string, string>();
  const requiredNeighbors = new Map<string, string>();
  const forbiddenEdges = new Set<string>();
  const togetherPairs = new Set<string>();
  const requiredPairs: Array<[string, string]> = [];

  for (const constraint of constraints) {
    if (constraint.kind === "together") {
      requiredPairs.push([constraint.firstId, constraint.secondId]);
      if (constraint.direction === "symmetric") {
        togetherPairs.add(pair(constraint.firstId, constraint.secondId));
        continue;
      }
    }
    const directions: Array<[string, string]> =
      constraint.direction === "symmetric"
        ? [
            [constraint.firstId, constraint.secondId],
            [constraint.secondId, constraint.firstId],
          ]
        : [[constraint.firstId, constraint.secondId]];
    for (const [from, to] of directions) {
      if (constraint.kind === "apart") {
        forbiddenEdges.add(edge(from, to));
      } else {
        const existing = requiredEdges.get(from);
        if (existing && existing !== to)
          return {
            requiredEdges,
            requiredNeighbors,
            forbiddenEdges,
            togetherPairs,
            requiredPairs,
            error: "One person cannot be required to introduce two different people.",
          };
        const existingSource = requiredNeighbors.get(to);
        if (existingSource && existingSource !== from) {
          return {
            requiredEdges,
            requiredNeighbors,
            forbiddenEdges,
            togetherPairs,
            requiredPairs,
            error: "One person cannot be required to be introduced by two different people.",
          };
        }
        requiredEdges.set(from, to);
        requiredNeighbors.set(to, from);
      }
    }
  }

  for (const [from, to] of requiredEdges) {
    if (from === to) return { requiredEdges, requiredNeighbors, forbiddenEdges, togetherPairs, requiredPairs, error: "Nobody can introduce themselves." };
    if (forbiddenEdges.has(edge(from, to))) {
      return {
        requiredEdges,
        requiredNeighbors,
        forbiddenEdges,
        togetherPairs,
        requiredPairs,
        error: "A required introduction is also forbidden by an ‘apart’ rule.",
      };
    }
    if (participantCount > 2 && requiredEdges.get(to) === from) {
      return { requiredEdges, requiredNeighbors, forbiddenEdges, togetherPairs, requiredPairs, error: "Required introductions form a closed subcircle." };
    }
  }
  return { requiredEdges, requiredNeighbors, forbiddenEdges, togetherPairs, requiredPairs };
}

function buildRequiredGraph(participants: Participant[], rules: ChainRules): RequiredGraph {
  const adjacency = new Map<string, Set<string>>(participants.map((participant) => [participant.id, new Set<string>()]));
  for (const [first, second] of rules.requiredPairs) {
    if (!adjacency.has(first) || !adjacency.has(second)) {
      return { adjacency, components: [], fullCycle: false, error: "A pair rule references an unknown participant." };
    }
    adjacency.get(first)!.add(second);
    adjacency.get(second)!.add(first);
  }
  for (const [id, neighbors] of adjacency) {
    if (neighbors.size > 2) {
      return { adjacency, components: [], fullCycle: false, error: `Required introductions give ${id} more than two required neighbors.` };
    }
  }

  const visited = new Set<string>();
  const components: string[][] = [];
  let fullCycle = false;
  for (const participant of participants) {
    if (visited.has(participant.id)) continue;
    const component: string[] = [];
    const queue = [participant.id];
    visited.add(participant.id);
    while (queue.length > 0) {
      const id = queue.shift()!;
      component.push(id);
      for (const neighbor of adjacency.get(id)!) {
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          queue.push(neighbor);
        }
      }
    }
    const edgeCount = component.reduce((sum, id) => sum + adjacency.get(id)!.size, 0) / 2;
    if (edgeCount === component.length) {
      if (component.length !== participants.length) {
        return { adjacency, components, fullCycle: false, error: "Required introductions form a closed subcircle." };
      }
      fullCycle = true;
    } else if (edgeCount > component.length) {
      return { adjacency, components, fullCycle: false, error: "Required introductions contain an impossible adjacency graph." };
    }
    components.push(component);
  }
  return { adjacency, components, fullCycle };
}

function tracePath(component: string[], adjacency: Map<string, Set<string>>, byId: Map<string, Participant>): Participant[] {
  const componentSet = new Set(component);
  const start = component.find((id) => adjacency.get(id)!.size <= 1) ?? component[0];
  const ids = [start];
  const used = new Set([start]);
  let current = start;
  while (ids.length < component.length) {
    const next = [...adjacency.get(current)!].find((id) => componentSet.has(id) && !used.has(id));
    if (!next) throw new ConstraintSolverError("Required introductions contain an impossible adjacency graph.");
    ids.push(next);
    used.add(next);
    current = next;
  }
  return ids.map((id) => byId.get(id)!);
}

function solveFullRequiredCycle(
  participants: Participant[],
  constraints: PairConstraint[],
  adjacency: Map<string, Set<string>>,
  seed: number,
  random: () => number,
): IntroductionChainResult {
  const byId = new Map(participants.map((participant) => [participant.id, participant]));
  const start = shuffled(participants, seed)[0].id;
  const ids = [start];
  const used = new Set([start]);
  let current = start;
  while (ids.length < participants.length) {
    const candidates = shuffleInPlace(
      [...adjacency.get(current)!].filter((id) => !used.has(id)),
      random,
    );
    const next = candidates[0];
    if (!next) throw new ConstraintSolverError("No single introduction chain satisfies the pair rules.");
    ids.push(next);
    used.add(next);
    current = next;
  }
  if (!adjacency.get(current)!.has(start)) throw new ConstraintSolverError("No single introduction chain satisfies the pair rules.");
  const cycle = ids.map((id) => byId.get(id)!);
  for (const variant of shuffleInPlace(uniqueVariants([cycle, cycle.toReversed()]), random)) {
    try {
      validateChain(participants, constraints, variant);
      return { chain: variant };
    } catch {
      // Try the opposite orientation before reporting that the rules are impossible.
    }
  }
  throw new ConstraintSolverError("No single introduction chain satisfies the pair rules.");
}

function uniqueVariants(variants: Participant[][]): Participant[][] {
  const seen = new Set<string>();
  return variants.filter((variant) => {
    const key = variant.map((participant) => participant.id).join("\u0000");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function segmentOrientationAllowed(path: Participant[], constraints: PairConstraint[], closed: boolean): boolean {
  const position = new Map(path.map((participant, index) => [participant.id, index]));
  const introduces = (from: string, to: string) =>
    position.get(to) === (closed ? ((position.get(from) ?? -1) + 1) % path.length : (position.get(from) ?? -1) + 1);
  for (const constraint of constraints) {
    if (!position.has(constraint.firstId) || !position.has(constraint.secondId)) continue;
    const forward = introduces(constraint.firstId, constraint.secondId);
    const backward = introduces(constraint.secondId, constraint.firstId);
    if (constraint.kind === "apart") {
      if (constraint.direction === "symmetric" ? forward || backward : forward) return false;
    } else if (constraint.direction === "symmetric" ? !forward && !backward : !forward) {
      return false;
    }
  }
  return true;
}

function connectionAllowed(from: Participant, to: Participant, constraints: PairConstraint[]): boolean {
  for (const constraint of constraints) {
    const forward = constraint.firstId === from.id && constraint.secondId === to.id;
    const backward = constraint.firstId === to.id && constraint.secondId === from.id;
    if (!forward && !backward) continue;
    if (constraint.kind === "apart" && (constraint.direction === "symmetric" || forward)) return false;
  }
  return true;
}

function validateChain(participants: Participant[], constraints: PairConstraint[], chain: Participant[]): void {
  if (chain.length !== participants.length || new Set(chain.map((participant) => participant.id)).size !== participants.length) {
    throw new ConstraintSolverError("The introduction-chain solver did not include everyone exactly once.");
  }
  const position = new Map(chain.map((participant, index) => [participant.id, index]));
  const introduces = (from: string, to: string) => position.get(to) === (position.get(from)! + 1) % chain.length;
  for (const constraint of constraints) {
    const forward = introduces(constraint.firstId, constraint.secondId);
    const backward = introduces(constraint.secondId, constraint.firstId);
    if (constraint.kind === "apart") {
      const violated = constraint.direction === "symmetric" ? forward || backward : forward;
      if (violated) throw new ConstraintSolverError("The introduction-chain solver violated an ‘apart’ rule.");
    } else {
      const satisfied = constraint.direction === "symmetric" ? forward || backward : forward;
      if (!satisfied) throw new ConstraintSolverError("The introduction-chain solver violated a ‘together’ rule.");
    }
  }
}
