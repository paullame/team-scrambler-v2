import { useEffect, useMemo, useRef } from "react";

interface Props {
  reducedMotion: boolean;
  /** How many people are being mixed — dots are capped for legibility. */
  peopleCount: number;
  /** How many clusters the dots settle into (teams, tables, pairs, one circle). */
  clusterCount: number;
}

/** Total stir timeline; useStirring waits at least this long so the pot never cuts mid-settle. */
export const STIR_DURATION_MS = 1900;

const MAX_DOTS = 24;
const CX = 130;
const CY = 82;
const ORBIT_RX = 56;
const ORBIT_RY = 12;
const POUR_END = 400;
const SWIRL_END = 1300;

const DOT_COLORS = ["var(--yolk)", "var(--toast)", "var(--chive)", "var(--crust)", "var(--cocoa)"];

interface DotState {
  angle: number;
  radius: number;
  speed: number;
  phase: number;
  cluster: number;
  slot: number;
}

function easeOutCubic(p: number): number {
  return 1 - Math.pow(1 - p, 3);
}

function easeOutExpo(p: number): number {
  return p >= 1 ? 1 : 1 - Math.pow(2, -10 * p);
}

/** Deterministic per-dot pseudo-random in [0, 1) so frames are reproducible. */
function rand(i: number, salt: number): number {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function swirlPosition(dot: DotState, t: number): { x: number; y: number; scale: number } {
  const local = Math.max(0, t - POUR_END);
  const angle = dot.angle + local * dot.speed;
  const wobble = 1 + 0.16 * Math.sin(local * 0.005 + dot.phase);
  const r = dot.radius * wobble;
  return {
    x: CX + Math.cos(angle) * ORBIT_RX * r,
    y: CY + Math.sin(angle) * ORBIT_RY * r,
    scale: 0.75 + 0.25 * ((Math.sin(angle) + 1) / 2),
  };
}

function clusterCenter(cluster: number, clusters: number): { x: number; y: number } {
  const phi = -Math.PI / 2 + (cluster * 2 * Math.PI) / clusters;
  return { x: CX + Math.cos(phi) * 40, y: CY + Math.sin(phi) * 9 };
}

function dotTarget(dot: DotState, clusters: number, clusterSize: number): { x: number; y: number } {
  const center = clusterCenter(dot.cluster, clusters);
  const psi = (dot.slot / Math.max(1, clusterSize)) * Math.PI * 2 + 0.6;
  return { x: center.x + Math.cos(psi) * 7.5, y: center.y + Math.sin(psi) * 3.4 };
}

export function StirringPot({ reducedMotion, peopleCount, clusterCount }: Props) {
  const dotCount = Math.max(1, Math.min(peopleCount, MAX_DOTS));
  const clusters = Math.max(1, Math.min(clusterCount || 1, dotCount));
  const clusterSize = Math.ceil(dotCount / clusters);
  const spoonRef = useRef<SVGGElement>(null);
  const dotRefs = useRef<(SVGCircleElement | null)[]>([]);

  const dots = useMemo<DotState[]>(
    () =>
      Array.from({ length: dotCount }, (_, i) => ({
        angle: (i / dotCount) * Math.PI * 2,
        radius: 0.35 + 0.6 * rand(i, 1),
        speed: 0.0035 + 0.002 * rand(i, 2),
        phase: rand(i, 3) * Math.PI * 2,
        cluster: i % clusters,
        slot: Math.floor(i / clusters),
      })),
    [dotCount, clusters],
  );

  useEffect(() => {
    const renderFrame = (time: number) => {
      const t = Math.min(time, STIR_DURATION_MS);
      for (let i = 0; i < dots.length; i++) {
        const el = dotRefs.current[i];
        if (!el) continue;
        const dot = dots[i];
        let x: number;
        let y: number;
        let scale = 1;
        let opacity = 1;
        if (t < POUR_END) {
          // Pour: dots drop in from above the rim, staggered.
          const p = easeOutCubic(Math.min(1, Math.max(0, (t - i * 14) / 300)));
          const target = swirlPosition(dot, POUR_END);
          x = target.x;
          y = target.y - (1 - p) * 64;
          opacity = p;
        } else if (t < SWIRL_END) {
          const pos = swirlPosition(dot, t);
          x = pos.x;
          y = pos.y;
          scale = pos.scale;
        } else {
          // Settle: ease from the swirl into the cluster targets, staggered per cluster.
          const from = swirlPosition(dot, SWIRL_END);
          const to = dotTarget(dot, clusters, clusterSize);
          const p = easeOutExpo(Math.min(1, Math.max(0, (t - SWIRL_END - dot.cluster * 45) / 420)));
          x = from.x + (to.x - from.x) * p;
          y = from.y + (to.y - from.y) * p;
          scale = from.scale + (1 - from.scale) * p;
        }
        el.setAttribute("cx", x.toFixed(2));
        el.setAttribute("cy", y.toFixed(2));
        el.setAttribute("r", (4.6 * scale).toFixed(2));
        el.setAttribute("opacity", opacity.toFixed(2));
      }
      if (spoonRef.current) {
        const stir = t > POUR_END && t < STIR_DURATION_MS ? Math.sin((t - POUR_END) * 0.0055) * 26 : 0;
        spoonRef.current.style.transform = `rotate(${-12 + stir}deg)`;
      }
    };

    if (reducedMotion) {
      renderFrame(STIR_DURATION_MS);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      renderFrame(now - start);
      if (now - start < STIR_DURATION_MS + 100) {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reducedMotion, dots, clusters, clusterSize]);

  return (
    <div className="stirring-pot" role="status" aria-live="polite" aria-atomic="true">
      <svg className="stirring-pot__drawing" viewBox="0 0 260 190" aria-hidden="true">
        <ellipse className="stirring-pot__shadow" cx="130" cy="165" rx="82" ry="11" />
        <path className="stirring-pot__handle" d="M58 96H34c-12 0-12 18 0 18h27M202 96h24c12 0 12 18 0 18h-27" />
        <path className="stirring-pot__body" d="M55 82h150l-12 66c-2 12-12 20-24 20H91c-12 0-22-8-24-20L55 82Z" />
        <ellipse className="stirring-pot__rim" cx="130" cy="82" rx="75" ry="22" />
        <ellipse className="stirring-pot__contents" cx="130" cy="82" rx="64" ry="15" />
        {dots.map((dot, i) => {
          const target = reducedMotion ? dotTarget(dot, clusters, clusterSize) : { x: CX, y: CY };
          return (
            <circle
              key={i}
              ref={(el) => {
                dotRefs.current[i] = el;
              }}
              className="stirring-pot__dot"
              cx={target.x}
              cy={target.y}
              r={4.6}
              fill={DOT_COLORS[i % DOT_COLORS.length]}
              opacity={reducedMotion ? 1 : 0}
            />
          );
        })}
        <g className="stirring-pot__spoon" ref={spoonRef}>
          <path className="stirring-pot__spoon-handle" d="M188 22 139 91" />
          <ellipse className="stirring-pot__spoon-bowl" cx="132" cy="102" rx="13" ry="20" transform="rotate(35 132 102)" />
        </g>
      </svg>
      <p>{reducedMotion ? "Mixing your recipe…" : "Stirring the pot…"}</p>
      <span>Good things are worth a quick stir.</span>
    </div>
  );
}
