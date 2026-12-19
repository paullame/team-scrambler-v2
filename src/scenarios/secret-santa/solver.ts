import type { PairConstraint, Participant } from "../../types.ts";
import { ConstraintSolverError, validatePairConstraints } from "../../core/constraints.ts";
import { seededRandom, shuffleInPlace, shuffled } from "../../core/random.ts";
import type { GiftAssignment, SecretSantaConfig, SecretSantaResult } from "./types.ts";

interface DirectedRules {
  required: Map<string, string>;
  requiredRecipients: Map<string, string>;
  forbidden: Set<string>;
}

const edge = (from: string, to: string) => `${from}\u0000${to}`;

export function validateSecretSantaRules(participants: Participant[], constraints: PairConstraint[], config: SecretSantaConfig): string[] {
  const errors: string[] = [];
  const minimum = config.allowMutual ? 2 : 3;
  if (participants.length < minimum) errors.push(`Secret Santa needs at least ${minimum} participants with the current mutual-pair setting.`);
  const rules = directedRules(constraints, config);
  if (rules.error) errors.push(rules.error);
  return [...new Set(errors)];
}

export function solveSecretSanta(participants: Participant[], constraints: PairConstraint[], config: SecretSantaConfig, seed: number): SecretSantaResult {
  const validationErrors = [...validatePairConstraints(participants, constraints, "gift"), ...validateSecretSantaRules(participants, constraints, config)];
  if (validationErrors.length > 0) throw new ConstraintSolverError(validationErrors[0]);
  const rules = directedRules(constraints, config);
  if (rules.error) throw new ConstraintSolverError(rules.error);
  if (constraints.length === 0) {
    const result = randomCycleCover(participants, config.allowMutual, seed);
    validateResult(participants, constraints, config, result);
    return result;
  }

  const random = seededRandom(seed);
  const givers = shuffled(participants, seed);
  const assignment = new Map<string, string>();
  const usedRecipients = new Set<string>();
  const byId = new Map(participants.map((participant) => [participant.id, participant]));
  let nodes = 0;

  const candidates = (giverId: string): string[] => {
    const required = rules.required.get(giverId);
    const recipients = required ? [required] : participants.map((participant) => participant.id);
    const result = recipients.filter((recipientId) => {
      if (recipientId === giverId || usedRecipients.has(recipientId)) return false;
      if (rules.forbidden.has(edge(giverId, recipientId))) return false;
      const requiredGiver = rules.requiredRecipients.get(recipientId);
      if (requiredGiver && requiredGiver !== giverId) return false;
      if (!config.allowMutual && assignment.get(recipientId) === giverId) return false;
      return true;
    });
    return shuffleInPlace(result, random);
  };

  const forwardCheck = (): boolean => {
    for (const giver of participants) {
      if (!assignment.has(giver.id) && candidates(giver.id).length === 0) return false;
    }
    for (const [giverId, recipientId] of rules.required) {
      const assigned = assignment.get(giverId);
      if (assigned && assigned !== recipientId) return false;
      if (!assigned && usedRecipients.has(recipientId)) return false;
    }
    return true;
  };

  const search = (): boolean => {
    nodes += 1;
    if (nodes > 200_000) {
      throw new ConstraintSolverError("No valid Secret Santa assignment was found within the search limit. Relax some pair rules and try again.");
    }
    if (assignment.size === participants.length) return true;

    let selected: string | null = null;
    let selectedCandidates: string[] = [];
    for (const giver of givers) {
      if (assignment.has(giver.id)) continue;
      const available = candidates(giver.id);
      if (available.length === 0) return false;
      if (selected === null || available.length < selectedCandidates.length) {
        selected = giver.id;
        selectedCandidates = available;
      }
    }
    if (selected === null) return false;

    for (const recipientId of selectedCandidates) {
      assignment.set(selected, recipientId);
      usedRecipients.add(recipientId);
      if (forwardCheck() && search()) return true;
      usedRecipients.delete(recipientId);
      assignment.delete(selected);
    }
    return false;
  };

  if (!search()) throw new ConstraintSolverError("No valid Secret Santa assignment satisfies the pair rules and mutual-pair setting.");
  const assignments: GiftAssignment[] = participants.map((giver) => ({ giver, recipient: byId.get(assignment.get(giver.id)!)! }));
  const result = resultFromAssignment(assignments);
  validateResult(participants, constraints, config, result);
  return result;
}

