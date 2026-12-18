"use client";

import { useEffect, useRef, useState } from "react";

// A live, in-browser port of ChronosFeed's design: a publisher writes 49-byte binary messages
// with sequence numbers into a ring-buffer retransmit store; a lossy "network" drops some;
// the subscriber detects gaps by sequence and recovers them from the store.
// Every number shown is measured in the visitor's browser. Prices are simulated.

const MSG = 49; // bytes, same as the C++ MarketMessage
const SLOTS = 8192; // retransmit store capacity
const SYMS = ["NIFTY", "BANKNIFTY", "RELIANCE", "TCS", "INFY", "HDFCBANK"];
// simulated reference levels; prices mean-revert around them so millions of ticks stay plausible
const BASE = [24500, 52000, 1300, 3500, 1500, 1700];

type Stats = { rate: number; gaps: number; recovered: number; lost: number; p99: number; tape: string[]; spark: number[] };

export function ChronosDemo() {
  const [running, setRunning] = useState(true);
  const [loss, setLoss] = useState(2); // percent
  const [stats, setStats] = useState<Stats>({ rate: 0, gaps: 0, recovered: 0, lost: 0, p99: 0, tape: [], spark: [] });
  const ctl = useRef({ running: true, loss: 0.02, burst: 0 });

  useEffect(() => {
    ctl.current.running = running;
    ctl.current.loss = loss / 100;
  }, [running, loss]);

  useEffect(() => {
    const store = new DataView(new ArrayBuffer(SLOTS * MSG));
    const prices = [...BASE];
    let seq = 0;
    let expected = 0;
    let gaps = 0, recovered = 0, lost = 0, processed = 0;
    const batchTimes: number[] = [];
    const tape: string[] = [];
    const spark: number[] = [];
    let raf = 0;
    let windowStart = performance.now();
    let rand = 1234567;
    const rnd = () => ((rand = (rand * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);

    const write = (s: number) => {
      const o = (s % SLOTS) * MSG;
      const sym = s % SYMS.length;
      prices[sym] += (BASE[sym] - prices[sym]) * 0.002 + BASE[sym] * (rnd() - 0.5) * 0.0004;
      store.setUint32(o, s);
      store.setUint16(o + 4, sym);
      store.setUint8(o + 6, rnd() < 0.5 ? 0 : 1);
      store.setFloat64(o + 7, prices[sym]);
      store.setUint32(o + 15, 1 + Math.floor(rnd() * 500));
    };

    // the slot still holds this sequence number unless the ring has wrapped past it
    const read = (s: number) => ((store.getUint32((s % SLOTS) * MSG) === s ? (s % SLOTS) * MSG : -1));

    const decode = (o: number) =>
      `${SYMS[store.getUint16(o + 4)].padEnd(9)} ${store.getUint8(o + 6) ? "SELL" : "BUY "} ${String(store.getUint32(o + 15)).padStart(3)} @ ${store
        .getFloat64(o + 7)
        .toFixed(2)}`;

    const frame = () => {
      raf = requestAnimationFrame(frame);
      if (!ctl.current.running) return;
      const t0 = performance.now();
      // ~6 ms of work per frame, in batches of 1,000 messages
      while (performance.now() - t0 < 6) {
        const b0 = performance.now();
        for (let k = 0; k < 1000; k++) {
          const s = seq++;
          write(s);
          let dropped = rnd() < ctl.current.loss;
          if (ctl.current.burst > 0) {
            ctl.current.burst--;
            dropped = true;
          }
          if (dropped) continue; // lost on the wire, still in the retransmit store
          if (s > expected) {
            // gap: ask the retransmit store for everything we missed
            gaps++;
            for (let m = expected; m < s; m++) {
              if (read(m) >= 0) recovered++;
              else lost++;
            }
          }
          const o = read(s);
          if (o >= 0 && (s & 0x3fff) === 0) {
            tape.unshift(decode(o));
            if (tape.length > 7) tape.pop();
          }
          expected = s + 1;
          processed++;
        }
        batchTimes.push((performance.now() - b0) * 1000); // µs per 1k messages
      }
      const now = performance.now();
      if (now - windowStart > 500) {
        const rate = (processed / (now - windowStart)) * 1000;
        processed = 0;
        windowStart = now;
        spark.push(rate);
        if (spark.length > 48) spark.shift();
        batchTimes.sort((a, b) => a - b);
        const p99 = batchTimes[Math.floor(batchTimes.length * 0.99)] ?? 0;
        batchTimes.length = 0;
        setStats({ rate, gaps, recovered, lost, p99, tape: [...tape], spark: [...spark] });
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  const max = Math.max(1, ...stats.spark);
  const fmt = (n: number) => Intl.NumberFormat("en-IN").format(Math.round(n));

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat label="Throughput, your browser" value={`${(stats.rate / 1e6).toFixed(2)}M/s`} />
        <Stat label="Gaps detected" value={fmt(stats.gaps)} />
        <Stat label="Recovered" value={fmt(stats.recovered)} />
        <Stat label="Unrecoverable" value={fmt(stats.lost)} hot={stats.lost > 0} />
      </div>

      <svg viewBox="0 0 480 60" className="h-16 w-full" preserveAspectRatio="none" aria-label="Throughput over the last 24 seconds">
        <polyline
          fill="none"
          stroke="var(--scan)"
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
          points={stats.spark.map((v, i) => `${(i / 47) * 480},${58 - (v / max) * 54}`).join(" ")}
        />
      </svg>

      <pre className="text-label overflow-hidden border border-line bg-bg p-3 leading-relaxed text-muted" aria-label="Last decoded messages">
        {stats.tape.length ? stats.tape.join("\n") : "waiting for messages…"}
      </pre>

      <div className="flex flex-wrap items-center gap-4">
        <button type="button" onClick={() => setRunning(!running)} className="text-label rounded-sm border border-line px-3 py-1.5 hover:border-fg">
          {running ? "Pause" : "Resume"}
        </button>
        <button type="button" onClick={() => (ctl.current.burst = 3000)} className="text-label rounded-sm bg-hot px-3 py-1.5 text-on-hot">
          Drop 3,000 in a row
        </button>
        <button
          type="button"
          onClick={() => (ctl.current.burst = 12000)}
          className="text-label rounded-sm border border-line px-3 py-1.5 hover:border-fg"
          title="Bigger than the 8,192-slot store: some messages are gone for good"
        >
          Drop 12,000
        </button>
        <label className="text-label flex items-center gap-2 text-muted">
          Packet loss {loss}%
          <input type="range" min={0} max={20} value={loss} onChange={(e) => setLoss(Number(e.target.value))} className="accent-[var(--hot)]" />
        </label>
      </div>

      <p className="text-sm text-muted">
        A JavaScript port of ChronosFeed’s design running live: 49-byte binary messages, sequence numbers, an {SLOTS.toLocaleString("en-IN")}-slot
        retransmit store and gap recovery. p99 per 1,000 messages here: {stats.p99.toFixed(0)} µs. The C++17 original, over real UDP multicast,
        sustains about 2.1M msg/s. Prices are simulated.
      </p>
    </div>
  );
}

function Stat({ label, value, hot }: { label: string; value: string; hot?: boolean }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-label text-muted">{label}</span>
      <span className={`text-2xl font-bold tabular-nums [font-stretch:115%] ${hot ? "text-hot" : "text-scan"}`}>{value}</span>
    </div>
  );
}
