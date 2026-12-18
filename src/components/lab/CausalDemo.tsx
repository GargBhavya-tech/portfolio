"use client";

import { useEffect, useMemo, useState } from "react";

// UrbanPulse's core idea as a toy you can poke: congestion spreads along CAUSAL edges (with lags),
// while links that merely CORRELATE (they share a cause) stay clear. Illustrative network.

type Id = "RAIN" | "L01" | "L02" | "L03" | "L04" | "L05" | "L06" | "L07" | "L08" | "L09";

const NODES: Record<Id, [number, number]> = {
  RAIN: [440, 40],
  L01: [60, 150],
  L02: [160, 80],
  L03: [170, 230],
  L04: [270, 60],
  L05: [280, 200],
  L06: [380, 140],
  L07: [250, 290],
  L08: [470, 220],
  L09: [400, 280],
};

// [from, to, lag in minutes]
const CAUSAL: [Id, Id, number][] = [
  ["L01", "L02", 5],
  ["L01", "L03", 5],
  ["L02", "L04", 10],
  ["L02", "L07", 10],
  ["L03", "L05", 15],
  ["L04", "L06", 10],
  ["L05", "L06", 5],
  ["L06", "L08", 10],
  ["RAIN", "L03", 0],
  ["RAIN", "L09", 0],
];

// pairs that move together only because they share a parent
const CORRELATED: [Id, Id, string][] = [
  ["L03", "L09", "both follow RAIN"],
  ["L04", "L07", "both follow L02"],
];

const SECONDS_PER_MIN = 0.1; // playback speed

function arrivals(source: Id) {
  const t: Partial<Record<Id, number>> = { [source]: 0 };
  const queue: Id[] = [source];
  while (queue.length) {
    const u = queue.shift()!;
    for (const [a, b, lag] of CAUSAL) {
      if (a !== u) continue;
      const at = t[u]! + lag;
      if (t[b] === undefined || at < t[b]!) {
        t[b] = at;
        queue.push(b);
      }
    }
  }
  return t;
}

export function CausalDemo() {
  const [source, setSource] = useState<Id | null>(null);
  const [clock, setClock] = useState(0); // simulated minutes since the jam
  const [showCorr, setShowCorr] = useState(true);
  const hit = useMemo(() => (source ? arrivals(source) : {}), [source]);
  const horizon = Math.max(0, ...Object.values(hit).map((v) => v ?? 0));

  useEffect(() => {
    if (!source) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = () => {
      const m = (performance.now() - t0) / 1000 / SECONDS_PER_MIN;
      setClock(Math.min(m, horizon + 5));
      if (m < horizon + 5) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [source, horizon]);

  const jammed = (id: Id) => hit[id] !== undefined && hit[id]! <= clock;
  const falseAlarms = source
    ? CORRELATED.flatMap(([a, b, why]) => {
        const out: string[] = [];
        if (hit[a] !== undefined && hit[b] === undefined) out.push(`${b} (${why})`);
        if (hit[b] !== undefined && hit[a] === undefined) out.push(`${a} (${why})`);
        return out;
      })
    : [];

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted">Click any road link (or RAIN) to start a jam. Watch where it actually goes.</p>
      <svg viewBox="0 0 520 320" className="w-full select-none" role="group" aria-label="Causal graph of road links">
        {showCorr &&
          CORRELATED.map(([a, b]) => (
            <line
              key={a + b}
              x1={NODES[a][0]}
              y1={NODES[a][1]}
              x2={NODES[b][0]}
              y2={NODES[b][1]}
              stroke="var(--muted)"
              strokeDasharray="4 5"
              strokeWidth={1}
              opacity={0.7}
            />
          ))}
        {CAUSAL.map(([a, b, lag]) => {
          const active = hit[a] !== undefined && hit[a]! <= clock;
          const [x1, y1] = NODES[a], [x2, y2] = NODES[b];
          const f = active ? Math.min(1, (clock - hit[a]!) / Math.max(lag, 0.001)) : 0;
          return (
            <g key={a + b}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--line)" strokeWidth={2} />
              {f > 0 && <line x1={x1} y1={y1} x2={x1 + (x2 - x1) * f} y2={y1 + (y2 - y1) * f} stroke="var(--hot)" strokeWidth={2.5} />}
              {lag > 0 && (
                <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 6} className="fill-[var(--muted)] font-mono text-[10px]" textAnchor="middle">
                  +{lag}m
                </text>
              )}
            </g>
          );
        })}
        {(Object.keys(NODES) as Id[]).map((id) => {
          const [x, y] = NODES[id];
          const on = jammed(id);
          const rain = id === "RAIN";
          return (
            <g
              key={id}
              onClick={() => {
                setClock(0);
                setSource(id);
              }}
              className="cursor-pointer"
              role="button"
              aria-label={`Start a jam at ${id}`}
            >
              <circle cx={x} cy={y} r={rain ? 20 : 17} fill={on ? "var(--hot)" : "var(--surface)"} stroke={rain ? "var(--scan)" : "var(--muted)"} strokeWidth={1.5} />
              <text x={x} y={y + 4} textAnchor="middle" className={`font-mono text-[10px] ${on ? "fill-[var(--on-hot)]" : "fill-[var(--fg)]"}`}>
                {id}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <span className="text-label text-muted">{source ? `jam at ${source} · t + ${Math.floor(Math.min(clock, horizon))} min` : "no jam yet"}</span>
        <label className="text-label flex items-center gap-2 text-muted">
          <input type="checkbox" checked={showCorr} onChange={(e) => setShowCorr(e.target.checked)} className="accent-[var(--hot)]" />
          Show correlated-only links
        </label>
      </div>

      {falseAlarms.length > 0 && clock >= horizon && (
        <p className="text-sm">
          <span className="text-hot">Correlation trap: </span>a correlation model would also have flagged <strong>{falseAlarms.join(", ")}</strong>, and
          been wrong. Causal discovery keeps it clear.
        </p>
      )}

      <p className="text-sm text-muted">Illustrative network. The real UrbanPulse graph covers 66 road links in Pangyo, with 28 causal edges found by PCMCI.</p>
    </div>
  );
}
