import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { AnyScenarioRun } from "../scenarios/index.ts";
import type { Participant } from "../types.ts";
import { ScenarioResults } from "./ScenarioResults.tsx";

const people: Participant[] = ["Alice", "Bob", "Carol", "Dan"].map((displayName, index) => ({
  id: `person-${index + 1}`,
  displayName,
  criteria: {},
}));

const base = { schemaVersion: 2 as const, seed: 7, constraints: [], participantRevision: 0 };
const handlers = { onRename: vi.fn(), onMoveMember: vi.fn(), onCycleEmoji: vi.fn() };

const runs: Record<string, AnyScenarioRun> = {
  teams: {
    ...base,
    kind: "team-balancing",
    config: { mode: "teamCount", teamCount: 1, teamSize: 2, balanceCriteria: [] },
    result: {
      teams: [{ id: "team-1", name: "Team Alpha", emoji: "A", members: people.slice(0, 2), metrics: [] }],
      quality: { criteria: [], overall: 1 },
    },
  },
  gifts: {
    ...base,
    kind: "secret-santa",
    config: { allowMutual: false },
    result: {
      assignments: [],
      cycles: [
        [people[0], people[1]],
        [people[2], people[3]],
      ],
    },
  },
  coffee: {
    ...base,
    kind: "coffee-roulette",
    config: {},
    result: {
      groups: [
        { id: "pair-1", name: "Pair 1", members: people.slice(0, 2) },
        { id: "trio-1", name: "Trio 1", members: people.slice(0, 3) },
      ],
    },
  },
  introductions: {
    ...base,
    kind: "introduction-chain",
    config: {},
    result: { chain: people.slice(0, 3) },
  },
  seating: {
    ...base,
    kind: "seating-plan",
    config: { mode: "tableCount", tableCount: 1, tableSize: 4, balanceCriteria: [] },
    result: {
      tables: [{ id: "table-1", name: "Table 1", members: people, metrics: [] }],
      quality: { criteria: [], overall: 1 },
    },
  },
  networking: {
    ...base,
    kind: "speed-networking",
    config: { rounds: 1 },
    result: { rounds: [{ id: "round-1", round: 1, pairs: [[people[0], people[1]]], bye: people[2] }] },
  },
};

describe("ScenarioResults", () => {
  it("renders editable team mixing bowls", () => {
    render(<ScenarioResults run={runs.teams} {...handlers} />);
    expect(screen.getByRole("region", { name: "Mixing bowl 1: Team Alpha" })).toBeInTheDocument();
    expect(screen.getByText("Alice")).toBeInTheDocument();
  });

  it("renders directed and closed gift circles", () => {
    render(<ScenarioResults run={runs.gifts} {...handlers} />);
    expect(screen.getByText("Gift circles")).toBeInTheDocument();
    expect(screen.getByText(/Alice gives to Bob/)).toBeInTheDocument();
    expect(screen.getByText(/Bob gives to Alice, closing the circle/)).toBeInTheDocument();
  });

  it("renders pair and trio coffee tickets", () => {
    render(<ScenarioResults run={runs.coffee} {...handlers} />);
    expect(screen.getByText("Coffee tickets")).toBeInTheDocument();
    expect(screen.getByText("Pair", { exact: true })).toBeInTheDocument();
    expect(screen.getByText("Trio", { exact: true })).toBeInTheDocument();
  });

  it("renders a closed introduction stepper", () => {
    render(<ScenarioResults run={runs.introductions} {...handlers} />);
    expect(screen.getByText("Introduction order")).toBeInTheDocument();
    expect(screen.getByText(/Closed loop: Carol introduces Alice/)).toBeInTheDocument();
  });

  it("renders a top-down seating map", () => {
    render(<ScenarioResults run={runs.seating} {...handlers} />);
    expect(screen.getByRole("group", { name: "Table 1 top-down seating map" })).toBeInTheDocument();
    expect(screen.getByText("Dan")).toBeInTheDocument();
  });

  it("renders round pairings and a rotating bye", () => {
    render(<ScenarioResults run={runs.networking} {...handlers} />);
    expect(screen.getByRole("heading", { name: "Round 1" })).toBeInTheDocument();
    expect(screen.getByText(/has a bye this round/)).toHaveTextContent("Carol");
  });
});
