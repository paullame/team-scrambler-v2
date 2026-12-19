import { useEffect, useRef } from "react";

interface Props {
  reducedMotion: boolean;
}

export function StirringPot({ reducedMotion }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const spoonRef = useRef<SVGGElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const spoon = spoonRef.current;
    if (reducedMotion || !root || !spoon || typeof spoon.animate !== "function") return;

    const animation = spoon.animate([{ transform: "rotate(-28deg)" }, { transform: "rotate(332deg)" }], {
      duration: 1000,
      easing: "linear",
      iterations: Number.POSITIVE_INFINITY,
    });
    animation.pause();

    let onScreen = typeof IntersectionObserver === "undefined";
    const syncPlayback = () => {
      if (onScreen && document.visibilityState === "visible") animation.play();
      else animation.pause();
    };
    const observer =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(
            ([entry]) => {
              onScreen = entry.isIntersecting;
              syncPlayback();
            },
            { threshold: 0.2 },
          );

    observer?.observe(root);
    document.addEventListener("visibilitychange", syncPlayback);
    syncPlayback();

    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", syncPlayback);
      animation.cancel();
    };
  }, [reducedMotion]);

  return (
    <div ref={rootRef} className="stirring-pot" role="status" aria-live="polite" aria-atomic="true">
      <svg className="stirring-pot__drawing" viewBox="0 0 200 200" aria-hidden="true">
        <circle className="stirring-pot__vessel" cx="100" cy="100" r="68" />
        <path className="stirring-pot__handle" d="M170 100h18" />
        <circle className="stirring-pot__basin" cx="100" cy="100" r="56" />
        <path className="stirring-pot__liquid" d="M62 122c20 14 56 14 76 0" />
        <g ref={spoonRef} className="stirring-pot__spoon">
          <path className="stirring-pot__trail" d="M76 58a48 48 0 0 1 58 8" />
          <path className="stirring-pot__spoon-handle" d="M162 38 130 80" />
          <ellipse className="stirring-pot__spoon-bowl" cx="125" cy="75" rx="7" ry="12" transform="rotate(45 125 75)" />
        </g>
      </svg>
      <p>{reducedMotion ? "Mixing your recipe…" : "Stirring the pot…"}</p>
      <span>Applying your settings and hard rules.</span>
    </div>
  );
}
