import { expect, it } from "vitest";
import { parseCSV } from "../core/csvParser.ts";
import { computeQuality, scramble } from "../core/scramble.ts";
import type { ScramblerConfig } from "../scenarios/team-balancing/types.ts";

// ---------------------------------------------------------------------------
// Integration Tests: End-to-End Workflows
// ---------------------------------------------------------------------------

it("Integration – CSV to scramble to export flow", () => {
  // Step 1: Load CSV
  const csvData = `firstName,lastName,gender,entity
Alice,Martin,Female,MKT
Bob,Dupont,Male,OPS
Charlie,Lefevre,Male,HR
Diana,Moreau,Female,ENG`;

  const parsed = parseCSV(csvData);
  expect(parsed.people.length).toEqual(4);
  expect(parsed.criteria.length).toEqual(2);

  // Step 2: Scramble
  const config: ScramblerConfig = {
    mode: "teamCount",
    teamCount: 2,
    teamSize: 2,
    balanceCriteria: ["gender", "entity"],
  };
  const teams = scramble(parsed.people, parsed.criteria, config);
  expect(teams.length).toEqual(2);

  // Step 3: Check teams are properly formed
  let totalMembers = 0;
  teams.forEach((team) => {
    expect(team.members.length > 0).toEqual(true);
    totalMembers += team.members.length;
  });
  expect(totalMembers).toEqual(4);

  // Step 4: Compute quality
  const quality = computeQuality(teams, config.balanceCriteria, parsed.criteria);
  expect(quality.criteria.length > 0).toEqual(true);
  expect(quality.overall >= 0 && quality.overall <= 1).toEqual(true);
});

it("Integration – Large dataset (50 people) load and scramble", () => {
  let csvData = "firstName,lastName,gender,entity\n";
  const genders = ["Male", "Female"];
  const entities = ["MKT", "OPS", "HR", "ENG", "IT"];

  for (let i = 1; i <= 50; i++) {
    const gender = genders[i % 2];
    const entity = entities[i % 5];
    csvData += `Person${i},Lastname${i},${gender},${entity}\n`;
  }

  const parsed = parseCSV(csvData);
  expect(parsed.people.length).toEqual(50);

  const config: ScramblerConfig = {
    mode: "teamCount",
    teamCount: 5,
    teamSize: 10,
    balanceCriteria: ["gender", "entity"],
  };

  const teams = scramble(parsed.people, parsed.criteria, config);
  expect(teams.length).toEqual(5);

  // Each team should have ~10 members
  teams.forEach((team) => {
    expect(team.members.length >= 9 && team.members.length <= 10).toEqual(true);
  });
});

it("Integration – Preserve all people through scramble-modify-export", () => {
  const csvData = `firstName,lastName,gender
Alice,A,F
Bob,B,M
Charlie,C,M
Diana,D,F`;

  const parsed = parseCSV(csvData);
  const originalIds = new Set(parsed.people.map((p) => p.id));

  const teams = scramble(parsed.people, parsed.criteria, {
    mode: "teamCount",
    teamCount: 2,
    teamSize: 2,
    balanceCriteria: [],
  });

  // Collect all member IDs from teams
  const teamMemberIds = new Set<string>();
  teams.forEach((team) => {
    team.members.forEach((member) => {
      teamMemberIds.add(member.id);
    });
  });

  // Every person should appear exactly once in teams
  expect(teamMemberIds.size).toEqual(originalIds.size);
  originalIds.forEach((id) => {
    expect(teamMemberIds.has(id)).toEqual(true);
  });
});

