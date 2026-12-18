import { expect, it } from "vitest";
import { createBalancedTestPopulation, createTestCriteriaField, createTestPerson, createTestTeam } from "../core/testHelpers.ts";
import { createTeamsCsv } from "../core/csvExport.ts";

// ---------------------------------------------------------------------------
// CSV Export Tests
// ---------------------------------------------------------------------------

it("useExport – CSV: basic export with headers and data", () => {
  const person1 = createTestPerson({
    displayName: "Alice Martin",
    criteria: { gender: "Female", entity: "MKT" },
  });
  const person2 = createTestPerson({
    displayName: "Bob Dupont",
    criteria: { gender: "Male", entity: "OPS" },
  });

  const team = createTestTeam({
    name: "Team A",
    members: [person1, person2],
  });

  const criteria = [
    createTestCriteriaField({ key: "gender", label: "Gender", values: ["Female", "Male"] }),
    createTestCriteriaField({ key: "entity", label: "Entity", values: ["MKT", "OPS"] }),
  ];

  const csv = createTeamsCsv([team], criteria);

  // Should contain header
  expect(csv.includes('"name","gender","entity","team"')).toEqual(true);

  // Should contain escaped data
  expect(csv.includes('"Alice Martin"')).toEqual(true);
  expect(csv.includes('"Bob Dupont"')).toEqual(true);
  expect(csv.includes('"Team A"')).toEqual(true);
});

it("useExport – CSV: escapes quotes in names correctly", () => {
  const person = createTestPerson({
    displayName: 'John "Johnny" Doe',
    criteria: { entity: "IT" },
  });

  const team = createTestTeam({
    name: "Team X",
    members: [person],
  });

  const criteria = [
    createTestCriteriaField({ key: "entity", label: "Entity", values: ["IT"] }),
  ];

  const csv = createTeamsCsv([team], criteria);

  // Quotes should be doubled: "Johnny" becomes ""Johnny""
  expect(csv.includes('"John ""Johnny"" Doe"')).toEqual(true);
});

it("useExport – CSV: handles missing criteria values", () => {
  const person = createTestPerson({
    displayName: "Alice",
    criteria: { gender: "Female" },
    // Missing 'entity' criterion
  });

  const team = createTestTeam({
    name: "Team 1",
    members: [person],
  });

  const criteria = [
    createTestCriteriaField({ key: "gender", label: "Gender", values: ["Female"] }),
    createTestCriteriaField({ key: "entity", label: "Entity", values: [] }),
  ];

  const csv = createTeamsCsv([team], criteria);

  // Missing value should be empty in CSV
  const lines = csv.split("\n");
  const dataLine = lines[1];
  expect(dataLine.includes('""')).toEqual(true); // Empty cell for missing entity
});

it("useExport – CSV: multiple teams with correct distribution", () => {
  const person1 = createTestPerson({ displayName: "Alice", criteria: {} });
  const person2 = createTestPerson({ displayName: "Bob", criteria: {} });
  const person3 = createTestPerson({ displayName: "Charlie", criteria: {} });

  const team1 = createTestTeam({
    name: "Team A",
    members: [person1, person2],
  });
  const team2 = createTestTeam({
    name: "Team B",
    members: [person3],
  });

  const csv = createTeamsCsv([team1, team2], []);

  // All people should be present
  expect(csv.includes('"Alice"')).toEqual(true);
  expect(csv.includes('"Bob"')).toEqual(true);
  expect(csv.includes('"Charlie"')).toEqual(true);

  // Team assignments should be correct
  const lines = csv.split("\n");
  expect(lines.length).toEqual(4); // header + 3 people
});

it("useExport – CSV: column order matches (name, criteria..., team)", () => {
  const person = createTestPerson({
    displayName: "Test",
    criteria: { gender: "M", entity: "IT", dept: "Dev" },
  });

  const team = createTestTeam({
    name: "TeamX",
    members: [person],
  });

  const criteria = [
    createTestCriteriaField({ key: "gender", label: "Gender", values: [] }),
    createTestCriteriaField({ key: "entity", label: "Entity", values: [] }),
    createTestCriteriaField({ key: "dept", label: "Department", values: [] }),
  ];

  const csv = createTeamsCsv([team], criteria);
  const lines = csv.split("\n");
  const header = lines[0];

  // Header should be in order: name, gender, entity, dept, team
  const expected = '"name","gender","entity","dept","team"';
  expect(header).toEqual(expected);
});

it("useExport – CSV: empty teams list produces header only", () => {
  const criteria = [
    createTestCriteriaField({ key: "gender", label: "Gender", values: [] }),
  ];

  const csv = createTeamsCsv([], criteria);
  const lines = csv.split("\n");

  // Should have header with no data rows
  expect(lines.length).toEqual(1);
  expect(lines[0]).toEqual('"name","gender","team"');
});

it("useExport – CSV: special characters in names handled correctly", () => {
  const person = createTestPerson({
    displayName: "José García, Jr.",
    criteria: { entity: "MKT" },
  });

  const team = createTestTeam({
    name: "Team Europa",
    members: [person],
  });

  const criteria = [
    createTestCriteriaField({ key: "entity", label: "Entity", values: [] }),
  ];

  const csv = createTeamsCsv([team], criteria);

  // Special chars should be preserved
  expect(csv.includes("José García, Jr.")).toEqual(true);
});

it("useExport – CSV: balanced population export", () => {
  const { people, criteria } = createBalancedTestPopulation(8);

  const team1 = createTestTeam({
    name: "Alpha",
    members: people.slice(0, 4),
  });
  const team2 = createTestTeam({
    name: "Beta",
    members: people.slice(4, 8),
  });

  const csv = createTeamsCsv([team1, team2], criteria);
  const lines = csv.split("\n");

  // Header + 8 people
  expect(lines.length).toEqual(9);

  // All criteria should be in header
  expect(csv.includes('"gender"')).toEqual(true);
  expect(csv.includes('"entity"')).toEqual(true);
});

it("useExport – CSV: neutralizes spreadsheet formulas", () => {
  const person = createTestPerson({ displayName: '=HYPERLINK("https://example.test")', criteria: { note: "+1" } });
  const team = createTestTeam({ name: "@command", members: [person] });
  const criteria = [createTestCriteriaField({ key: "note", label: "Note", values: [] })];
  const csv = createTeamsCsv([team], criteria);
  expect(csv.includes("'=HYPERLINK")).toEqual(true);
  expect(csv.includes("'+1")).toEqual(true);
  expect(csv.includes("'@command")).toEqual(true);
});
