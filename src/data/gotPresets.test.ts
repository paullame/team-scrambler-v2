import { describe, expect, it } from "vitest";
import gotCsv from "../../data/got-characters.csv?raw";
import { parseCSV } from "../core/csvParser.ts";
import { createDefaultScenarioConfigs, generateScenario, scenarioList, validateScenario } from "../scenarios/index.ts";
import { createGotScenarioConstraints } from "./gotPresets.ts";

const parsed = parseCSV(gotCsv);
const configs = createDefaultScenarioConfigs(parsed.criteria, parsed.people.length);
const constraints = createGotScenarioConstraints(parsed.people);

describe("Game of Thrones example dataset", () => {
  it("provides 21 characters and four balancing dimensions", () => {
    expect(parsed.people).toHaveLength(21);
    expect(parsed.criteria.map((criterion) => criterion.key)).toEqual(["house", "allegiance", "role", "region"]);
    expect(new Set(parsed.people.map((person) => person.displayName)).size).toBe(21);
  });

  it("loads seven valid, editable rules for every scenario", () => {
    for (const { id } of scenarioList) {
      expect(constraints[id], id).toHaveLength(7);
      expect(validateScenario(id, parsed.people, parsed.criteria, configs, constraints[id]), id).toEqual([]);
    }
    expect(constraints["secret-santa"].some((rule) => rule.direction === "directed")).toBe(true);
    expect(constraints["introduction-chain"].some((rule) => rule.direction === "directed")).toBe(true);
  });

  it("generates every preset successfully across several seeds", () => {
    for (const { id } of scenarioList) {
      for (let seed = 1; seed <= 3; seed++) {
        expect(() => generateScenario(id, parsed.people, parsed.criteria, configs, constraints[id], seed, 0), `${id} seed ${seed}`).not.toThrow();
      }
    }
  });

  it("showcases the odd-group trio, gift derangement, and rotating byes", () => {
    const coffee = generateScenario("coffee-roulette", parsed.people, parsed.criteria, configs, constraints["coffee-roulette"], 7, 0);
    if (coffee.kind !== "coffee-roulette") throw new Error("Expected Coffee Roulette");
    expect(coffee.result.groups.some((group) => group.members.length === 3)).toBe(true);

    const santa = generateScenario("secret-santa", parsed.people, parsed.criteria, configs, constraints["secret-santa"], 7, 0);
    if (santa.kind !== "secret-santa") throw new Error("Expected Secret Santa");
    const recipients = new Map(santa.result.assignments.map(({ giver, recipient }) => [giver.id, recipient.id]));
    for (const [giver, recipient] of recipients) {
      expect(recipient).not.toBe(giver);
      expect(recipients.get(recipient)).not.toBe(giver);
    }

    const speed = generateScenario("speed-networking", parsed.people, parsed.criteria, configs, constraints["speed-networking"], 7, 0);
    if (speed.kind !== "speed-networking") throw new Error("Expected Speed Networking");
    expect(speed.result.rounds.every((round) => round.bye !== null)).toBe(true);
    expect(new Set(speed.result.rounds.map((round) => round.bye?.id)).size).toBe(speed.result.rounds.length);
  });
});
