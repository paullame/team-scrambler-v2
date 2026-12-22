import { useCallback, useEffect, useMemo, useRef } from "react";

interface Props {
  reducedMotion: boolean;
  /** Display names of the people being mixed — each becomes a paper token. */
  names: string[];
  /** How many clusters the tokens settle into (teams, tables, pairs, one circle). */
  clusterCount: number;
  /** Noun for cluster labels ("Team", "Table", "Pair"). Labels hide for one circle or dense layouts. */
  clusterNoun?: string;
}

/** Total stir timeline; useStirring waits at least this long so the show never cuts mid-settle.
 *  The settle finishes around 1800ms, leaving a ~600ms hold on the settled clusters. */
export const STIR_DURATION_MS = 2400;

const MAX_TOKENS = 20;
const MAX_LAYOUT_CLUSTERS = 12;
const MAX_LABELED_CLUSTERS = 8;
const CX = 280;
const CY = 200;
const BOWL_R = 158;
const TOKEN_R = 16;
const DEAL_END = 500;
const SWIRL_END = 1250;
const SETTLE_SPAN = 420;
const CLUSTER_STAGGER = 45;
const ORBIT_RADII = [58, 98, 126];
const RING_PHASES = [0, 0.5, 1.1];
const GOLDEN_ANGLE = (137.508 * Math.PI) / 180;

interface TokenState {
  label: string;
  overflow: boolean;
  ring: number;
  angle: number;
  speed: number;
  phase: number;
  cluster: number;
  slot: number;
}

interface ClusterLayout {
  cx: number;
  cy: number;
  ringR: number;
  tokenR: number;
  targets: { x: number; y: number }[];
  label: { x: number; y: number; anchor: "start" | "middle" | "end"; text: string } | null;
}

interface Model {
  tokens: TokenState[];
  layouts: ClusterLayout[];
  trailTokens: number[];
  scattered: boolean;
}