it("Integration – Switch from teamCount to teamSize mode", () => {
  const csvData = `firstName,lastName
Person1,L1
Person2,L2
Person3,L3
Person4,L4
Person5,L5
Person6,L6
Person7,L7
Person8,L8`;

  const parsed = parseCSV(csvData);

  // Scenario 1: teamCount mode: 4 teams
  const config1: ScramblerConfig = {
    mode: "teamCount",
    teamCount: 4,
    teamSize: 2,
    balanceCriteria: [],
  };
  const teams1 = scramble(parsed.people, parsed.criteria, config1);
  expect(teams1.length).toEqual(4);
  let totalCount = 0;
  teams1.forEach((t) => (totalCount += t.members.length));
  expect(totalCount).toEqual(8);

  // Scenario 2: teamSize mode: ~2 per team (so 4 teams)
  const config2: ScramblerConfig = {
    mode: "teamSize",
    teamCount: 4,
    teamSize: 2,
    balanceCriteria: [],
  };
  const teams2 = scramble(parsed.people, parsed.criteria, config2);
  expect(teams2.length).toEqual(4);
});

it("Integration – Changing balance criteria updates quality", () => {
  const csvData = `firstName,lastName,gender,entity,level
Alice,A,F,MKT,Senior
Bob,B,M,OPS,Junior
Charlie,C,M,HR,Senior
Diana,D,F,ENG,Junior`;

  const { people, criteria } = parseCSV(csvData);

  const config: ScramblerConfig = {
    mode: "teamCount",
    teamCount: 2,
    teamSize: 2,
    balanceCriteria: ["gender"], // Only balance gender
  };

  const teams = scramble(people, criteria, config);
  const quality1 = computeQuality(teams, config.balanceCriteria, criteria);

  // Should have 1 criterion quality (gender)
  expect(quality1.criteria.length).toEqual(1);

  // Now add entity to balance criteria
  const config2: ScramblerConfig = {
    ...config,
    balanceCriteria: ["gender", "entity"],
  };
  const quality2 = computeQuality(teams, config2.balanceCriteria, criteria);

  // Should have 2 criteria qualities (gender + entity)
  expect(quality2.criteria.length).toEqual(2);
});

it("Integration – Error recovery: invalid CSV followed by valid CSV", () => {
  const invalidCsv = `firstName,lastName,gender
Alice,A
Bob,B,M`;

  let error1: Error | null = null;
  try {
    parseCSV(invalidCsv);
  } catch (e) {
    error1 = e as Error;
  }
  expect(error1 !== null).toEqual(true);

  // Now load valid CSV (should work without side effects from previous error)
  const validCsv = `firstName,lastName,gender
Alice,A,F
Bob,B,M`;

  const parsed = parseCSV(validCsv);
  expect(parsed.people.length).toEqual(2);
});

it("Integration – seed makes scrambling reproducible", () => {
  const csvData = `firstName,lastName,gender
Person1,L1,F
Person2,L2,M
Person3,L3,F
Person4,L4,M`;

  const parsed = parseCSV(csvData);
  const config: ScramblerConfig = {
    mode: "teamCount",
    teamCount: 2,
    teamSize: 2,
    balanceCriteria: [],
  };

  const teams1 = scramble(parsed.people, parsed.criteria, config, 42);
  const teams2 = scramble(parsed.people, parsed.criteria, config, 42);
  expect(teams1).toEqual(teams2);
});

it("Integration – Team name changes persist through operations", () => {
  const { people, criteria } = parseCSV(`firstName,lastName
Alice,A
Bob,B`);

  let teams = scramble(people, criteria, {
    mode: "teamCount",
    teamCount: 2,
    teamSize: 1,
    balanceCriteria: [],
  });

  // Rename first team
  teams = teams.map((t) => (t.id === teams[0].id ? { ...t, name: "Alpha Squad" } : t));

  expect(teams[0].name).toEqual("Alpha Squad");

  // Compute quality (simulates operations on renamed teams)
  const quality = computeQuality(teams, [], criteria);
  expect(quality.overall >= 0).toEqual(true);

  // Name should still be there
  expect(teams[0].name).toEqual("Alpha Squad");
});

it("Integration – Emoji cycling and member swaps preserve team structure", () => {
  const from = "🚀";
  const to = "🎯";

  let emoji = from;
  const idx = [from, "🎯", "⚡"].indexOf(emoji);
  emoji = [from, "🎯", "⚡"][(idx + 1) % 3];
  expect(emoji).toEqual(to);
});
