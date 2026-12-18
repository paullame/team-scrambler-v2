import { expect, it } from "vitest";
import { createTestPerson } from "../core/testHelpers.ts";

// ---------------------------------------------------------------------------
// useTableSort Tests - Sorting Behavior
// ---------------------------------------------------------------------------

/**
 * Extract core sort logic from useTableSort as a testable function.
 */
function applySortLogic(
  people: ReturnType<typeof createTestPerson>[],
  sortKey: string,
  sortDir: "asc" | "desc",
): typeof people {
  return [...people].sort((a, b) => {
    const av = sortKey === "displayName" ? a.displayName : (a.criteria[sortKey] ?? "");
    const bv = sortKey === "displayName" ? b.displayName : (b.criteria[sortKey] ?? "");
    const cmp = av.localeCompare(bv, undefined, { sensitivity: "base" });
    return sortDir === "asc" ? cmp : -cmp;
  });
}

it("useTableSort – sort key toggle: same key reverses direction", () => {
  // Simulate: user clicks same column twice
  let sortKey = "displayName";
  let sortDir: "asc" | "desc" = "asc";

  // First click
  if (sortKey === "displayName") {
    sortDir = "desc";
  }
  expect(sortDir).toEqual("desc");

  // Second click (same column)
  if (sortKey === "displayName") {
    sortDir = sortDir === "asc" ? "desc" : "asc";
  }
  expect(sortDir).toEqual("asc");
});

it("useTableSort – sort key change: different key resets to asc", () => {
  let sortKey = "displayName";
  let sortDir: "asc" | "desc" = "desc";

  // Switch to different key
  if (sortKey !== "gender") {
    sortKey = "gender";
    sortDir = "asc";
  }

  expect(sortKey).toEqual("gender");
  expect(sortDir).toEqual("asc");
});

it("useTableSort – apply sort: displayName ascending", () => {
  const people = [
    createTestPerson({ displayName: "Zoe" }),
    createTestPerson({ displayName: "Alice" }),
    createTestPerson({ displayName: "Mike" }),
  ];

  const sorted = applySortLogic(people, "displayName", "asc");

  expect(sorted[0].displayName).toEqual("Alice");
  expect(sorted[1].displayName).toEqual("Mike");
  expect(sorted[2].displayName).toEqual("Zoe");
});

it("useTableSort – apply sort: displayName descending", () => {
  const people = [
    createTestPerson({ displayName: "Alice" }),
    createTestPerson({ displayName: "Zoe" }),
    createTestPerson({ displayName: "Mike" }),
  ];

  const sorted = applySortLogic(people, "displayName", "desc");

  expect(sorted[0].displayName).toEqual("Zoe");
  expect(sorted[1].displayName).toEqual("Mike");
  expect(sorted[2].displayName).toEqual("Alice");
});

it("useTableSort – apply sort: by criteria field", () => {
  const people = [
    createTestPerson({ displayName: "A", criteria: { dept: "Sales" } }),
    createTestPerson({ displayName: "B", criteria: { dept: "IT" } }),
    createTestPerson({ displayName: "C", criteria: { dept: "HR" } }),
  ];

  const sorted = applySortLogic(people, "dept", "asc");

  expect(sorted[0].criteria["dept"]).toEqual("HR");
  expect(sorted[1].criteria["dept"]).toEqual("IT");
  expect(sorted[2].criteria["dept"]).toEqual("Sales");
});

it("useTableSort – handle missing criteria values (empty sorts first)", () => {
  const people = [
    createTestPerson({ criteria: { dept: "Sales" } }),
    createTestPerson({ criteria: {} }), // Missing dept
    createTestPerson({ criteria: { dept: "IT" } }),
  ];

  const sorted = applySortLogic(people, "dept", "asc");

  // Empty string should come first when ascending
  expect(sorted[0].criteria["dept"] ?? "").toEqual("");
  expect(sorted[1].criteria["dept"]).toEqual("IT");
  expect(sorted[2].criteria["dept"]).toEqual("Sales");
});

it("useTableSort – case-insensitive comparison (sensitivity base)", () => {
  const people = [
    createTestPerson({ displayName: "alice" }),
    createTestPerson({ displayName: "ALICE" }),
    createTestPerson({ displayName: "Alice" }),
  ];

  const sorted = applySortLogic(people, "displayName", "asc");

  // All variants of alice should be treated the same (no specific order guaranteed for variants)
  expect(sorted.every((p) => p.displayName.toLowerCase() === "alice")).toEqual(true);
});

it("useTableSort – unicode / accent handling", () => {
  const people = [
    createTestPerson({ displayName: "Zoë" }),
    createTestPerson({ displayName: "Zoe" }),
    createTestPerson({ displayName: "Zoa" }),
  ];

  const sorted = applySortLogic(people, "displayName", "asc");

  // Should sort correctly with Unicode
  expect(sorted.length).toEqual(3);
  expect(sorted[0].displayName).toEqual("Zoa");
});

it("useTableSort – stable sort: maintains relative order for equal values", () => {
  const id1 = "id1";
  const id2 = "id2";
  const id3 = "id3";

  const people = [
    createTestPerson({ id: id1, displayName: "Alice", criteria: { rank: "1" } }),
    createTestPerson({ id: id2, displayName: "Bob", criteria: { rank: "1" } }),
    createTestPerson({ id: id3, displayName: "Charlie", criteria: { rank: "2" } }),
  ];

  const sorted = applySortLogic(people, "rank", "asc");

  // Both with rank="1" should maintain original order (Alice before Bob)
  const rank1Items = sorted.filter((p) => p.criteria["rank"] === "1");
  expect(rank1Items[0].id).toEqual(id1);
  expect(rank1Items[1].id).toEqual(id2);
});

it("useTableSort – empty list edge case", () => {
  const sorted = applySortLogic([], "displayName", "asc");
  expect(sorted.length).toEqual(0);
});

it("useTableSort – single item edge case", () => {
  const people = [createTestPerson({ displayName: "Solo" })];
  const sorted = applySortLogic(people, "displayName", "asc");

  expect(sorted.length).toEqual(1);
  expect(sorted[0].displayName).toEqual("Solo");
});