function directedRules(constraints: PairConstraint[], config: SecretSantaConfig): DirectedRules & { error?: string } {
  const required = new Map<string, string>();
  const requiredRecipients = new Map<string, string>();
  const forbidden = new Set<string>();
  for (const constraint of constraints) {
    const directions: Array<[string, string]> =
      constraint.direction === "symmetric"
        ? [
            [constraint.firstId, constraint.secondId],
            [constraint.secondId, constraint.firstId],
          ]
        : [[constraint.firstId, constraint.secondId]];
    for (const [from, to] of directions) {
      if (constraint.kind === "apart") {
        forbidden.add(edge(from, to));
      } else {
        const existing = required.get(from);
        if (existing && existing !== to)
          return { required, requiredRecipients, forbidden, error: "One person cannot be required to gift two different people." };
        const existingGiver = requiredRecipients.get(to);
        if (existingGiver && existingGiver !== from) {
          return { required, requiredRecipients, forbidden, error: "One person cannot be required to receive from two different people." };
        }
        required.set(from, to);
        requiredRecipients.set(to, from);
      }
    }
  }
  for (const [from, to] of required) {
    if (from === to) return { required, requiredRecipients, forbidden, error: "Nobody can be required to gift themselves." };
    if (forbidden.has(edge(from, to))) return { required, requiredRecipients, forbidden, error: "A required gift edge is also forbidden by an ‘apart’ rule." };
    if (!config.allowMutual && required.get(to) === from) {
      return { required, requiredRecipients, forbidden, error: "A required mutual gift conflicts with the no-mutual-pairs setting." };
    }
  }
  return { required, requiredRecipients, forbidden };
}

function randomCycleCover(participants: Participant[], allowMutual: boolean, seed: number): SecretSantaResult {
  for (let attempt = 0; attempt < 40; attempt++) {
    const recipients = shuffled(participants, seed + attempt * 0x9e3779b9);
    const assignments = participants.map((giver, index) => ({ giver, recipient: recipients[index] }));
    if (
      assignments.every(({ giver, recipient }) => giver.id !== recipient.id && (allowMutual || recipients[participants.indexOf(recipient)]?.id !== giver.id))
    ) {
      return resultFromAssignment(assignments);
    }
  }
  return resultFromAssignment(singleCircleAssignment(participants, seed));
}

function singleCircleAssignment(participants: Participant[], seed: number): GiftAssignment[] {
  const circle = shuffled(participants, seed);
  return circle.map((giver, index) => ({ giver, recipient: circle[(index + 1) % circle.length] }));
}

function resultFromAssignment(assignments: GiftAssignment[]): SecretSantaResult {
  const recipientByGiver = new Map(assignments.map((assignment) => [assignment.giver.id, assignment.recipient]));
  const visited = new Set<string>();
  const cycles: Participant[][] = [];
  for (const assignment of assignments) {
    if (visited.has(assignment.giver.id)) continue;
    const cycle: Participant[] = [];
    let current = assignment.giver;
    while (!visited.has(current.id)) {
      visited.add(current.id);
      cycle.push(current);
      current = recipientByGiver.get(current.id)!;
    }
    cycles.push(cycle);
  }
  return { assignments, cycles };
}

function validateResult(participants: Participant[], constraints: PairConstraint[], config: SecretSantaConfig, result: SecretSantaResult): void {
  const recipientByGiver = new Map(result.assignments.map((assignment) => [assignment.giver.id, assignment.recipient.id]));
  if (recipientByGiver.size !== participants.length || new Set(recipientByGiver.values()).size !== participants.length) {
    throw new ConstraintSolverError("The Secret Santa solver produced an invalid assignment.");
  }
  for (const [giver, recipient] of recipientByGiver) {
    if (giver === recipient) throw new ConstraintSolverError("The Secret Santa solver produced a self-assignment.");
    if (!config.allowMutual && recipientByGiver.get(recipient) === giver) throw new ConstraintSolverError("The Secret Santa solver produced a mutual pair.");
  }
  for (const constraint of constraints) {
    const firstGiftsSecond = recipientByGiver.get(constraint.firstId) === constraint.secondId;
    const secondGiftsFirst = recipientByGiver.get(constraint.secondId) === constraint.firstId;
    if (constraint.kind === "apart") {
      const violated = constraint.direction === "symmetric" ? firstGiftsSecond || secondGiftsFirst : firstGiftsSecond;
      if (violated) throw new ConstraintSolverError("The Secret Santa solver violated an ‘apart’ rule.");
    } else {
      const satisfied = constraint.direction === "symmetric" ? firstGiftsSecond && secondGiftsFirst : firstGiftsSecond;
      if (!satisfied) throw new ConstraintSolverError("The Secret Santa solver violated a ‘together’ rule.");
    }
  }
}
