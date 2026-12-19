import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useReducedMotion } from "./useReducedMotion.ts";

afterEach(() => vi.unstubAllGlobals());

describe("useReducedMotion", () => {
  it("tracks operating-system preference changes and removes its listener", () => {
    let matches = false;
    let listener: (() => void) | undefined;
    const removeEventListener = vi.fn();
    vi.stubGlobal(
      "matchMedia",
      vi.fn((query: string) => ({
        get matches() {
          return matches;
        },
        media: query,
        addEventListener: vi.fn((_event: string, callback: () => void) => {
          listener = callback;
        }),
        removeEventListener,
      })),
    );

    const { result, unmount } = renderHook(() => useReducedMotion());
    expect(result.current).toBe(false);

    act(() => {
      matches = true;
      listener?.();
    });
    expect(result.current).toBe(true);

    unmount();
    expect(removeEventListener).toHaveBeenCalledWith("change", listener);
  });
});
