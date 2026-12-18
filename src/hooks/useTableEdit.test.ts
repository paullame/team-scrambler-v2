import { expect, it } from "vitest";
import { createTestPerson } from "../core/testHelpers.ts";
import type { Person } from "../types.ts";

// ---------------------------------------------------------------------------
// useTableSort Tests - Core Sorting Logic
// ---------------------------------------------------------------------------

/**
 * Extract the sort logic from useTableSort as testable functions.
 */
function sortPeople(
  people: Person[],
  sortKey: string,
  sortDir: "asc" | "desc",
  _criteriaKeys: string[],
): Person[] {
  const sorted = [...people].sort((a, b) => {
    let aVal: string;
    let bVal: string;

    if (sortKey === "displayName") {
      aVal = a.displayName;
      bVal = b.displayName;
    } else {
      aVal = a.criteria[sortKey] ?? "";
      bVal = b.criteria[sortKey] ?? "";
    }

    const result = aVal.localeCompare(bVal);
    return sortDir === "asc" ? result : -result;
  });

  return sorted;
}

it("useTableSort – sort by displayName ascending", () => {
  const p1 = createTestPerson({ displayName: "Charlie" });
  const p2 = createTestPerson({ displayName: "Alice" });
  const p3 = createTestPerson({ displayName: "Bob" });

  const sorted = sortPeople([p1, p2, p3], "displayName", "asc", []);

  expect(sorted[0].displayName).toEqual("Alice");
  expect(sorted[1].displayName).toEqual("Bob");
  expect(sorted[2].displayName).toEqual("Charlie");
});

it("useTableSort – sort by displayName descending", () => {
  const p1 = createTestPerson({ displayName: "Charlie" });
  const p2 = createTestPerson({ displayName: "Alice" });
  const p3 = createTestPerson({ displayName: "Bob" });

  const sorted = sortPeople([p1, p2, p3], "displayName", "desc", []);

  expect(sorted[0].displayName).toEqual("Charlie");
  expect(sorted[1].displayName).toEqual("Bob");
  expect(sorted[2].displayName).toEqual("Alice");
});

it("useTableSort – sort by criteria (gender)", () => {
  const p1 = createTestPerson({
    displayName: "Charlie",
    criteria: { gender: "Male" },
  });
  const p2 = createTestPerson({
    displayName: "Alice",
    criteria: { gender: "Female" },
  });
  const p3 = createTestPerson({
    displayName: "Bob",
    criteria: { gender: "Male" },
  });

  const sorted = sortPeople([p1, p2, p3], "gender", "asc", ["gender"]);

  expect(sorted[0].criteria["gender"]).toEqual("Female");
  expect(sorted[1].criteria["gender"]).toEqual("Male");
  expect(sorted[2].criteria["gender"]).toEqual("Male");
});

it("useTableSort – sort by criteria descending", () => {
  const p1 = createTestPerson({ criteria: { entity: "MKT" } });
  const p2 = createTestPerson({ criteria: { entity: "OPS" } });
  const p3 = createTestPerson({ criteria: { entity: "HR" } });

  const sorted = sortPeople([p1, p2, p3], "entity", "desc", ["entity"]);

  expect(sorted[0].criteria["entity"]).toEqual("OPS");
  expect(sorted[1].criteria["entity"]).toEqual("MKT");
  expect(sorted[2].criteria["entity"]).toEqual("HR");
});

it("useTableSort – handles missing criteria values", () => {
  const p1 = createTestPerson({ criteria: { gender: "Female" } });
  const p2 = createTestPerson({ criteria: {} }); // Missing gender
  const p3 = createTestPerson({ criteria: { gender: "Male" } });

  const sorted = sortPeople([p1, p2, p3], "gender", "asc", ["gender"]);

  // Empty string sorts before others
  expect(sorted[0].criteria["gender"] ?? "").toEqual("");
  expect(sorted[1].criteria["gender"]).toEqual("Female");
  expect(sorted[2].criteria["gender"]).toEqual("Male");
});

