import { describe, expect, it } from "vitest";
import { createPairConstraint } from "./constraints.ts";
import { createScenarioCsv } from "./csvExport.ts";
import { createTestPerson } from "./testHelpers.ts";
import { coffeeRouletteScenario } from "../scenarios/coffee-roulette/index.ts";
import { introductionChainScenario } from "../scenarios/introduction-chain/index.ts";
import { seatingPlanScenario } from "../scenarios/seating-plan/index.ts";
import { secretSantaScenario } from "../scenarios/secret-santa/index.ts";
import { speedNetworkingScenario } from "../scenarios/speed-networking/index.ts";
import { teamBalancingScenario } from "../scenarios/team-balancing/index.ts";
import type { CriteriaField, Participant } from "../types.ts";

const participants: Participant[] = Array.from({ length: 6 }, (_, index) =>
  createTestPerson({
    id: `p${index + 1}`,
    displayName: `Person ${index + 1}`,
    criteria: { team: index % 2 === 0 ? "A" : "B" },
  }),
);
const criteria: CriteriaField[] = [{ key: "team", label: "Team", values: ["A", "B"] }];
const rules = [createPairConstraint("apart", "p1", "p2")];

describe("scenario CSV exports", () => {
  it("exports team assignments with the original columns", () => {
    const run = teamBalancingScenario.generate(participants, criteria, { mode: "teamCount", teamCount: 3, teamSize: 2, balanceCriteria: [] }, [], 42, 0);
    const csv = createScenarioCsv(run, criteria);
    expect(csv.split("\n")[0]).toBe('"name","team","team"');
    expect(csv).toContain('"Person 1"');
    expect(csv.split("\n")).toHaveLength(7);
  });

  it("exports giver, recipient, and circle for Secret Santa", () => {
    const run = secretSantaScenario.generate(participants, criteria, { allowMutual: false }, rules, 42, 0);
    const csv = createScenarioCsv(run, criteria);
    expect(csv.split("\n")[0]).toBe('"name","team","recipient","circle"');
    expect(csv.split("\n")).toHaveLength(7);
  });

  it("exports Coffee Roulette groups", () => {
    const run = coffeeRouletteScenario.generate(participants, criteria, {}, rules, 42, 0);
    const csv = createScenarioCsv(run, criteria);
    expect(csv.split("\n")[0]).toBe('"name","team","group"');
    expect(csv).toContain('"Pair 1"');
  });

  it("exports Introduction Chain positions and introductions", () => {
    const run = introductionChainScenario.generate(participants, criteria, {}, rules, 42, 0);
    const csv = createScenarioCsv(run, criteria);
    expect(csv.split("\n")[0]).toBe('"name","team","position","introduces"');
    expect(csv.split("\n")).toHaveLength(7);
  });

  it("exports seating tables", () => {
    const run = seatingPlanScenario.generate(participants, criteria, { mode: "tableCount", tableCount: 3, tableSize: 2, balanceCriteria: [] }, rules, 42, 0);
    const csv = createScenarioCsv(run, criteria);
    expect(csv.split("\n")[0]).toBe('"name","team","table"');
    expect(csv).toContain('"Table 1"');
  });

  it("exports one Speed Networking row per person per round", () => {
    const run = speedNetworkingScenario.generate(participants, criteria, { rounds: 2 }, rules, 42, 0);
    const csv = createScenarioCsv(run, criteria);
    expect(csv.split("\n")[0]).toBe('"name","team","round","partner","status"');
    expect(csv.split("\n")).toHaveLength(13);
    expect(csv).toContain('"paired"');
  });

  it("includes odd-group byes in Speed Networking exports", () => {
    const run = speedNetworkingScenario.generate(participants.slice(0, 5), criteria, { rounds: 2 }, [], 42, 0);
    const csv = createScenarioCsv(run, criteria);
    expect(csv).toContain('"bye"');
    expect(csv.split("\n")).toHaveLength(11);
  });

  it("snapshots constraints with the run for reproducibility", () => {
    const run = secretSantaScenario.generate(participants, criteria, { allowMutual: false }, rules, 42, 3);
    expect(run.schemaVersion).toBe(2);
    expect(run.constraints).toEqual(rules);
    expect(run.constraints).not.toBe(rules);
    expect(run.participantRevision).toBe(3);
  });
});