/** Two-letter monogram: first + last word initial, or the first two letters of a single word. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

function clamp01(p: number): number {
  return Math.min(1, Math.max(0, p));
}

function easeOutCubic(p: number): number {
  return 1 - Math.pow(1 - p, 3);
}

function easeOutExpo(p: number): number {
  return p >= 1 ? 1 : 1 - Math.pow(2, -10 * p);
}

/** Deterministic per-token pseudo-random in [0, 1) so frames are reproducible. */
function rand(i: number, salt: number): number {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** Orbit ring for token i — rings are weighted by radius so spacing stays even. */
function ringFor(i: number, n: number): number {
  const total = ORBIT_RADII.reduce((a, b) => a + b, 0);
  const x = (i + 0.5) / n;
  let acc = 0;
  for (let k = 0; k < ORBIT_RADII.length; k++) {
    acc += ORBIT_RADII[k] / total;
    if (x <= acc) return k;
  }
  return ORBIT_RADII.length - 1;
}

function orbitPos(token: TokenState, t: number): { x: number; y: number; angle: number; r: number } {
  const local = Math.max(0, t - DEAL_END);
  const angle = token.angle + local * token.speed;
  const wobble = 1 + 0.12 * Math.sin(local * 0.005 + token.phase);
  const r = ORBIT_RADII[token.ring] * wobble;
  return { x: CX + Math.cos(angle) * r, y: CY + Math.sin(angle) * r, angle, r };
}

function clusterCenters(count: number): { x: number; y: number; dist: number; angle: number }[] {
  if (count <= 1) return [{ x: CX, y: CY, dist: 0, angle: -Math.PI / 2 }];
  const dist = count <= 6 ? 92 : 108;
  return Array.from({ length: count }, (_, k) => {
    const angle = -Math.PI / 2 + (k * 2 * Math.PI) / count;
    return { x: CX + Math.cos(angle) * dist, y: CY + Math.sin(angle) * dist, dist, angle };
  });
}

/** Token targets inside one cluster: a ring for small groups, phyllotaxis for large ones. */
function clusterLayout(
  members: number,
  center: { x: number; y: number; dist: number; angle: number },
  clusters: number,
  noun: string,
  index: number,
): ClusterLayout {
  const { x: cx, y: cy, dist, angle } = center;
  let tokenR = 13;
  let ringR: number;
  let targets: { x: number; y: number }[];

  if (members <= 1) {
    ringR = tokenR + 8;
    targets = [{ x: cx, y: cy }];
  } else if (members <= 6) {
    const rr = Math.max(20, members * 4.6);
    ringR = rr + tokenR + 4;
    targets = Array.from({ length: members }, (_, k) => {
      const a = (k / members) * Math.PI * 2 + 0.6;
      return { x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr };
    });
  } else {
    const c0 = 17;
    ringR = c0 * Math.sqrt(members - 1) + tokenR + 8;
    targets = Array.from({ length: members }, (_, k) => {
      const r = c0 * Math.sqrt(k);
      const a = k * GOLDEN_ANGLE + 0.6;
      return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
    });
  }

  // Shrink the whole cluster to stay inside the bowl and clear its neighbors.
  const bowlLimit = BOWL_R - 6 - dist;
  const chordLimit = clusters > 1 ? dist * Math.sin(Math.PI / clusters) - 6 : Number.POSITIVE_INFINITY;
  const limit = Math.min(bowlLimit, chordLimit);
  if (ringR > limit && ringR > 0) {
    const f = Math.max(0.45, limit / ringR);
    targets = targets.map((p) => ({ x: cx + (p.x - cx) * f, y: cy + (p.y - cy) * f }));
    ringR *= f;
    tokenR = Math.max(7, tokenR * f);
  }

  // Label sits radially outward when it fits inside the bowl, else tucked inward.
  let label: ClusterLayout["label"] = null;
  if (clusters > 1 && clusters <= MAX_LABELED_CLUSTERS) {
    const outward = dist + ringR + 12;
    const inward = Math.max(20, dist - ringR - 12);
    const labelDist = outward <= BOWL_R - 6 ? outward : inward;
    const cos = Math.cos(angle);
    label = {
      x: CX + Math.cos(angle) * labelDist,
      y: CY + Math.sin(angle) * labelDist,
      anchor: cos > 0.3 ? "start" : cos < -0.3 ? "end" : "middle",
      text: `${noun.toUpperCase()} ${index + 1}`,
    };
  }
  return { cx, cy, ringR, tokenR, targets, label };
}

function buildModel(names: string[], clusterCount: number, noun: string): Model {
  const overflow = names.length > MAX_TOKENS ? names.length - (MAX_TOKENS - 1) : 0;
  const tokenCount = overflow > 0 ? MAX_TOKENS : names.length;
  if (tokenCount === 0) return { tokens: [], layouts: [], trailTokens: [], scattered: false };

  const requested = Math.max(1, Math.min(clusterCount || 1, tokenCount));
  const scattered = requested > MAX_LAYOUT_CLUSTERS;
  const clusters = scattered ? 1 : requested;

  const ringCounts = [0, 0, 0];
  for (let i = 0; i < tokenCount; i++) ringCounts[ringFor(i, tokenCount)]++;
  const ringSlots = [0, 0, 0];

  const tokens: TokenState[] = Array.from({ length: tokenCount }, (_, i) => {
    const ring = ringFor(i, tokenCount);
    const slotInRing = ringSlots[ring]++;
    const isOverflow = overflow > 0 && i === tokenCount - 1;
    return {
      label: isOverflow ? `+${overflow}` : initials(names[i]),
      overflow: isOverflow,
      ring,
      angle: (slotInRing / Math.max(1, ringCounts[ring])) * Math.PI * 2 + RING_PHASES[ring] + (rand(i, 4) - 0.5) * 0.25,
      speed: 0.0035 + 0.002 * rand(i, 2),
      phase: rand(i, 3) * Math.PI * 2,
      cluster: scattered ? 0 : i % clusters,
      slot: scattered ? i : Math.floor(i / clusters),
    };
  });

  let layouts: ClusterLayout[];
  if (scattered) {
    const layout = clusterLayout(tokenCount, { x: CX, y: CY, dist: 0, angle: -Math.PI / 2 }, 1, noun, 0);
    layout.ringR = 0;
    layout.label = null;
    layouts = [layout];
  } else {
    const centers = clusterCenters(clusters);
    const members = Array.from({ length: clusters }, (_, k) => tokens.filter((t) => t.cluster === k).length);
    layouts = centers.map((center, k) => clusterLayout(members[k], center, clusters, noun, k));
  }

  const trailTokens = [...new Set([1, 5, 9, 13, 17].filter((i) => i < tokenCount))].slice(0, 4);
  return { tokens, layouts, trailTokens, scattered };
}

export function StirringTokens({ reducedMotion, names, clusterCount, clusterNoun = "Team" }: Props) {
  // Memo on the joined key so mid-stir re-renders (new array identity, same names)
  // never restart the timeline.
  const namesKey = names.join("\u0001");
  const namesRef = useRef(names);
  namesRef.current = names;
  const model = useMemo(() => buildModel(namesRef.current, clusterCount, clusterNoun), [namesKey, clusterCount, clusterNoun]);

  const tokenRefs = useRef<(SVGGElement | null)[]>([]);
  const trailRefs = useRef<(SVGPathElement | null)[]>([]);
  const ringRefs = useRef<(SVGCircleElement | null)[]>([]);
  const labelRefs = useRef<(SVGTextElement | null)[]>([]);

  const targetFor = useCallback(
    (token: TokenState) => {
      const layout = model.layouts[token.cluster] ?? model.layouts[0];
      if (!layout) return { x: CX, y: CY, scale: 1 };
      const target = layout.targets[token.slot] ?? { x: layout.cx, y: layout.cy };
      return { x: target.x, y: target.y, scale: layout.tokenR / TOKEN_R };
    },
    [model],
  );

  const renderFrame = useCallback(
    (time: number) => {
      const t = Math.min(time, STIR_DURATION_MS);
      model.tokens.forEach((token, i) => {
        const g = tokenRefs.current[i];
        if (!g) return;
        let x: number;
        let y: number;
        let scale = 1;
        let opacity = 1;
        if (t < DEAL_END) {
          // Deal: tokens scale in staggered, dropping onto their orbit.
          const p = easeOutCubic(clamp01((t - i * 22) / 300));
          const o = orbitPos(token, DEAL_END);
          x = o.x;
          y = o.y - (1 - p) * 24;
          scale = 0.4 + 0.6 * p;
          opacity = p;
        } else if (t < SWIRL_END) {
          const o = orbitPos(token, t);
          x = o.x;
          y = o.y;
        } else {
          // Settle: ease from the swirl into cluster targets, staggered per cluster.
          const from = orbitPos(token, SWIRL_END);
          const to = targetFor(token);
          const p = easeOutExpo(clamp01((t - SWIRL_END - token.cluster * CLUSTER_STAGGER) / SETTLE_SPAN));
          x = from.x + (to.x - from.x) * p;
          y = from.y + (to.y - from.y) * p;
          scale = 1 + (to.scale - 1) * p;
        }
        g.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${scale.toFixed(3)})`);
        g.setAttribute("opacity", opacity.toFixed(2));
      });

      const trailOpacity =
        t < DEAL_END ? 0 : t < DEAL_END + 150 ? (0.55 * (t - DEAL_END)) / 150 : t < SWIRL_END ? 0.55 : Math.max(0, 0.55 * (1 - (t - SWIRL_END) / 150));
      model.trailTokens.forEach((tokenIndex, k) => {
        const path = trailRefs.current[k];
        const token = model.tokens[tokenIndex];
        if (!path || !token) return;
        if (t >= DEAL_END && t < SWIRL_END + 150) {
          const o = orbitPos(token, Math.min(t, SWIRL_END));
          const span = 0.55;
          const x0 = CX + Math.cos(o.angle - span) * o.r;
          const y0 = CY + Math.sin(o.angle - span) * o.r;
          const x1 = CX + Math.cos(o.angle) * o.r;
          const y1 = CY + Math.sin(o.angle) * o.r;
          path.setAttribute("d", `M${x0.toFixed(1)} ${y0.toFixed(1)} A${o.r.toFixed(1)} ${o.r.toFixed(1)} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`);
        }
        path.setAttribute("opacity", trailOpacity.toFixed(2));
      });

      const ringP = clamp01((t - SWIRL_END - 150) / 300).toFixed(2);
      ringRefs.current.forEach((el) => el?.setAttribute("opacity", ringP));
      labelRefs.current.forEach((el) => el?.setAttribute("opacity", ringP));
    },
    [model, targetFor],
  );

  useEffect(() => {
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
  }, [reducedMotion, renderFrame]);

  return (
    <div className="stirring-tokens" role="status" aria-live="polite" aria-atomic="true">
      <svg className="stirring-tokens__stage" viewBox="0 0 560 400" aria-hidden="true">
        <circle className="stirring-tokens__bowl" cx={CX} cy={CY} r={BOWL_R} />
        {model.trailTokens.map((_, k) => (
          <path
            key={`trail-${k}`}
            ref={(el) => {
              trailRefs.current[k] = el;
            }}
            className="stirring-tokens__trail"
            opacity={0}
          />
        ))}
        {model.layouts.map((layout, k) =>
          layout.ringR > 0 ? (
            <circle
              key={`ring-${k}`}
              ref={(el) => {
                ringRefs.current[k] = el;
              }}
              className="stirring-tokens__cluster-ring"
              cx={layout.cx}
              cy={layout.cy}
              r={layout.ringR}
              opacity={reducedMotion ? 1 : 0}
            />
          ) : null,
        )}
        {model.layouts.map((layout, k) =>
          layout.label ? (
            <text
              key={`label-${k}`}
              ref={(el) => {
                labelRefs.current[k] = el;
              }}
              className="stirring-tokens__cluster-label"
              x={layout.label.x}
              y={layout.label.y}
              dy=".35em"
              textAnchor={layout.label.anchor}
              opacity={reducedMotion ? 1 : 0}
            >
              {layout.label.text}
            </text>
          ) : null,
        )}
        {model.tokens.map((token, i) => {
          const initial = reducedMotion ? targetFor(token) : { ...orbitPos(token, DEAL_END), scale: 1 };
          return (
            <g
              key={i}
              ref={(el) => {
                tokenRefs.current[i] = el;
              }}
              className={token.overflow ? "stirring-tokens__token stirring-tokens__token--overflow" : "stirring-tokens__token"}
              transform={`translate(${initial.x.toFixed(2)} ${initial.y.toFixed(2)}) scale(${initial.scale.toFixed(3)})`}
              opacity={reducedMotion ? 1 : 0}
            >
              <circle r={TOKEN_R} />
              <text dy=".35em" textAnchor="middle">
                {token.label}
              </text>
            </g>
          );
        })}
      </svg>
      <p>{reducedMotion ? "Mixing your recipe…" : "Stirring the pot…"}</p>
      <span>Good things are worth a quick stir.</span>
    </div>
  );
}
