import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StirringTokens, STIR_DURATION_MS, initials } from "./StirringTokens.tsx";

const NAMES = ["Alice MARTIN", "Benjamin DUPONT", "Claire DURAND", "David LEROY", "Emma PETIT", "François MOREAU"];

describe("initials", () => {
  it("takes the first and last word initial", () => {
    expect(initials("Alice MARTIN")).toBe("AM");
    expect(initials("Mary Jane Watson")).toBe("MW");
  });

  it("uses the first two letters of a single-word name", () => {
    expect(initials("Cher")).toBe("CH");
  });

  it("falls back to ? for empty names", () => {
    expect(initials("   ")).toBe("?");
  });
});

describe("StirringTokens live miniature", () => {
  it("renders one token per person, capped at 20 with an overflow token", () => {
    const { container } = render(<StirringTokens reducedMotion names={NAMES} clusterCount={4} />);
    expect(container.querySelectorAll(".stirring-tokens__token")).toHaveLength(6);

    const many = Array.from({ length: 25 }, (_, i) => `Person ${i + 1}`);
    const overflow = render(<StirringTokens reducedMotion names={many} clusterCount={4} />);
    const tokens = overflow.container.querySelectorAll(".stirring-tokens__token");
    expect(tokens).toHaveLength(20);
    expect(tokens[19].textContent).toBe("+6");
    expect(tokens[19].classList.contains("stirring-tokens__token--overflow")).toBe(true);
  });

  it("settles tokens into visible cluster positions under reduced motion", () => {
    const { container } = render(<StirringTokens reducedMotion names={NAMES} clusterCount={2} />);
    const tokens = [...container.querySelectorAll(".stirring-tokens__token")];
    expect(tokens).toHaveLength(6);
    for (const token of tokens) {
      expect(Number(token.getAttribute("opacity"))).toBe(1);
      // Settled tokens are spread out, not piled at the bowl center.
      const match = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(token.getAttribute("transform") ?? "");
      expect(match).not.toBeNull();
      const x = Number(match?.[1]);
      const y = Number(match?.[2]);
      expect(Math.abs(x - 280) + Math.abs(y - 200)).toBeGreaterThan(3);
    }
  });

  it("labels clusters with the scenario noun, and hides labels for one circle", () => {
    const teams = render(<StirringTokens reducedMotion names={NAMES} clusterCount={2} clusterNoun="Table" />);
    const labels = [...teams.container.querySelectorAll(".stirring-tokens__cluster-label")];
    expect(labels.map((l) => l.textContent)).toEqual(["TABLE 1", "TABLE 2"]);

    const circle = render(<StirringTokens reducedMotion names={NAMES} clusterCount={1} />);
    expect(circle.container.querySelectorAll(".stirring-tokens__cluster-label")).toHaveLength(0);
    expect(circle.container.querySelectorAll(".stirring-tokens__cluster-ring")).toHaveLength(1);
  });

  it("clamps clusters to the token count", () => {
    const { container } = render(<StirringTokens reducedMotion names={NAMES.slice(0, 3)} clusterCount={10} />);
    expect(container.querySelectorAll(".stirring-tokens__token")).toHaveLength(3);
  });

  it("starts hidden tokens when motion is allowed (the rAF timeline reveals them)", () => {
    const { container } = render(<StirringTokens reducedMotion={false} names={NAMES} clusterCount={2} />);
    const tokens = [...container.querySelectorAll(".stirring-tokens__token")];
    expect(tokens.every((t) => t.getAttribute("opacity") === "0")).toBe(true);
  });

  it("exposes a stir duration that covers the full timeline", () => {
    expect(STIR_DURATION_MS).toBeGreaterThanOrEqual(1500);
  });
});
