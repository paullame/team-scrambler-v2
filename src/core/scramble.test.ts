import { expect, it } from "vitest";
import { computeMetrics, scramble, TEAM_EMOJIS } from "./scramble.ts";
import type { CriteriaField, Person } from "../types.ts";
import type { ScramblerConfig } from "../scenarios/team-balancing/types.ts";

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

function makePerson(
  displayName: string,
  criteria: Record<string, string> = {},
): Person {
  return { id: crypto.randomUUID(), displayName, criteria };
}

const CRITERIA: CriteriaField[] = [
  { key: "gender", label: "Gender", values: ["female", "male"] },
  { key: "entity", label: "Entity", values: ["HR", "IT", "MKT", "OPS"] },
];

function makeConfig(
  overrides: Partial<ScramblerConfig> = {},
): ScramblerConfig {
  return {
    mode: "teamCount",
    teamCount: 4,
    teamSize: 5,
    balanceCriteria: ["gender", "entity"],
    ...overrides,
  };
}

/** 20 people: 10 female, 10 male; 5 each in HR, IT, MKT, OPS */
const PEOPLE: Person[] = [
  makePerson("Alice", { gender: "female", entity: "HR" }),
  makePerson("Bob", { gender: "male", entity: "HR" }),
  makePerson("Claire", { gender: "female", entity: "IT" }),
  makePerson("David", { gender: "male", entity: "IT" }),
  makePerson("Eva", { gender: "female", entity: "MKT" }),
  makePerson("Frank", { gender: "male", entity: "MKT" }),
  makePerson("Grace", { gender: "female", entity: "OPS" }),
  makePerson("Hugo", { gender: "male", entity: "OPS" }),
  makePerson("Iris", { gender: "female", entity: "HR" }),
  makePerson("Jack", { gender: "male", entity: "HR" }),
  makePerson("Kara", { gender: "female", entity: "IT" }),
  makePerson("Leo", { gender: "male", entity: "IT" }),
  makePerson("Mia", { gender: "female", entity: "MKT" }),
  makePerson("Nick", { gender: "male", entity: "MKT" }),
  makePerson("Olivia", { gender: "female", entity: "OPS" }),
  makePerson("Pete", { gender: "male", entity: "OPS" }),
  makePerson("Quinn", { gender: "female", entity: "HR" }),
  makePerson("Ryan", { gender: "male", entity: "HR" }),
  makePerson("Sara", { gender: "female", entity: "IT" }),
  makePerson("Tom", { gender: "male", entity: "IT" }),
];

// ---------------------------------------------------------------------------
// Basic output shape
// ---------------------------------------------------------------------------

it("scramble – returns empty array for empty input", () => {
  const teams = scramble([], CRITERIA, makeConfig());
  expect(teams.length).toEqual(0);
});

it("scramble – correct number of teams (teamCount mode)", () => {
  const teams = scramble(PEOPLE, CRITERIA, makeConfig({ teamCount: 4 }));
  expect(teams.length).toEqual(4);
});

it("scramble – correct number of teams (teamSize mode)", () => {
  // 20 people / size 5 = 4 teams
  const teams = scramble(
    PEOPLE,
    CRITERIA,
    makeConfig({ mode: "teamSize", teamSize: 5 }),
  );
  expect(teams.length).toEqual(4);
});

it("scramble – teamSize rounds up team count", () => {
  // 20 people / size 6 = ceil(20/6) = 4 teams
  const teams = scramble(
    PEOPLE,
    CRITERIA,
    makeConfig({ mode: "teamSize", teamSize: 6 }),
  );
  expect(teams.length).toEqual(4);
});

it("scramble – every person appears exactly once", () => {
  const teams = scramble(PEOPLE, CRITERIA, makeConfig({ teamCount: 4 }));
  const allMembers = teams.flatMap((t) => t.members);
  const ids = new Set(allMembers.map((p) => p.id));
  expect(allMembers.length).toEqual(PEOPLE.length);
  expect(ids.size).toEqual(PEOPLE.length);
});

it("scramble – no person is duplicated", () => {
  const teams = scramble(PEOPLE, CRITERIA, makeConfig({ teamCount: 3 }));
  const allIds = teams.flatMap((t) => t.members.map((p) => p.id));
  const uniqueIds = new Set(allIds);
  expect(allIds.length).toEqual(uniqueIds.size);
});

