import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StirringPot } from "./StirringPot.tsx";

let observerCallback: IntersectionObserverCallback | undefined;
let animateMock: ReturnType<typeof vi.fn>;
let animation: { pause: ReturnType<typeof vi.fn>; play: ReturnType<typeof vi.fn>; cancel: ReturnType<typeof vi.fn> };
let observeMock: ReturnType<typeof vi.fn>;
let disconnectMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  observerCallback = undefined;
  animation = { pause: vi.fn(), play: vi.fn(), cancel: vi.fn() };
  animateMock = vi.fn(() => animation);
  observeMock = vi.fn();
  disconnectMock = vi.fn();
  Object.defineProperty(SVGGElement.prototype, "animate", { configurable: true, value: animateMock });
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: IntersectionObserverCallback) {
        observerCallback = callback;
      }
      observe = observeMock;
      disconnect = disconnectMock;
    },
  );
});

afterEach(() => {
  Reflect.deleteProperty(SVGGElement.prototype, "animate");
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function setIntersecting(isIntersecting: boolean) {
  act(() => {
    if (!observerCallback) throw new Error("IntersectionObserver was not constructed");
    observerCallback([{ isIntersecting } as IntersectionObserverEntry], {} as IntersectionObserver);
  });
}

describe("StirringPot", () => {
  it("uses one linear 360-degree loop and pauses offscreen or when hidden", () => {
    const { unmount } = render(<StirringPot reducedMotion={false} />);
    expect(animateMock).toHaveBeenCalledWith([{ transform: "rotate(-28deg)" }, { transform: "rotate(332deg)" }], {
      duration: 1000,
      easing: "linear",
      iterations: Number.POSITIVE_INFINITY,
    });
    expect(observeMock).toHaveBeenCalled();
    animation.pause.mockClear();
    animation.play.mockClear();

    setIntersecting(true);
    expect(animation.play).toHaveBeenCalledTimes(1);

    setIntersecting(false);
    expect(animation.pause).toHaveBeenCalledTimes(1);

    setIntersecting(true);
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    expect(animation.pause).toHaveBeenCalledTimes(2);

    unmount();
    expect(disconnectMock).toHaveBeenCalled();
    expect(animation.cancel).toHaveBeenCalled();
  });

  it("keeps a static, informative status for reduced motion", () => {
    render(<StirringPot reducedMotion />);
    expect(screen.getByText("Mixing your recipe…")).toBeInTheDocument();
    expect(screen.getByText("Applying your settings and hard rules.")).toBeInTheDocument();
    expect(animateMock).not.toHaveBeenCalled();
  });
});
