import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { createPairConstraint } from "../core/constraints.ts";
import type { Participant } from "../types.ts";
import { PairConstraintEditor } from "./PairConstraintEditor.tsx";

const people: Participant[] = [
  { id: "first", displayName: "Alice", criteria: {} },
  { id: "second", displayName: "Bob", criteria: {} },
];

describe("PairConstraintEditor", () => {
  it("clears every rule for the active recipe", async () => {
    const onChange = vi.fn();
    const constraint = createPairConstraint("apart", "first", "second");
    render(<PairConstraintEditor people={people} constraints={[constraint]} semantics="group" onChange={onChange} />);

    await userEvent.click(screen.getByRole("button", { name: "Clear all pair rules" }));
    expect(onChange).toHaveBeenCalledWith([]);
  });
});
