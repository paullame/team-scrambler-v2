import { describe, expect, it } from "vitest";
import { createPairConstraint } from "./constraints.ts";
import { validateGroupingConstraints } from "./partition.ts";
import { createTestPerson } from "./testHelpers.ts";

const alex = createTestPerson({ id: "p-alex", displayName: "Alex" });
const sam = createTestPerson({ id: "p-sam", displayName: "Sam" });
const jo = createTestPerson({ id: "p-jo", displayName: "Jo" });

describe("validateGroupingConstraints", () => {
  it("names both people and the remedy when an apart rule is violated", () => {
    const constraints = [createPairConstraint("apart", alex.id, sam.id)];
    const errors = validateGroupingConstraints(constraints, [[alex, sam], [jo]]);
    expect(errors).toEqual(["Alex and Sam must be in different groups — move one to another group or remove the rule."]);
  });

  it("names both people and the remedy when a together rule is violated", () => {
    const constraints = [createPairConstraint("together", alex.id, sam.id)];
    const errors = validateGroupingConstraints(constraints, [[alex, jo], [sam]]);
    expect(errors).toEqual(["Alex and Sam must be in the same group — move them back together or remove the rule."]);
  });

  it("returns no errors when every rule is satisfied", () => {
    const constraints = [createPairConstraint("apart", alex.id, sam.id), createPairConstraint("together", alex.id, jo.id)];
    expect(validateGroupingConstraints(constraints, [[alex, jo], [sam]])).toEqual([]);
  });

  it("skips rules referencing someone outside the groups", () => {
    const constraints = [createPairConstraint("apart", alex.id, "p-gone")];
    expect(validateGroupingConstraints(constraints, [[alex, sam]])).toEqual([]);
  });

  it("deduplicates identical violations", () => {
    const constraints = [createPairConstraint("apart", alex.id, sam.id), createPairConstraint("apart", alex.id, sam.id)];
    const errors = validateGroupingConstraints(constraints, [[alex, sam]]);
    expect(errors).toHaveLength(1);
  });
});