// ---------------------------------------------------------------------------
// Team sizing
// ---------------------------------------------------------------------------

it("scramble – teams differ in size by at most 1", () => {
  const teams = scramble(PEOPLE, CRITERIA, makeConfig({ teamCount: 3 }));
  const sizes = teams.map((t) => t.members.length);
  const min = Math.min(...sizes);
  const max = Math.max(...sizes);
  expect(max - min).toBeLessThanOrEqual(1);
});

it("scramble – teamCount capped at people count", () => {
  const small = PEOPLE.slice(0, 3);
  const teams = scramble(small, CRITERIA, makeConfig({ teamCount: 10 }));
  expect(teams.length).toEqual(3);
});

it("scramble – single person produces one team", () => {
  const teams = scramble(
    [PEOPLE[0]],
    CRITERIA,
    makeConfig({ teamCount: 4 }),
  );
  expect(teams.length).toEqual(1);
  expect(teams[0].members.length).toEqual(1);
});

// ---------------------------------------------------------------------------
// Team structure
// ---------------------------------------------------------------------------

it("scramble – each team has a unique id", () => {
  const teams = scramble(PEOPLE, CRITERIA, makeConfig({ teamCount: 4 }));
  const ids = new Set(teams.map((t) => t.id));
  expect(ids.size).toEqual(4);
});

it("scramble – teams are named 'Team 1', 'Team 2', …", () => {
  const teams = scramble(PEOPLE, CRITERIA, makeConfig({ teamCount: 3 }));
  expect(teams.map((t) => t.name)).toEqual(["Team 1", "Team 2", "Team 3"]);
});

// ---------------------------------------------------------------------------
// Metrics
// ---------------------------------------------------------------------------

it("scramble – metrics generated for balanced criteria only", () => {
  const teams = scramble(
    PEOPLE,
    CRITERIA,
    makeConfig({ balanceCriteria: ["gender"] }),
  );
  for (const team of teams) {
    expect(team.metrics.length).toEqual(1);
    expect(team.metrics[0].key).toEqual("gender");
  }
});

it("scramble – metrics cover all balanced criteria", () => {
  const teams = scramble(PEOPLE, CRITERIA, makeConfig());
  for (const team of teams) {
    const keys = team.metrics.map((m) => m.key).sort();
    expect(keys).toEqual(["entity", "gender"]);
  }
});

it("scramble – metrics counts sum to team size", () => {
  const teams = scramble(PEOPLE, CRITERIA, makeConfig({ teamCount: 4 }));
  for (const team of teams) {
    const genderMetric = team.metrics.find((m) => m.key === "gender")!;
    const total = Object.values(genderMetric.counts).reduce((a, b) => a + b, 0);
    expect(total).toEqual(team.members.length);
  }
});

it("scramble – no metrics when balanceCriteria is empty", () => {
  const teams = scramble(
    PEOPLE,
    CRITERIA,
    makeConfig({ balanceCriteria: [] }),
  );
  for (const team of teams) {
    expect(team.metrics).toEqual([]);
  }
});

it("scramble – ratios are present for every count entry", () => {
  const teams = scramble(PEOPLE, CRITERIA, makeConfig({ teamCount: 4 }));
  for (const team of teams) {
    for (const metric of team.metrics) {
      for (const key of Object.keys(metric.counts)) {
        expect(key in metric.ratios).toEqual(true);
      }
    }
  }
});

it("scramble – ratios sum to ≤ 1 per criterion (accounting for missing values)", () => {
  const teams = scramble(PEOPLE, CRITERIA, makeConfig({ teamCount: 4 }));
  for (const team of teams) {
    for (const metric of team.metrics) {
      const total = Object.values(metric.ratios).reduce((a, b) => a + b, 0);
      // Allow tiny floating-point drift; total must be in (0, 1].
      expect(total <= 1.0001).toEqual(true);
      expect(total > 0).toEqual(true);
    }
  }
});

it("scramble – ratio equals count / team size", () => {
  const teams = scramble(PEOPLE, CRITERIA, makeConfig({ teamCount: 4 }));
  for (const team of teams) {
    for (const metric of team.metrics) {
      for (const [val, count] of Object.entries(metric.counts)) {
        const expected = count / team.members.length;
        expect(Math.abs(metric.ratios[val] - expected) < 1e-9).toEqual(true);
      }
    }
  }
});

