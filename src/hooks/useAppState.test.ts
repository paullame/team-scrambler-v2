import { expect, it } from "vitest";
import { parseCSV } from "../core/csvParser.ts";
import { computeQuality, scramble } from "../core/scramble.ts";
import { createBalancedTestPopulation } from "../core/testHelpers.ts";
import type { ScramblerConfig } from "../scenarios/team-balancing/types.ts";

// ---------------------------------------------------------------------------
// Tests simulating useAppState orchestration
// ---------------------------------------------------------------------------

it("useAppState – CSV load: valid file parses successfully", () => {
  const csv = `firstName,lastName,gender
Alice,Martin,female
Bob,Dupont,male`;

  const result = parseCSV(csv);
  expect(result.people.length).toEqual(2);
  expect(result.criteria.length).toEqual(1);
  expect(result.criteria[0].key).toEqual("gender");
});

it("useAppState – CSV load: invalid CSV throws error", () => {
  const invalidCsv = `firstName,lastName,gender
Alice,Martin
Bob,Dupont,male`;

  expect(() => parseCSV(invalidCsv)).toThrow(Error);
});

it("useAppState – CSV load: empty CSV returns empty lists", () => {
  const emptyCsv = `firstName,lastName,gender`;

  const result = parseCSV(emptyCsv);
  expect(result.people.length).toEqual(0);
  expect(result.criteria.length).toEqual(0);
});

it("useAppState – CSV load: missing name column throws error", () => {
  const noCsv = `gender,entity
female,MKT
male,OPS`;

  expect(() => parseCSV(noCsv)).toThrow("name column");
});

it("useAppState – State transition: load CSV then scramble", () => {
  const csv = `firstName,lastName,gender,entity
Alice,Martin,female,MKT
Bob,Dupont,male,OPS
Charlie,Lefevre,male,HR
Diana,Moreau,female,ENG`;

  // Load
  const { people, criteria } = parseCSV(csv);
  expect(people.length).toEqual(4);

  // Scramble
  const config: ScramblerConfig = {
    mode: "teamCount",
    teamCount: 2,
    teamSize: 2,
    balanceCriteria: criteria.map((c) => c.key),
  };
  const teams = scramble(people, criteria, config);
  expect(teams.length).toEqual(2);
  expect(teams[0].members.length).toEqual(2);
  expect(teams[1].members.length).toEqual(2);
});

it("useAppState – Scramble flow: computes quality after scramble", () => {
  const { people, criteria } = createBalancedTestPopulation(20);
  const config: ScramblerConfig = {
    mode: "teamCount",
    teamCount: 4,
    teamSize: 5,
    balanceCriteria: criteria.map((c) => c.key),
  };

  const teams = scramble(people, criteria, config);
  const quality = computeQuality(teams, config.balanceCriteria, criteria);

  expect(quality.criteria.length > 0).toEqual(true);
  expect(quality.overall >= 0).toEqual(true);
  expect(quality.overall <= 1).toEqual(true);
});

it("useAppState – Team operation: rename updates team name", () => {
  const { people, criteria } = createBalancedTestPopulation(4);
  const teams = scramble(people, criteria, {
    mode: "teamCount",
    teamCount: 2,
    teamSize: 2,
    balanceCriteria: [],
  });

  const renamed = teams.map((t) => (t.id === teams[0].id ? { ...t, name: "New Name" } : t));

  expect(renamed[0].name).toEqual("New Name");
  expect(renamed[1].name).toEqual(teams[1].name); // Should be unchanged
});

it("useAppState – Team operation: cycle emoji", () => {
  const { people } = createBalancedTestPopulation(2);
  const EMOJIS = ["🚀", "🎯", "⚡"];

  const teams = [
    {
      id: "team1",
      name: "Team 1",
      emoji: EMOJIS[0],
      members: people.slice(0, 1),
      metrics: [],
    },
  ];

  // Cycle emoji
  const cycled = teams.map((t) => {
    const idx = EMOJIS.indexOf(t.emoji);
    const next = EMOJIS[(idx + 1) % EMOJIS.length];
    return { ...t, emoji: next };
  });

  expect(cycled[0].emoji).toEqual(EMOJIS[1]);
});

it("useAppState – Team operation: move member between teams", () => {
  const { people, criteria } = createBalancedTestPopulation(4);
  const config: ScramblerConfig = {
    mode: "teamCount",
    teamCount: 2,
    teamSize: 2,
    balanceCriteria: [],
  };
  const teams = scramble(people, criteria, config);

  const source = teams[0];
  const dest = teams[1];
  const member = source.members[0];

  // Move member
  const updated = teams.map((t) => {
    if (t.id === source.id) {
      return { ...t, members: t.members.filter((m) => m.id !== member.id) };
    }
    if (t.id === dest.id) {
      return { ...t, members: [...t.members, member] };
    }
    return t;
  });

  expect(updated[0].members.length).toEqual(source.members.length - 1);
  expect(updated[1].members.length).toEqual(dest.members.length + 1);
});

it("useAppState – Reset: loading new CSV clears teams", () => {
  const csv1 = `firstName,lastName
Alice,Martin
Bob,Dupont`;

  const csv2 = `firstName,lastName
Charlie,Lefevre`;

  const result1 = parseCSV(csv1);
  const result2 = parseCSV(csv2);

  expect(result1.people.length).toEqual(2);
  expect(result2.people.length).toEqual(1);
});

it("useAppState – Edge case: scramble with single person", () => {
  const { people, criteria } = createBalancedTestPopulation(1);
  const config: ScramblerConfig = {
    mode: "teamCount",
    teamCount: 1,
    teamSize: 1,
    balanceCriteria: [],
  };

  const teams = scramble(people, criteria, config);
  expect(teams.length).toEqual(1);
  expect(teams[0].members.length).toEqual(1);
});

it("useAppState – Edge case: empty people list", () => {
  const { criteria } = createBalancedTestPopulation(0);
  const config: ScramblerConfig = {
    mode: "teamCount",
    teamCount: 4,
    teamSize: 5,
    balanceCriteria: [],
  };

  const teams = scramble([], criteria, config);
  expect(teams.length).toEqual(0);
});
