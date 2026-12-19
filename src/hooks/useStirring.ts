import { useCallback, useEffect, useRef, useState } from "react";

interface Options {
  onScramble: () => boolean;
  reducedMotion: boolean;
  minimumDuration?: number;
}

export function useStirring({ onScramble, reducedMotion, minimumDuration = 1000 }: Options) {
  const [isStirring, setIsStirring] = useState(false);
  const [error, setError] = useState<string>();
  const activeRef = useRef(false);
  const frameRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onScrambleRef = useRef(onScramble);

  useEffect(() => {
    onScrambleRef.current = onScramble;
  }, [onScramble]);

  const finish = useCallback(() => {
    activeRef.current = false;
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    if (timerRef.current !== null) clearTimeout(timerRef.current);
    frameRef.current = null;
    timerRef.current = null;
    setIsStirring(false);
  }, []);

  const stir = useCallback(() => {
    if (activeRef.current) return;
    activeRef.current = true;
    setError(undefined);
    setIsStirring(true);
    const startedAt = performance.now();

    const solve = () => {
      frameRef.current = null;
      let success = false;
      try {
        success = onScrambleRef.current();
      } catch {
        setError("The recipe could not be mixed. Check the ingredients and try again.");
        finish();
        return;
      }
      if (!success) {
        finish();
        return;
      }

      const remaining = reducedMotion ? 0 : Math.max(0, minimumDuration - (performance.now() - startedAt));
      if (remaining === 0) finish();
      else timerRef.current = setTimeout(finish, remaining);
    };

    if (reducedMotion) {
      frameRef.current = requestAnimationFrame(solve);
    } else {
      // Two frames guarantee that the pot paints before synchronous solving starts.
      frameRef.current = requestAnimationFrame(() => {
        frameRef.current = requestAnimationFrame(solve);
      });
    }
  }, [finish, minimumDuration, reducedMotion]);

  useEffect(
    () => () => {
      activeRef.current = false;
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
      if (timerRef.current !== null) clearTimeout(timerRef.current);
    },
    [],
  );

  return { isStirring, stir, error };
}