// ---------------------------------------------------------------------------
// Balance quality
// ---------------------------------------------------------------------------

it("scramble – gender is roughly balanced across 4 teams", () => {
  // 20 people: 10 female, 10 male → expect 2-3 female per team
  const teams = scramble(PEOPLE, CRITERIA, makeConfig({ teamCount: 4 }));
  for (const team of teams) {
    const metric = team.metrics.find((m) => m.key === "gender")!;
    const female = metric.counts["female"] ?? 0;
    expect(female).toBeGreaterThan(0);
    expect(female).toBeLessThanOrEqual(4);
  }
});

it("scramble – total gender counts preserved after scramble", () => {
  const teams = scramble(PEOPLE, CRITERIA, makeConfig({ teamCount: 4 }));
  let totalFemale = 0;
  let totalMale = 0;
  for (const team of teams) {
    const metric = team.metrics.find((m) => m.key === "gender")!;
    totalFemale += metric.counts["female"] ?? 0;
    totalMale += metric.counts["male"] ?? 0;
  }
  expect(totalFemale).toEqual(10);
  expect(totalMale).toEqual(10);
});

// ---------------------------------------------------------------------------
// Deterministic randomness
// ---------------------------------------------------------------------------

it("scramble – the same seed reproduces the same result", () => {
  const r1 = scramble(PEOPLE, CRITERIA, makeConfig({ teamCount: 4 }), 1234);
  const r2 = scramble(PEOPLE, CRITERIA, makeConfig({ teamCount: 4 }), 1234);
  expect(r1).toEqual(r2);
});

// ---------------------------------------------------------------------------
// computeMetrics – direct unit tests
// ---------------------------------------------------------------------------

function makeMember(name: string, criteria: Record<string, string>): Person {
  return { id: crypto.randomUUID(), displayName: name, criteria };
}

it("computeMetrics – counts values per criterion", () => {
  const members: Person[] = [
    makeMember("A", { gender: "female", entity: "HR" }),
    makeMember("B", { gender: "male", entity: "IT" }),
    makeMember("C", { gender: "female", entity: "HR" }),
  ];
  const criteria: CriteriaField[] = [
    { key: "gender", label: "Gender", values: ["female", "male"] },
    { key: "entity", label: "Entity", values: ["HR", "IT"] },
  ];
  const dist = computeMetrics(members, criteria, ["gender", "entity"]);

  expect(dist.length).toEqual(2);
  const genderDist = dist.find((d) => d.key === "gender")!;
  expect(genderDist.counts["female"]).toEqual(2);
  expect(genderDist.counts["male"]).toEqual(1);

  const entityDist = dist.find((d) => d.key === "entity")!;
  expect(entityDist.counts["HR"]).toEqual(2);
  expect(entityDist.counts["IT"]).toEqual(1);
});

it("computeMetrics – ratios equal count / team size", () => {
  const members: Person[] = [
    makeMember("A", { gender: "female" }),
    makeMember("B", { gender: "male" }),
    makeMember("C", { gender: "female" }),
    makeMember("D", { gender: "female" }),
  ];
  const criteria: CriteriaField[] = [{ key: "gender", label: "Gender", values: ["female", "male"] }];
  const [dist] = computeMetrics(members, criteria, ["gender"]);

  expect(Math.abs(dist.ratios["female"] - 3 / 4) < 1e-9).toEqual(true);
  expect(Math.abs(dist.ratios["male"] - 1 / 4) < 1e-9).toEqual(true);
});

it("computeMetrics – only criteria in balanceCriteria are returned", () => {
  const members: Person[] = [
    makeMember("A", { gender: "female", entity: "HR" }),
  ];
  const criteria: CriteriaField[] = [
    { key: "gender", label: "Gender", values: ["female"] },
    { key: "entity", label: "Entity", values: ["HR"] },
  ];
  // Only balance on gender
  const dist = computeMetrics(members, criteria, ["gender"]);
  expect(dist.length).toEqual(1);
  expect(dist[0].key).toEqual("gender");
});

