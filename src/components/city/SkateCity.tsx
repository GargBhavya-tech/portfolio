"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { scrollToY, useReducedMotion, useTheme } from "@/components/client";
import { cityState } from "./state";
import { LineReveal, navigateWithCurtain } from "@/components/fx";
import { openWindow } from "@/components/os/store";
import { AnimatePresence, motion } from "motion/react";
import { profile, projects } from "@/content/profile";
import { AwardLine, Button, Readout } from "@/components/ui";
import { DISTRICT_T } from "./generate";

const CityScene = dynamic(() => import("./CityScene"), { ssr: false });

const districts = projects.filter((p) => p.tier === "feature");

// Scroll → street position. The skater travels, then dwells at each district so
// the panel can be read without the city sliding away.
// Units: intro travel, then (dwell, travel) per district, then outro.
const UNITS = 1 + DISTRICT_T.length * 2;
const KEYS: [number, number][] = (() => {
  const k: [number, number][] = [[0, 0.01]];
  DISTRICT_T.forEach((t, i) => {
    k.push([(1 + i * 2) / UNITS, t - 0.015]);
    k.push([(2 + i * 2) / UNITS, t + 0.015]);
  });
  k.push([1, 0.99]);
  return k;
})();

function scrollToStreet(s: number) {
  for (let i = 1; i < KEYS.length; i++) {
    const [s0, t0] = KEYS[i - 1];
    const [s1, t1] = KEYS[i];
    if (s <= s1) {
      const f = (s - s0) / (s1 - s0);
      // ease the travel legs so the skater pushes off and glides in
      const e = f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2;
      return t0 + (t1 - t0) * e;
    }
  }
  return 0.99;
}

/** Inverse of scrollToStreet (it is monotonic), so driving can move the page scroll with the skater. */
function streetToScroll(t: number) {
  let lo = 0, hi = 1;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (scrollToStreet(mid) < t) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** What "E" (or the panel button) does at a district: a live demo where one exists, else the case study. */
function openDistrict(i: number) {
  const p = districts[i];
  if (p.slug === "chronosfeed") openWindow("chronos");
  else if (p.slug === "urbanpulse") openWindow("causal");
  else navigateWithCurtain(`/work/${p.slug}`, p.name);
}

const LIVE: Record<string, boolean> = { chronosfeed: true, urbanpulse: true };

function activeDistrict(t: number) {
  return DISTRICT_T.findIndex((d) => Math.abs(t - d) < 0.035);
}

let webglSupport: boolean | undefined;
function hasWebGL() {
  if (webglSupport === undefined) {
    try {
      const c = document.createElement("canvas");
      webglSupport = !!(c.getContext("webgl2") || c.getContext("webgl"));
    } catch {
      webglSupport = false;
    }
  }
  return webglSupport;
}
const noopSubscribe = () => () => {};

function Telemetry({ active, total }: { active: number; total: number }) {
  const speed = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      // street is ~720 m long; speed is a 0..1 feel value, shown as a plausible skate speed
      if (speed.current) speed.current.textContent = (cityState.speed * 28).toFixed(1).padStart(4, "0");
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div aria-hidden className="text-label pointer-events-none absolute bottom-10 right-10 hidden flex-col items-end gap-1 text-muted md:flex">
      <span>
        SPD <span ref={speed} className="tabular-nums text-fg">00.0</span> km/h
      </span>
      <span>
        DST{" "}
        <span className="tabular-nums text-fg">{active >= 0 ? String(active + 1).padStart(2, "0") : "--"}</span> /{" "}
        {String(total).padStart(2, "0")}
      </span>
      <span className="mt-2">
        <span className="text-fg">W S</span> drive · <span className="text-fg">SPACE</span> ollie · <span className="text-fg">E</span> open
      </span>
    </div>
  );
}