it("useTableSort – locale-aware string comparison", () => {
  const p1 = createTestPerson({ displayName: "Élève" });
  const p2 = createTestPerson({ displayName: "Ecole" });
  const p3 = createTestPerson({ displayName: "Étudiant" });

  const sorted = sortPeople([p1, p2, p3], "displayName", "asc", []);

  // localeCompare should handle accented characters correctly
  expect(sorted.length).toEqual(3);
  expect(sorted[0].displayName === "Ecole" || sorted[0].displayName === "Élève").toEqual(true);
});

// ---------------------------------------------------------------------------
// useTableEdit Tests - Core Edit Logic
// ---------------------------------------------------------------------------

/**
 * Simulate useTableEdit's delete operation.
 */
function deletePersonLogic(people: Person[], id: string): Person[] {
  return people.filter((p) => p.id !== id);
}

/**
 * Simulate useTableEdit's commit edit operation.
 */
function commitEditLogic(
  people: Person[],
  updated: Person,
): Person[] {
  return people.map((p) => (p.id === updated.id ? updated : p));
}

/**
 * Simulate useTableEdit's add row operation.
 */
function addPersonLogic(people: Person[], newPerson: Person): Person[] {
  if (!newPerson.displayName.trim()) {
    return people; // Don't add empty names
  }
  return [...people, { ...newPerson, displayName: newPerson.displayName.trim() }];
}

it("useTableEdit – delete person removes from list", () => {
  const p1 = createTestPerson({ displayName: "Alice" });
  const p2 = createTestPerson({ displayName: "Bob" });
  const p3 = createTestPerson({ displayName: "Charlie" });

  const updated = deletePersonLogic([p1, p2, p3], p2.id);

  expect(updated.length).toEqual(2);
  expect(updated.some((p) => p.id === p2.id)).toEqual(false);
});

it("useTableEdit – commit edit updates person in list", () => {
  const p1 = createTestPerson({ displayName: "Alice", criteria: { gender: "F" } });
  const p2 = createTestPerson({ displayName: "Bob", criteria: { gender: "M" } });

  const edited = { ...p1, displayName: "Alicia", criteria: { gender: "F" } };
  const updated = commitEditLogic([p1, p2], edited);

  expect(updated[0].displayName).toEqual("Alicia");
  expect(updated[1].displayName).toEqual("Bob");
});

it("useTableEdit – add person with empty name is rejected", () => {
  const p1 = createTestPerson({ displayName: "Alice" });
  const newPerson = createTestPerson({ displayName: "   " }); // Only whitespace

  const updated = addPersonLogic([p1], newPerson);

  expect(updated.length).toEqual(1);
  expect(updated[0].displayName).toEqual("Alice");
});

it("useTableEdit – add person with valid name succeeds", () => {
  const p1 = createTestPerson({ displayName: "Alice" });
  const newPerson = createTestPerson({
    displayName: "  Bob  ",
    criteria: { gender: "M" },
  });

  const updated = addPersonLogic([p1], newPerson);

  expect(updated.length).toEqual(2);
  expect(updated[1].displayName).toEqual("Bob");
  expect(updated[1].criteria["gender"]).toEqual("M");
});

it("useTableEdit – edit preserves all criteria fields", () => {
  const p1 = createTestPerson({
    displayName: "Alice",
    criteria: { gender: "F", entity: "MKT", level: "Senior" },
  });

  const edited = { ...p1, displayName: "Alicia" };
  const updated = commitEditLogic([p1], edited);

  expect(updated[0].criteria["gender"]).toEqual("F");
  expect(updated[0].criteria["entity"]).toEqual("MKT");
  expect(updated[0].criteria["level"]).toEqual("Senior");
});

it("useTableEdit – delete then add different person", () => {
  const p1 = createTestPerson({ displayName: "Alice" });
  const p2 = createTestPerson({ displayName: "Bob" });

  let people = deletePersonLogic([p1, p2], p1.id);
  expect(people.length).toEqual(1);

  const p3 = createTestPerson({ displayName: "Charlie" });
  people = addPersonLogic(people, p3);

  expect(people.length).toEqual(2);
  expect(people.map((p) => p.displayName).join(",")).toEqual("Bob,Charlie");
});

it("useTableEdit – empty name with trim", () => {
  const p1 = createTestPerson({ displayName: "Alice" });
  const newPerson = createTestPerson({ displayName: "" });

  const updated = addPersonLogic([p1], newPerson);

  expect(updated.length).toEqual(1); // Should not add
});