it("computeMetrics – empty members → empty counts and ratios", () => {
  const criteria: CriteriaField[] = [{ key: "gender", label: "Gender", values: ["female", "male"] }];
  const [dist] = computeMetrics([], criteria, ["gender"]);
  expect(Object.keys(dist.counts).length).toEqual(0);
  expect(Object.keys(dist.ratios).length).toEqual(0);
});

it("computeMetrics – criterion key absent from balanceCriteria is silently excluded", () => {
  const members: Person[] = [makeMember("A", { gender: "female", entity: "HR" })];
  const criteria: CriteriaField[] = [
    { key: "gender", label: "Gender", values: [] },
    { key: "entity", label: "Entity", values: [] },
  ];
  // balanceCriteria contains a key not in criteria — should just be ignored
  const dist = computeMetrics(members, criteria, ["gender", "nonexistent"]);
  expect(dist.length).toEqual(1);
  expect(dist[0].key).toEqual("gender");
});

it("computeMetrics – members with empty-string criteria value are not counted", () => {
  const members: Person[] = [
    makeMember("A", { gender: "" }),
    makeMember("B", { gender: "female" }),
  ];
  const criteria: CriteriaField[] = [{ key: "gender", label: "Gender", values: ["female"] }];
  const [dist] = computeMetrics(members, criteria, ["gender"]);
  // Empty string should be skipped
  expect(Object.keys(dist.counts).length).toEqual(1);
  expect(dist.counts["female"]).toEqual(1);
});

it("computeMetrics – returns key and label from criterion definition", () => {
  const members: Person[] = [makeMember("A", { gender: "female" })];
  const criteria: CriteriaField[] = [{ key: "gender", label: "Genre", values: [] }];
  const [dist] = computeMetrics(members, criteria, ["gender"]);
  expect(dist.key).toEqual("gender");
  expect(dist.label).toEqual("Genre");
});

it("computeMetrics – empty balanceCriteria returns empty array", () => {
  const members: Person[] = [makeMember("A", { gender: "female" })];
  const criteria: CriteriaField[] = [{ key: "gender", label: "Gender", values: [] }];
  const dist = computeMetrics(members, criteria, []);
  expect(dist).toEqual([]);
});

// ---------------------------------------------------------------------------
// scramble – TEAM_EMOJIS cycling
// ---------------------------------------------------------------------------

it("scramble – emoji index wraps around when there are more than 20 teams", () => {
  // Need 21+ people to create 21 teams
  const people: Person[] = Array.from({ length: 21 }, (_, i) => makeMember(`P${i}`, {}));
  const teams = scramble(people, [], makeConfig({ mode: "teamCount", teamCount: 21 }));
  expect(teams.length).toEqual(21);
  // Team 21 (index 20) should wrap to TEAM_EMOJIS[20 % 20] = TEAM_EMOJIS[0]
  expect(teams[20].emoji).toEqual(TEAM_EMOJIS[0]);
  // Team 1 (index 0) and Team 21 (index 20) share the same emoji (wrap-around)
  expect(teams[0].emoji).toEqual(teams[20].emoji);
});

// ---------------------------------------------------------------------------
// scramble – greedy algorithm correctness
// ---------------------------------------------------------------------------

it("scramble – greedy produces perfectly balanced gender split for ideal population", () => {
  // 8 people: 4 female, 4 male → 2 teams of 4 → each team should get exactly 2F+2M
  const people: Person[] = [
    makeMember("F1", { gender: "female" }),
    makeMember("F2", { gender: "female" }),
    makeMember("F3", { gender: "female" }),
    makeMember("F4", { gender: "female" }),
    makeMember("M1", { gender: "male" }),
    makeMember("M2", { gender: "male" }),
    makeMember("M3", { gender: "male" }),
    makeMember("M4", { gender: "male" }),
  ];
  const criteria: CriteriaField[] = [{ key: "gender", label: "Gender", values: ["female", "male"] }];
  const config: ScramblerConfig = { mode: "teamCount", teamCount: 2, teamSize: 4, balanceCriteria: ["gender"] };

  // Run multiple times to account for random shuffle — greedy should always balance perfectly
  let alwaysPerfect = true;
  for (let trial = 0; trial < 20; trial++) {
    const teams = scramble(people, criteria, config);
    for (const team of teams) {
      const metric = team.metrics.find((m) => m.key === "gender")!;
      if (metric.counts["female"] !== 2 || metric.counts["male"] !== 2) {
        alwaysPerfect = false;
        break;
      }
    }
    if (!alwaysPerfect) break;
  }
  expect(alwaysPerfect).toEqual(true);
});

