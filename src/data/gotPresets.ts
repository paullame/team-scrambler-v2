import { createPairConstraint } from "../core/constraints.ts";
import type { ScenarioId } from "../scenarios/index.ts";
import type { PairConstraint, PairConstraintDirection, PairConstraintKind, Participant } from "../types.ts";

type RuleSpec = readonly [kind: PairConstraintKind, first: string, second: string, direction?: PairConstraintDirection];

// Fan-curated demonstration relationships, not canonical assignment advice.
const ruleSpecs = {
  "team-balancing": [
    ["together", "Jon Snow", "Samwell Tarly"],
    ["together", "Tyrion Lannister", "Bronn"],
    ["together", "Theon Greyjoy", "Yara Greyjoy"],
    ["apart", "Cersei Lannister", "Tyrion Lannister"],
    ["apart", "Varys", "Petyr Baelish"],
    ["apart", "Stannis Baratheon", "Robert Baratheon"],
    ["apart", "Cersei Lannister", "Ned Stark"],
  ],
  "secret-santa": [
    ["together", "Jon Snow", "Samwell Tarly", "directed"],
    ["together", "Tyrion Lannister", "Bronn", "directed"],
    ["together", "Daenerys Targaryen", "Jorah Mormont", "directed"],
    ["apart", "Cersei Lannister", "Tyrion Lannister"],
    ["apart", "Varys", "Petyr Baelish", "directed"],
    ["apart", "Stannis Baratheon", "Robert Baratheon"],
    ["apart", "Cersei Lannister", "Ned Stark", "directed"],
  ],
  "coffee-roulette": [
    ["together", "Theon Greyjoy", "Yara Greyjoy"],
    ["together", "Theon Greyjoy", "Jon Snow"],
    ["together", "Tyrion Lannister", "Bronn"],
    ["apart", "Cersei Lannister", "Tyrion Lannister"],
    ["apart", "Varys", "Petyr Baelish"],
    ["apart", "Stannis Baratheon", "Robert Baratheon"],
    ["apart", "Cersei Lannister", "Ned Stark"],
  ],
  "introduction-chain": [
    ["together", "Jon Snow", "Samwell Tarly", "directed"],
    ["together", "Tyrion Lannister", "Bronn"],
    ["together", "Daenerys Targaryen", "Jorah Mormont", "directed"],
    ["apart", "Cersei Lannister", "Tyrion Lannister"],
    ["apart", "Varys", "Petyr Baelish", "directed"],
    ["apart", "Stannis Baratheon", "Robert Baratheon"],
    ["apart", "Cersei Lannister", "Ned Stark", "directed"],
  ],
  "seating-plan": [
    ["together", "Daenerys Targaryen", "Jorah Mormont"],
    ["together", "Cersei Lannister", "Jaime Lannister"],
    ["together", "Jon Snow", "Samwell Tarly"],
    ["apart", "Cersei Lannister", "Tyrion Lannister"],
    ["apart", "Varys", "Petyr Baelish"],
    ["apart", "Stannis Baratheon", "Robert Baratheon"],
    ["apart", "Arya Stark", "Cersei Lannister"],
  ],
  "speed-networking": [
    ["together", "Jon Snow", "Samwell Tarly"],
    ["together", "Tyrion Lannister", "Bronn"],
    ["together", "Daenerys Targaryen", "Jorah Mormont"],
    ["apart", "Cersei Lannister", "Tyrion Lannister"],
    ["apart", "Varys", "Petyr Baelish"],
    ["apart", "Stannis Baratheon", "Robert Baratheon"],
    ["apart", "Cersei Lannister", "Ned Stark"],
  ],
} satisfies Record<ScenarioId, readonly RuleSpec[]>;

export function createGotScenarioConstraints(participants: Participant[]): Record<ScenarioId, PairConstraint[]> {
  const idByName = new Map(participants.map((participant) => [participant.displayName, participant.id]));
  const idFor = (name: string): string => {
    const id = idByName.get(name);
    if (!id) throw new Error(`The GoT demo is missing the preset participant “${name}”.`);
    return id;
  };
  const result = {} as Record<ScenarioId, PairConstraint[]>;
  for (const scenarioId of Object.keys(ruleSpecs) as ScenarioId[]) {
    const specs: readonly RuleSpec[] = ruleSpecs[scenarioId];
    result[scenarioId] = specs.map(([kind, first, second, direction = "symmetric"]) => createPairConstraint(kind, idFor(first), idFor(second), direction));
  }
  return result;
}