export function SkateCity() {
  const night = useTheme() === "night";
  const reduced = useReducedMotion();
  const webgl = useSyncExternalStore(noopSubscribe, hasWebGL, () => true);
  const section = useRef<HTMLElement>(null);
  const progress = useRef(0.01);
  const activeRef = useRef(-1);
  const [active, setActive] = useState(-1);
  const [intro, setIntro] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!night) return;
    const onScroll = () => {
      const el = section.current;
      if (!el) return;
      const total = el.offsetHeight - window.innerHeight;
      const s = Math.min(Math.max(-el.getBoundingClientRect().top / total, 0), 1);
      const t = scrollToStreet(s);
      progress.current = t;
      const a = activeDistrict(t);
      if (a !== activeRef.current) {
        activeRef.current = a;
        setActive(a);
      }
      setIntro(s < 0.03);
    };
    // sync once after mount (e.g. a reload that restores scroll mid-city)
    const raf = requestAnimationFrame(onScroll);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [night]);

  // drive mode: W/S or arrows push the skater; the page scroll follows so both stay in sync
  useEffect(() => {
    if (!night) return;
    const keys = new Set<string>();
    let vel = 0;
    let raf = 0;
    let last = performance.now();
    const inCity = () => {
      const r = section.current?.getBoundingClientRect();
      return !!r && r.top <= 1 && r.bottom > window.innerHeight * 0.6;
    };
    const typing = (e: KeyboardEvent) => !!(e.target as HTMLElement)?.closest?.("input, textarea, select, [contenteditable]");
    const down = (e: KeyboardEvent) => {
      if (typing(e) || e.metaKey || e.ctrlKey || !inCity()) return;
      const k = e.key.toLowerCase();
      if (k === "w" || k === "s" || k === "arrowup" || k === "arrowdown") {
        e.preventDefault();
        keys.add(k);
      } else if (k === " " && !(e.target as HTMLElement)?.closest?.("button, a")) {
        e.preventDefault();
        cityState.ollie = performance.now();
      } else if (k === "e" && activeRef.current >= 0) {
        e.preventDefault();
        openDistrict(activeRef.current);
      }
    };
    const up = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const dir = (keys.has("w") || keys.has("arrowup") ? 1 : 0) - (keys.has("s") || keys.has("arrowdown") ? 1 : 0);
      vel += dir * 0.09 * dt;
      vel *= Math.exp(-(dir ? 0.6 : 1.8) * dt);
      vel = Math.min(Math.max(vel, -0.05), 0.08);
      if (Math.abs(vel) < 2e-5) {
        vel = 0;
        return;
      }
      const el = section.current;
      if (!el) return;
      const t = Math.min(Math.max(progress.current + vel * dt, 0.01), 0.99);
      scrollToY(el.offsetTop + streetToScroll(t) * (el.offsetHeight - window.innerHeight), true);
    };
    raf = requestAnimationFrame(tick);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", () => keys.clear());
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [night]);

  const jumpTo = (i: number) => {
    const el = section.current;
    if (!el) return;
    const s = (1.5 + i * 2) / UNITS;
    const top = el.offsetTop + s * (el.offsetHeight - window.innerHeight);
    scrollToY(top, reduced);
  };

  // straight past the city to the rest of the page
  const skip = () => {
    const el = section.current;
    if (el) scrollToY(el.offsetTop + el.offsetHeight, reduced);
  };

  if (!night) return null;

  const p = active >= 0 ? districts[active] : null;

  return (
    <section ref={section} aria-label="Selected work: skate through the city" style={{ height: `${UNITS * 52 + 100}vh` }}>
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden">
        {webgl ? (
          <div
            aria-hidden
            className={`absolute inset-0 transition-opacity duration-[var(--dur-scene)] ease-[var(--ease-out)] ${ready ? "opacity-100" : "opacity-0"}`}
          >
            <CityScene progress={progress} active={activeRef} reducedMotion={reduced} onReady={() => setReady(true)} />
          </div>
        ) : (
          <div className="absolute inset-0 bg-bg" />
        )}

        {/* scrim so overlay text stays readable over the point cloud */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,var(--bg)_0%,color-mix(in_srgb,var(--bg)_70%,transparent)_28%,transparent_60%)]"
        />

        {/* boot: shown only until the scene exists */}
        <AnimatePresence>
          {webgl && !ready && (
            <motion.p
              key="boot"
              exit={{ opacity: 0 }}
              className="text-label absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-muted"
            >
              Calibrating sensor
            </motion.p>
          )}
        </AnimatePresence>

        {/* intro: the name resolves letter by letter while the camera drops into the street */}
        <AnimatePresence>
          {intro && (ready || !webgl) && (
            <motion.div
              key="intro"
              exit={{ opacity: 0, y: -24 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col gap-8 px-4 pb-8 md:px-10 md:pb-12"
            >
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.8, delay: reduced ? 0 : 1.1 }}
                className="text-label text-muted"
              >
                Perception · Quant · Systems — Bengaluru, IN
              </motion.p>
              {/* the name is the first thing you read: whole, huge, no marquee crop */}
              <h1 aria-label={`${profile.name}: ${profile.headline}`} className="-mt-4 leading-[0.82]">
                <LineReveal
                  onMount
                  delay={reduced ? 0 : 1.25}
                  lines={[
                    <span key="b" className="text-[clamp(4.5rem,15vw,15rem)] font-extrabold tracking-[-0.045em] [font-stretch:125%]">
                      Bhavya
                    </span>,
                    <span key="g" className="serif-i pl-[0.08em] text-[clamp(4.5rem,15vw,15rem)] text-hot">
                      Garg
                    </span>,
                  ]}
                />
              </h1>
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 1, delay: reduced ? 0 : 1.7, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-wrap items-end justify-between gap-6"
              >
                <p className="max-w-[34ch] text-lg leading-snug md:text-2xl">{profile.headline}</p>
                <div className="pointer-events-auto flex items-center gap-6">
                  <span className="text-label text-muted">Scroll to skate ↓</span>
                  <button
                    type="button"
                    onClick={skip}
                    className="text-label rounded-deck border border-line px-4 py-2 text-fg transition-colors duration-[var(--dur-fast)] hover:border-fg"
                  >
                    Skip the ride →
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* telemetry: live skater speed, written straight to the DOM each frame */}
        <Telemetry active={active} total={districts.length} />

        {/* district panel: the one glass surface on the site */}
        <AnimatePresence mode="wait">
          {p && (
            <motion.article
              key={p.slug}
              initial={{ opacity: 0, x: -24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-x-4 bottom-4 flex max-w-xl flex-col gap-3 border border-line bg-bg/85 p-5 backdrop-blur-md md:inset-x-auto md:gap-5 md:bottom-10 md:left-10 md:p-8"
            >
              <span className="text-label text-muted">
                <span className="text-hot">▲</span> District {String(active + 1).padStart(2, "0")} /{" "}
                {String(districts.length).padStart(2, "0")}
              </span>
              {p.award && <AwardLine>{p.award}</AwardLine>}
              <h2 className="text-h2 md:text-h1">{p.name}</h2>
              <p className="text-body line-clamp-3 text-muted md:line-clamp-none">{p.tagline}</p>
              {p.metrics.length > 0 && (
                <div className="flex flex-wrap gap-x-10 gap-y-4">
                  {p.metrics.map((m) => (
                    <Readout key={m.label} {...m} />
                  ))}
                </div>
              )}
              <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                {LIVE[p.slug] && (
                  <button
                    type="button"
                    onClick={() => openDistrict(active)}
                    className="text-label rounded-deck bg-hot px-4 py-2 text-on-hot transition-transform duration-[var(--dur-fast)] active:scale-95"
                  >
                    ▶ Run it live
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => navigateWithCurtain(`/work/${p.slug}`, p.name)}
                  className="text-label rounded-deck border border-line px-4 py-2 text-fg transition-colors duration-[var(--dur-fast)] hover:border-fg"
                >
                  Case study →
                </button>
                {p.repo && <Button variant="link" href={p.repo}>Code</Button>}
              </div>
            </motion.article>
          )}
        </AnimatePresence>

        {/* district rail */}
        <nav aria-label="Jump to a district" className="absolute right-4 top-1/2 hidden -translate-y-1/2 flex-col gap-1 md:right-10 md:flex">
          {districts.map((d, i) => (
            <button
              key={d.slug}
              type="button"
              onClick={() => jumpTo(i)}
              aria-current={i === active ? "true" : undefined}
              className={`text-label flex items-center justify-end gap-3 py-1 text-right transition-colors duration-[var(--dur-fast)] ${
                i === active ? "text-fg" : "text-muted hover:text-fg"
              }`}
            >
              {d.name}
              <span className={`h-px transition-all duration-[var(--dur-base)] ${i === active ? "w-8 bg-hot" : "w-4 bg-line"}`} />
            </button>
          ))}
        </nav>
      </div>
    </section>
  );
}