it("scramble – greedy assigns person with absent criterion without throwing", () => {
  // Person missing a balance criterion key — should assign to a team without error
  const people: Person[] = [
    makeMember("A", { gender: "female" }),
    makeMember("B", {}), // missing gender
    makeMember("C", { gender: "male" }),
    makeMember("D", {}), // missing gender
  ];
  const criteria: CriteriaField[] = [{ key: "gender", label: "Gender", values: ["female", "male"] }];
  const config: ScramblerConfig = { mode: "teamCount", teamCount: 2, teamSize: 2, balanceCriteria: ["gender"] };
  const teams = scramble(people, criteria, config);
  const allMembers = teams.flatMap((t) => t.members);
  expect(allMembers.length).toEqual(4);
});

it("scramble – teams have correct names when many teams created", () => {
  const people: Person[] = Array.from({ length: 5 }, (_, i) => makeMember(`P${i}`, {}));
  const teams = scramble(people, [], makeConfig({ mode: "teamCount", teamCount: 5 }));
  expect(teams.map((t) => t.name)).toEqual(["Team 1", "Team 2", "Team 3", "Team 4", "Team 5"]);
});

it("scramble – two-criteria balance preserves all global counts", () => {
  // 12 people: 6F/6M, 4 per entity (ENG/HR/MKT) → 3 teams of 4
  const people: Person[] = [
    makeMember("F-ENG-1", { gender: "female", entity: "ENG" }),
    makeMember("F-ENG-2", { gender: "female", entity: "ENG" }),
    makeMember("F-HR-1", { gender: "female", entity: "HR" }),
    makeMember("F-HR-2", { gender: "female", entity: "HR" }),
    makeMember("F-MKT-1", { gender: "female", entity: "MKT" }),
    makeMember("F-MKT-2", { gender: "female", entity: "MKT" }),
    makeMember("M-ENG-1", { gender: "male", entity: "ENG" }),
    makeMember("M-ENG-2", { gender: "male", entity: "ENG" }),
    makeMember("M-HR-1", { gender: "male", entity: "HR" }),
    makeMember("M-HR-2", { gender: "male", entity: "HR" }),
    makeMember("M-MKT-1", { gender: "male", entity: "MKT" }),
    makeMember("M-MKT-2", { gender: "male", entity: "MKT" }),
  ];
  const criteria: CriteriaField[] = [
    { key: "gender", label: "Gender", values: ["female", "male"] },
    { key: "entity", label: "Entity", values: ["ENG", "HR", "MKT"] },
  ];
  const config: ScramblerConfig = { mode: "teamCount", teamCount: 3, teamSize: 4, balanceCriteria: ["gender", "entity"] };
  const teams = scramble(people, criteria, config);

  // Total counts must be preserved
  const totalFemale = teams.flatMap((t) => t.members).filter((p) => p.criteria["gender"] === "female").length;
  const totalMale = teams.flatMap((t) => t.members).filter((p) => p.criteria["gender"] === "male").length;
  expect(totalFemale).toEqual(6);
  expect(totalMale).toEqual(6);

  // Each team metrics must be defined for both criteria
  for (const team of teams) {
    const keys = team.metrics.map((m) => m.key).sort();
    expect(keys).toEqual(["entity", "gender"]);
  }
});

// ---------------------------------------------------------------------------
// computeMetrics – createTestTeam integration
// ---------------------------------------------------------------------------

it("computeMetrics – createTestTeam with pre-set members", () => {
  const members: Person[] = [
    makeMember("A", { level: "senior" }),
    makeMember("B", { level: "junior" }),
    makeMember("C", { level: "senior" }),
  ];
  const criteria: CriteriaField[] = [{ key: "level", label: "Level", values: ["senior", "junior"] }];
  const dist = computeMetrics(members, criteria, ["level"]);
  expect(dist[0].counts["senior"]).toEqual(2);
  expect(dist[0].counts["junior"]).toEqual(1);
});
