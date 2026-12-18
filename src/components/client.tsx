"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import Lenis from "lenis";
import { motion } from "motion/react";
import { cityState } from "@/components/city/state";

/* ---------- smooth scroll ---------- */

let lenis: Lenis | null = null;

/** Scroll through Lenis when it's running so programmatic jumps glide like wheel scrolls. */
export function scrollToY(top: number, instant = false) {
  if (lenis) lenis.scrollTo(top, { immediate: instant, duration: 1.6 });
  else window.scrollTo({ top, behavior: instant ? "auto" : "smooth" });
}

export function SmoothScroll() {
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) return;
    lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, autoRaf: true });
    // Lenis caches the scroll limit; the page keeps growing after mount (city height, fonts,
    // reveals), and a stale limit stops scrolling dead partway down. Re-measure on every change.
    const ro = new ResizeObserver(() => lenis?.resize());
    ro.observe(document.body);
    return () => {
      ro.disconnect();
      lenis?.destroy();
      lenis = null;
    };
  }, [reduced]);
  return null;
}

/* ---------- reveal on scroll ---------- */

export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -12% 0px" }}
      transition={{ duration: 0.7, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

/* ---------- sensor reticle cursor (fine pointers only) ---------- */

export function Reticle() {
  const ring = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced || !window.matchMedia("(pointer: fine)").matches) return;
    const el = ring.current;
    if (!el) return;
    document.documentElement.classList.add("has-reticle");
    let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y, scale = 1, target = 1, raf = 0;
    const move = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      target = (e.target as Element | null)?.closest("a, button") ? 1.8 : 1;
      el.style.opacity = "1";
    };
    const leave = () => (el.style.opacity = "0");
    const tick = () => {
      cx += (x - cx) * 0.22;
      cy += (y - cy) * 0.22;
      scale += (target - scale) * 0.18;
      el.style.transform = `translate3d(${cx}px, ${cy}px, 0) translate(-50%, -50%) scale(${scale})`;
      if (label.current) label.current.textContent = `${Math.round(x)} · ${Math.round(y)}`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    window.addEventListener("pointermove", move);
    document.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", leave);
      document.documentElement.classList.remove("has-reticle");
    };
  }, [reduced]);

  return (
    <div
      ref={ring}
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 z-[100] hidden opacity-0 transition-opacity duration-[var(--dur-base)] [@media(pointer:fine)]:block"
    >
      <div className="relative h-7 w-7 rounded-full border border-scan">
        <span className="absolute left-1/2 top-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-hot" />
        <span className="absolute -top-1.5 left-1/2 h-1.5 w-px -translate-x-1/2 bg-scan" />
        <span className="absolute -bottom-1.5 left-1/2 h-1.5 w-px -translate-x-1/2 bg-scan" />
        <span className="absolute -left-1.5 top-1/2 h-px w-1.5 -translate-y-1/2 bg-scan" />
        <span className="absolute -right-1.5 top-1/2 h-px w-1.5 -translate-y-1/2 bg-scan" />
      </div>
      <span ref={label} className="text-label absolute left-6 top-6 whitespace-nowrap text-[10px] text-muted" />
    </div>
  );
}

/* ---------- procedural skate sound (Web Audio, no files) ---------- */

type Audio = { ctx: AudioContext; roll: GainNode; band: BiquadFilterNode; rumble: GainNode; raf: number };

function startAudio(): Audio {
  const ctx = new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
  // two seconds of brown-ish noise, looped: the source for wheel roll and road rumble
  const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const ch = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < ch.length; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    ch[i] = last * 3.5;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.Q.value = 0.8;
  const roll = ctx.createGain();
  roll.gain.value = 0;
  const low = ctx.createBiquadFilter();
  low.type = "lowpass";
  low.frequency.value = 120;
  const rumble = ctx.createGain();
  rumble.gain.value = 0;
  src.connect(band).connect(roll).connect(ctx.destination);
  src.connect(low).connect(rumble).connect(ctx.destination);
  src.start();
  const a: Audio = { ctx, roll, band, rumble, raf: 0 };
  const tick = () => {
    const s = cityState.speed;
    const now = ctx.currentTime;
    a.roll.gain.setTargetAtTime(s * 0.35, now, 0.08);
    a.rumble.gain.setTargetAtTime(s * 0.6, now, 0.12);
    a.band.frequency.setTargetAtTime(300 + s * 1200, now, 0.1);
    a.raf = requestAnimationFrame(tick);
  };
  tick();
  return a;
}

function stopAudio(a: Audio | null) {
  if (!a) return;
  cancelAnimationFrame(a.raf);
  a.ctx.close();
}

