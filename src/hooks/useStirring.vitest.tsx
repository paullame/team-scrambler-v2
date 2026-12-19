import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useStirring } from "./useStirring.ts";

let frames: Map<number, FrameRequestCallback>;
let nextFrameId: number;
let now: number;
let cancelAnimationFrameMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.useFakeTimers();
  frames = new Map();
  nextFrameId = 0;
  now = 0;
  vi.spyOn(performance, "now").mockImplementation(() => now);
  vi.stubGlobal(
    "requestAnimationFrame",
    vi.fn((callback: FrameRequestCallback) => {
      const id = ++nextFrameId;
      frames.set(id, callback);
      return id;
    }),
  );
  cancelAnimationFrameMock = vi.fn((id: number) => frames.delete(id));
  vi.stubGlobal("cancelAnimationFrame", cancelAnimationFrameMock);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function flushAnimationFrame() {
  const pending = [...frames.values()];
  frames.clear();
  for (const callback of pending) callback(now);
}

describe("useStirring", () => {
  it("paints before solving and keeps the result hidden for at least one second", () => {
    const onScramble = vi.fn(() => true);
    const { result } = renderHook(() => useStirring({ onScramble, reducedMotion: false }));

    act(() => result.current.stir());
    expect(result.current.isStirring).toBe(true);
    expect(onScramble).not.toHaveBeenCalled();

    act(() => result.current.stir());
    expect(requestAnimationFrame).toHaveBeenCalledTimes(1);

    act(() => flushAnimationFrame());
    expect(onScramble).not.toHaveBeenCalled();
    act(() => flushAnimationFrame());
    expect(onScramble).toHaveBeenCalledTimes(1);
    expect(result.current.isStirring).toBe(true);

    act(() => {
      now = 999;
      vi.advanceTimersByTime(999);
    });
    expect(result.current.isStirring).toBe(true);

    act(() => {
      now = 1000;
      vi.advanceTimersByTime(1);
    });
    expect(result.current.isStirring).toBe(false);
  });

  it("solves after one frame without an added delay for reduced motion", () => {
    const onScramble = vi.fn(() => true);
    const { result } = renderHook(() => useStirring({ onScramble, reducedMotion: true }));

    act(() => result.current.stir());
    expect(result.current.isStirring).toBe(true);
    act(() => flushAnimationFrame());

    expect(onScramble).toHaveBeenCalledTimes(1);
    expect(result.current.isStirring).toBe(false);
  });

  it("stops immediately when validation fails", () => {
    const onScramble = vi.fn(() => false);
    const { result } = renderHook(() => useStirring({ onScramble, reducedMotion: false }));

    act(() => result.current.stir());
    act(() => flushAnimationFrame());
    act(() => flushAnimationFrame());

    expect(onScramble).toHaveBeenCalledTimes(1);
    expect(result.current.isStirring).toBe(false);
    expect(result.current.error).toBeUndefined();
  });

  it("surfaces an unexpected solving error and resets the interaction", () => {
    const onScramble = vi.fn(() => {
      throw new Error("Solver failed");
    });
    const { result } = renderHook(() => useStirring({ onScramble, reducedMotion: true }));

    act(() => result.current.stir());
    act(() => flushAnimationFrame());

    expect(result.current.isStirring).toBe(false);
    expect(result.current.error).toMatch(/could not be mixed/i);
  });

  it("cancels a pending paint on unmount", () => {
    const { result, unmount } = renderHook(() => useStirring({ onScramble: () => true, reducedMotion: false }));
    act(() => result.current.stir());
    unmount();

    expect(cancelAnimationFrameMock).toHaveBeenCalled();
    expect(frames.size).toBe(0);
  });

  it("clears the reveal timer on unmount", () => {
    const { result, unmount } = renderHook(() => useStirring({ onScramble: () => true, reducedMotion: false }));
    act(() => result.current.stir());
    act(() => flushAnimationFrame());
    act(() => flushAnimationFrame());
    expect(vi.getTimerCount()).toBe(1);

    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
