import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StirringPot, STIR_DURATION_MS } from "./StirringPot.tsx";

describe("StirringPot live miniature", () => {
  it("renders one dot per person, capped at 24", () => {
    const { container } = render(<StirringPot reducedMotion peopleCount={10} clusterCount={4} />);
    expect(container.querySelectorAll(".stirring-pot__dot")).toHaveLength(10);

    const many = render(<StirringPot reducedMotion peopleCount={100} clusterCount={4} />);
    expect(many.container.querySelectorAll(".stirring-pot__dot")).toHaveLength(24);
  });

  it("settles dots into visible cluster positions under reduced motion", () => {
    const { container } = render(<StirringPot reducedMotion peopleCount={8} clusterCount={2} />);
    const dots = [...container.querySelectorAll(".stirring-pot__dot")];
    expect(dots).toHaveLength(8);
    for (const dot of dots) {
      expect(Number(dot.getAttribute("opacity"))).toBe(1);
      // Settled dots are spread out, not piled at the pot center.
      const cx = Number(dot.getAttribute("cx"));
      const cy = Number(dot.getAttribute("cy"));
      expect(Math.abs(cx - 130) + Math.abs(cy - 82)).toBeGreaterThan(3);
    }
  });

  it("clamps clusters to the dot count", () => {
    const { container } = render(<StirringPot reducedMotion peopleCount={3} clusterCount={10} />);
    expect(container.querySelectorAll(".stirring-pot__dot")).toHaveLength(3);
  });

  it("starts hidden dots when motion is allowed (the rAF timeline reveals them)", () => {
    const { container } = render(<StirringPot reducedMotion={false} peopleCount={6} clusterCount={2} />);
    const dots = [...container.querySelectorAll(".stirring-pot__dot")];
    expect(dots.every((d) => d.getAttribute("opacity") === "0")).toBe(true);
  });

  it("exposes a stir duration that covers the full timeline", () => {
    expect(STIR_DURATION_MS).toBeGreaterThanOrEqual(1500);
  });
});