export function SoundToggle() {
  const [wanted, setWanted] = useState(false);
  const night = useTheme() === "night";
  const audio = useRef<Audio | null>(null);
  const on = wanted && night;

  // the sound only exists while the city does
  useEffect(() => {
    if (!on) return;
    audio.current = startAudio();
    return () => {
      stopAudio(audio.current);
      audio.current = null;
    };
  }, [on]);

  if (!night) return null;
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => setWanted(!wanted)}
      className="text-label hidden px-1 py-1.5 text-muted transition-colors duration-[var(--dur-fast)] hover:text-fg sm:inline"
    >
      Sound {on ? "on" : "off"}
    </button>
  );
}

type Theme = "night" | "day";

// The saved theme is applied before first paint by the inline script in layout.tsx;
// components read it from <html data-theme> through this store.
function subscribeTheme(cb: () => void) {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => mo.disconnect();
}

export function useTheme(): Theme {
  return useSyncExternalStore(
    subscribeTheme,
    () => (document.documentElement.dataset.theme === "day" ? "day" : "night"),
    () => "night",
  );
}

export function useReducedMotion() {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

/** Night = the LiDAR city. Day = Recruiter mode. */
export function ThemeToggle() {
  const theme = useTheme();

  function apply(t: Theme) {
    document.documentElement.dataset.theme = t;
    try {
      localStorage.setItem("theme", t);
    } catch {}
  }

  return (
    <button
      type="button"
      onClick={() => apply(theme === "night" ? "day" : "night")}
      aria-pressed={theme === "day"}
      className="text-label rounded-sm border border-line px-3 py-1.5 text-fg transition-colors duration-[var(--dur-fast)] hover:border-fg"
    >
      {theme === "night" ? "Recruiter mode" : "Night scan"}
    </button>
  );
}

/**
 * 2D preview of the LiDAR city motif: a skyline sampled as sensor returns,
 * points fade with range, and an orange skate trail runs along the street.
 * Drawn once (plus on resize); the real 3D city replaces this on the home page.
 */
export function SkylineScan({ height = 260 }: { height?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      canvas.width = w * dpr;
      canvas.height = height * dpr;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.scale(dpr, dpr);
      const css = getComputedStyle(document.documentElement);
      const scan = css.getPropertyValue("--scan").trim();
      const hot = css.getPropertyValue("--hot").trim();
      ctx.clearRect(0, 0, w, height);

      // deterministic pseudo-random so the skyline is stable between renders
      let seed = 7;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const street = height - 28;

      ctx.fillStyle = scan;
      let x = 0;
      while (x < w) {
        const bw = 18 + rnd() * 46;
        const bh = 30 + rnd() * (street - 50);
        const range = rnd(); // farther buildings return fewer, dimmer points
        const density = 0.18 + (1 - range) * 0.5;
        for (let px = x; px < x + bw; px += 3) {
          for (let py = street - bh; py < street; py += 3) {
            const edge = px - x < 3 || x + bw - px < 3 || py - (street - bh) < 3;
            if (edge || rnd() < density * 0.35) {
              ctx.globalAlpha = (edge ? 0.9 : 0.45) * (1 - range * 0.6);
              ctx.fillRect(px, py, 1.2, 1.2);
            }
          }
        }
        x += bw + 4 + rnd() * 10;
      }
      // ground returns
      for (let gx = 0; gx < w; gx += 2) {
        ctx.globalAlpha = 0.25 + rnd() * 0.3;
        ctx.fillRect(gx, street + 2 + rnd() * 20, 1, 1);
      }
      // skate trail
      ctx.globalAlpha = 1;
      ctx.strokeStyle = hot;
      ctx.lineWidth = 2;
      ctx.beginPath();
      const end = w * 0.62;
      for (let tx = 0; tx <= end; tx += 4) {
        const ty = street + 12 + Math.sin(tx / 40) * 4;
        if (tx === 0) ctx.moveTo(tx, ty);
        else ctx.lineTo(tx, ty);
      }
      ctx.stroke();
      ctx.fillStyle = hot;
      ctx.beginPath();
      ctx.arc(end, street + 12 + Math.sin(end / 40) * 4, 4, 0, Math.PI * 2);
      ctx.fill();
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(canvas);
    const mo = new MutationObserver(draw); // redraw when the theme flips
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      ro.disconnect();
      mo.disconnect();
    };
  }, [height]);

  return (
    <canvas
      ref={ref}
      style={{ height }}
      className="block w-full"
      role="img"
      aria-label="A city skyline drawn as LiDAR points with an orange skate trail along the street"
    />
  );
}

/** Adds the one-time scan sweep when the block first enters the viewport. */
export function ScanReveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--sweep-h", `${el.offsetHeight}px`);
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setDone(true);
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className={`scan-sweep ${done ? "is-scanned" : ""} ${className}`}>
      {children}
    </div>
  );
}
