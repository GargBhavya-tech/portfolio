"use client";

import { useEffect, useRef, useState, type ComponentProps, type MouseEvent, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useMotionValue, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import type { Project } from "@/content/profile";
import { useReducedMotion } from "@/components/client";
import { toRoute, withBase } from "@/lib/paths";

const EASE = [0.16, 1, 0.3, 1] as const;

/* ============ LineReveal: each line rises out of a mask, staggered (in view, or on mount) ============ */

export function LineReveal({
  lines,
  className = "",
  lineClassName = "",
  delay = 0,
  onMount = false,
}: {
  lines: ReactNode[];
  className?: string;
  lineClassName?: string;
  delay?: number;
  /** animate immediately instead of when scrolled into view */
  onMount?: boolean;
}) {
  return (
    <span className={`block ${className}`}>
      {lines.map((l, i) => (
        <span key={i} className="block overflow-hidden pb-[0.06em]">
          <motion.span
            className={`block ${lineClassName}`}
            initial={{ y: "110%" }}
            {...(onMount ? { animate: { y: 0 } } : { whileInView: { y: 0 }, viewport: { once: true, margin: "0px 0px -10% 0px" } })}
            transition={{ duration: 1, delay: delay + i * 0.09, ease: EASE }}
          >
            {l}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

/* ============ Page transitions: a curtain wipes over, the route changes, the curtain lifts ============ */

const nav = new EventTarget();
type Go = { href: string; path: string; label: string };

/** Programmatic version of TransitionLink (command bar, keyboard shortcuts). */
export function navigateWithCurtain(href: string, label: string) {
  const url = new URL(withBase(href), location.href);
  if (url.pathname === location.pathname || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    location.href = url.href;
    return;
  }
  nav.dispatchEvent(new CustomEvent<Go>("go", { detail: { href, path: toRoute(url.pathname), label } }));
}

/** A link that plays the curtain before navigating to another page. Same-page and modified clicks behave normally. */
export function TransitionLink({
  href,
  label,
  className,
  children,
  ...rest
}: { href: string; label: string; className?: string; children: ReactNode } & Omit<ComponentProps<"a">, "href" | "onClick">) {
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    const url = new URL(withBase(href), location.href);
    if (url.pathname === location.pathname) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    e.preventDefault();
    nav.dispatchEvent(new CustomEvent<Go>("go", { detail: { href, path: toRoute(url.pathname), label } }));
  };
  return (
    <a href={withBase(href)} onClick={onClick} className={className} {...rest}>
      {children}
    </a>
  );
}

/** Mounted once in the root layout. */
export function Curtain() {
  const router = useRouter();
  const pathname = usePathname();
  const [go, setGo] = useState<Go | null>(null);
  const arrived = go !== null && toRoute(pathname) === go.path;

  useEffect(() => {
    const on = (e: Event) => setGo((e as CustomEvent<Go>).detail);
    nav.addEventListener("go", on);
    return () => nav.removeEventListener("go", on);
  }, []);

  return (
    <AnimatePresence>
      {go && (
        <motion.div
          key={go.path}
          aria-hidden
          className="fixed inset-0 z-[150] flex items-center justify-center bg-hot text-on-hot"
          initial={{ y: "100%" }}
          animate={{ y: arrived ? "-100%" : "0%" }}
          transition={{ duration: 0.75, ease: [0.76, 0, 0.24, 1] }}
          onAnimationComplete={() => {
            if (!arrived) router.push(go.href, { scroll: !go.href.includes("#") });
            else setGo(null);
          }}
        >
          <span className="text-[clamp(2.5rem,7vw,6rem)] font-extrabold tracking-[-0.03em] [font-stretch:115%]">{go.label}</span>
          <svg className="absolute left-0 top-full h-[14vh] w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            <path d="M0 0 Q50 100 100 0 Z" className="fill-hot" />
          </svg>
          <svg className="absolute bottom-full left-0 h-[14vh] w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            <path d="M0 100 Q50 0 100 100 Z" className="fill-hot" />
          </svg>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ============ LiteYouTube: a thumbnail until clicked, so the page doesn't pay for an iframe up front ============ */

export function LiteYouTube({ id, title }: { id: string; title: string }) {
  const [play, setPlay] = useState(false);
  if (play)
    return (
      <iframe
        className="absolute inset-0 h-full w-full"
        src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
        title={title}
        allow="autoplay; encrypted-media; picture-in-picture"
        allowFullScreen
      />
    );
  return (
    <button type="button" onClick={() => setPlay(true)} className="group absolute inset-0 h-full w-full" aria-label={`Play video: ${title}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- remote YouTube thumbnail; the image optimiser adds nothing here */}
      <img
        src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`}
        alt=""
        className="h-full w-full object-cover opacity-80 transition-opacity duration-[var(--dur-base)] group-hover:opacity-100"
      />
      <span className="absolute left-1/2 top-1/2 flex h-24 w-24 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-hot text-on-hot transition-transform duration-[var(--dur-base)] group-hover:scale-110">
        <svg aria-hidden width="22" height="26" viewBox="0 0 22 26" className="fill-current">
          <path d="M0 0 L22 13 L0 26 Z" />
        </svg>
      </span>
    </button>
  );
}

/* ============ Preloader: "hello" in the languages around Bengaluru, then the curtain lifts ============ */

const HELLOS = ["Hello", "नमस्ते", "ನಮಸ್ಕಾರ", "Hola", "Bonjour", "こんにちは", "Hallo", "Hello"];

export function Preloader() {
  const [i, setI] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem("seen-intro") === "1";
      sessionStorage.setItem("seen-intro", "1");
    } catch {}
    const skip = seen || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let k = 0;
    let t: ReturnType<typeof setTimeout>;
    const step = () => {
      k++;
      if (k >= HELLOS.length) setDone(true);
      else {
        setI(k);
        t = setTimeout(step, 150);
      }
    };
    // first word holds a beat longer, then the rest flick past
    t = setTimeout(skip ? () => setDone(true) : step, skip ? 0 : 520);
    return () => clearTimeout(t);
  }, []);

  return (
    <AnimatePresence>
      {!done && (
        <motion.div
          key="pre"
          aria-hidden
          className="fixed inset-0 z-[200] flex items-center justify-center bg-[#0c0e12] text-[#e8ecf1]"
          exit={{ y: "-100%" }}
          transition={{ duration: 0.9, ease: [0.76, 0, 0.24, 1] }}
        >
          <p className="flex items-center gap-4 text-4xl font-medium md:text-6xl">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5a1f]" />
            {HELLOS[i]}
          </p>
          {/* curved trailing edge, like the bottom of a lifting curtain */}
          <svg className="absolute left-0 top-full h-[18vh] w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            <path d="M0 0 Q50 100 100 0 Z" fill="#0c0e12" />
          </svg>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ============ Marquee: drifts on its own, speeds up and flips with scroll direction ============ */

export function Marquee({
  children,
  speed = 40,
  reverse = false,
  className = "",
}: {
  children: ReactNode;
  speed?: number;
  reverse?: boolean;
  className?: string;
}) {
  const track = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = track.current;
    if (!el || reduced) return;
    let x = 0, dir = reverse ? 1 : -1, boost = 0, lastY = window.scrollY, raf = 0, last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const y = window.scrollY;
      const dy = y - lastY;
      lastY = y;
      if (Math.abs(dy) > 0.5) dir = (dy > 0 ? -1 : 1) * (reverse ? -1 : 1);
      boost += (Math.min(Math.abs(dy) * 0.6, 40) - boost) * 0.1;
      const half = el.scrollWidth / 2;
      x += dir * (speed + boost * 8) * dt;
      if (x <= -half) x += half;
      if (x > 0) x -= half;
      el.style.transform = `translate3d(${x}px,0,0)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [speed, reverse, reduced]);

  return (
    <div className={`overflow-hidden whitespace-nowrap ${className}`}>
      <div ref={track} className="inline-flex will-change-transform">
        <div className="flex shrink-0 items-center">{children}</div>
        <div className="flex shrink-0 items-center" aria-hidden>
          {children}
        </div>
      </div>
    </div>
  );
}

/* ============ Magnetic: the element leans toward the pointer ============ */

export function Magnetic({ children, strength = 0.35, className = "" }: { children: ReactNode; strength?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const x = useSpring(useMotionValue(0), { stiffness: 180, damping: 14, mass: 0.4 });
  const y = useSpring(useMotionValue(0), { stiffness: 180, damping: 14, mass: 0.4 });
  return (
    <motion.div
      ref={ref}
      style={{ x, y }}
      className={`inline-block ${className}`}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse" || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        x.set((e.clientX - (r.left + r.width / 2)) * strength);
        y.set((e.clientY - (r.top + r.height / 2)) * strength);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.div>
  );
}

/** The big round call-to-action, magnetic, with a fill that rises on hover. */
export function RoundButton({ href, children, className = "" }: { href: string; children: ReactNode; className?: string }) {
  const newTab = href.startsWith("http");
  return (
    <Magnetic strength={0.3}>
      <a
        href={href}
        {...(newTab ? { target: "_blank", rel: "noreferrer" } : {})}
        className={`group relative flex h-36 w-36 items-center justify-center overflow-hidden rounded-full bg-hot text-center font-semibold text-on-hot md:h-44 md:w-44 ${className}`}
      >
        <span className="absolute inset-0 translate-y-full rounded-full bg-fg transition-transform duration-[var(--dur-slow)] ease-[var(--ease-out)] group-hover:translate-y-0" />
        <span className="relative transition-colors duration-[var(--dur-slow)] group-hover:text-bg">{children}</span>
      </a>
    </Magnetic>
  );
}

/* ============ WordReveal: words light up as the paragraph scrolls through view ============ */

export type Segment = { text: string; serif?: boolean; hot?: boolean };

function Word({ children, progress, range, className }: { children: string; progress: MotionValue<number>; range: [number, number]; className?: string }) {
  const opacity = useTransform(progress, range, [0.14, 1]);
  return (
    <motion.span style={{ opacity }} className={className}>
      {children}{" "}
    </motion.span>
  );
}

export function WordReveal({ segments, className = "" }: { segments: Segment[]; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.45"] });
  const words = segments.flatMap((s) => s.text.split(" ").filter(Boolean).map((w) => ({ w, s })));
  return (
    <p ref={ref} className={className}>
      {words.map(({ w, s }, i) => (
        <Word
          key={i}
          progress={scrollYProgress}
          range={[i / words.length, (i + 1) / words.length]}
          className={`${s.serif ? "serif-i" : ""} ${s.hot ? "text-hot" : ""}`}
        >
          {w}
        </Word>
      ))}
    </p>
  );
}

/* ============ Glyph: point-art portrait of each project, drawn from what it does ============ */

type Draw = (c: CanvasRenderingContext2D, w: number, h: number, scan: string, hot: string, r: () => number) => void;

const dot = (c: CanvasRenderingContext2D, x: number, y: number, s = 1.4) => c.fillRect(x, y, s, s);

const glyphs: Record<string, Draw> = {
  secondsense: (c, w, h, scan, hot) => {
    const cx = w / 2, cy = h * 0.82;
    c.fillStyle = scan;
    [0.18, 0.3, 0.42].forEach((R, k) => {
      const rad = R * w;
      for (let a = Math.PI; a <= Math.PI * 2; a += 0.022 - k * 0.004) dot(c, cx + Math.cos(a) * rad, cy + Math.sin(a) * rad * 0.9);
    });
    c.fillStyle = hot;
    for (let k = 1; k <= 4; k++) for (let a = 0; a < Math.PI * 2; a += 0.03) dot(c, cx + Math.cos(a) * (w * 0.45 + k * 14), cy + Math.sin(a) * (k * 5 + 8), 1.1);
  },
  drishti: (c, w, h, scan, hot) => {
    const cx = w / 2, cy = h * 0.6;
    c.fillStyle = scan;
    for (let r = 4; r < w * 0.6; ) {
      const cell = 2.4 + r * 0.06;
      for (let a = 0; a < Math.PI * 2; a += cell / r) {
        dot(c, cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.38 + Math.sin(a * 3 + r * 0.04) * 4);
      }
      r += cell;
    }
    c.fillStyle = hot;
    for (let a = 0; a < Math.PI * 2; a += 0.15) for (let r = 2; r < 16; r += 3) dot(c, cx + w * 0.18 + Math.cos(a) * r, cy + h * 0.12 + Math.sin(a) * r * 0.4, 1.6);
  },
  chronosfeed: (c, w, h, scan, hot, r) => {
    const x0 = w * 0.38, x1 = w * 0.62, top = h * 0.14, bot = h * 0.95;
    c.fillStyle = scan;
    for (let y = top; y < bot; y += 3) { dot(c, x0, y); dot(c, x1, y); }
    for (let y = top; y < bot; y += 18) for (let x = x0; x < x1; x += 4) dot(c, x, y);
    c.fillStyle = hot;
    for (let col = 0; col < 7; col++) for (let k = 0; k < 14; k++) dot(c, x0 + 8 + col * ((x1 - x0 - 16) / 6), top + r() * (bot - top), 2);
    c.fillStyle = scan;
    for (let k = 1; k <= 3; k++) for (let a = 0; a < Math.PI * 2; a += 0.04) dot(c, w / 2 + Math.cos(a) * k * 26, top - 6 + Math.sin(a) * k * 5);
  },
  urbanpulse: (c, w, h, scan, hot, r) => {
    const nodes = Array.from({ length: 12 }, () => [w * (0.12 + r() * 0.76), h * (0.18 + r() * 0.7)]);
    c.fillStyle = scan;
    for (let e = 0; e < 28; e++) {
      const a = nodes[Math.floor(r() * 12)], b = nodes[Math.floor(r() * 12)];
      const mx = (a[0] + b[0]) / 2, my = Math.min(a[1], b[1]) - 30;
      for (let f = 0; f <= 1; f += 0.02) {
        const g = 1 - f;
        dot(c, g * g * a[0] + 2 * g * f * mx + f * f * b[0], g * g * a[1] + 2 * g * f * my + f * f * b[1], 1.1);
      }
    }
    c.fillStyle = hot;
    nodes.forEach(([x, y]) => { for (let a = 0; a < Math.PI * 2; a += 0.3) for (let rr = 1; rr < 6; rr += 1.5) dot(c, x + Math.cos(a) * rr, y + Math.sin(a) * rr, 1.5); });
  },
  traced: (c, w, h, scan, hot) => {
    const lx = w * 0.2, ly = h * 0.2;
    c.fillStyle = scan;
    for (let y = ly; y < h; y += 3) dot(c, w * 0.14, y);
    for (let x = w * 0.1; x < lx + 20; x += 2) { dot(c, x, ly - 8); dot(c, x, ly + 8); }
    const corners = [[w * 0.55, h * 0.75], [w * 0.95, h * 0.62], [w * 0.62, h * 0.98], [w * 0.98, h * 0.88]];
    c.fillStyle = hot;
    corners.forEach(([x, y]) => { for (let f = 0; f <= 1; f += 0.012) dot(c, lx + 20 + (x - lx - 20) * f, ly + (y - ly) * f, 1.3); });
    const q = [0, 1, 3, 2, 0];
    for (let k = 0; k < 4; k++) {
      const [ax, ay] = corners[q[k]], [bx, by] = corners[q[k + 1]];
      for (let f = 0; f <= 1; f += 0.01) dot(c, ax + (bx - ax) * f, ay + (by - ay) * f, 1.3);
    }
  },
  "phantom-echo": (c, w, h, scan, hot, r) => {
    c.fillStyle = scan;
    for (let y = h * 0.1; y < h * 0.95; y += 3) if (r() < 0.7) dot(c, w * 0.42, y);
    for (let k = 0; k < 2600; k++) {
      const t = r() * Math.PI * 2;
      const rr = Math.min(w, h) * 0.18 + 12 * Math.cos(3 * t);
      const x = w * 0.68 + rr * Math.cos(2 * t), y = h * 0.52 + rr * Math.sin(2 * t) * 0.8;
      const imagined = x > w * 0.68;
      if (imagined && r() < 0.5) continue;
      c.fillStyle = imagined ? hot : scan;
      dot(c, x + (r() - 0.5) * (imagined ? 9 : 2), y + (r() - 0.5) * (imagined ? 9 : 2), 1.2);
    }
    c.fillStyle = scan;
    for (let k = 1; k <= 4; k++) for (let a = -1; a <= 1; a += 0.03) dot(c, w * 0.22 + Math.cos(a) * k * 12, h * 0.52 + Math.sin(a) * k * 12, 1.1);
  },
};

const skyline: Draw = (c, w, h, scan, hot, r) => {
  c.fillStyle = scan;
  let x = 0;
  while (x < w) {
    const bw = 14 + r() * 30, bh = 20 + r() * (h * 0.7);
    for (let px = x; px < x + bw; px += 3)
      for (let py = h - bh; py < h; py += 3) if (px - x < 3 || x + bw - px < 3 || py - (h - bh) < 3 || r() < 0.08) dot(c, px, py, 1.1);
    x += bw + 4;
  }
  c.fillStyle = hot;
  for (let tx = 0; tx < w * 0.6; tx += 2) dot(c, tx, h - 6 + Math.sin(tx / 30) * 2, 1.6);
};

export function Glyph({ slug, className = "", seed = 7 }: { slug: string; className?: string; seed?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      const c = canvas.getContext("2d");
      if (!c) return;
      c.scale(dpr, dpr);
      const css = getComputedStyle(canvas);
      let s = seed;
      const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      (glyphs[slug] ?? skyline)(c, w, h, css.getPropertyValue("--scan").trim(), css.getPropertyValue("--hot").trim(), r);
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(canvas);
    const mo = new MutationObserver(draw);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      ro.disconnect();
      mo.disconnect();
    };
  }, [slug, seed]);
  return <canvas ref={ref} aria-hidden className={`block h-full w-full ${className}`} />;
}

/* ============ Work index: big rows, a preview that follows the cursor ============ */

export function WorkIndex({ items }: { items: (Project & { category: string; year: string })[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const x = useSpring(0, { stiffness: 220, damping: 26 });
  const y = useSpring(0, { stiffness: 220, damping: 26 });
  const list = useRef<HTMLDivElement>(null);

  // scrolling the list away under a still mouse never fires pointerleave, so watch visibility too
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => !e.isIntersecting && setHover(null));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={list}
      className="relative"
      onPointerLeave={() => setHover(null)}
      onPointerMove={(e) => {
        x.set(e.clientX);
        y.set(e.clientY);
      }}
    >
      <div className="text-label hidden grid-cols-[1fr_18rem_5rem] border-b border-line pb-4 text-muted md:grid">
        <span>Project</span>
        <span>Discipline</span>
        <span className="text-right">Year</span>
      </div>
      <ul>
        {items.map((p, i) => (
          <li key={p.slug} onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)}>
            <TransitionLink
              href={`/work/${p.slug}`}
              label={p.name}
              className={`group grid items-baseline gap-2 border-b border-line py-8 transition-opacity duration-[var(--dur-base)] md:grid-cols-[1fr_18rem_5rem] md:py-12 ${
                hover !== null && hover !== i ? "md:opacity-35" : ""
              }`}
            >
              <span className="text-h1 transition-transform duration-[var(--dur-slow)] ease-[var(--ease-out)] md:group-hover:translate-x-4">
                {p.name}
              </span>
              <span className="text-muted">{p.category}</span>
              <span className="text-label text-muted md:text-right">{p.year}</span>
              {/* mobile: the preview sits inline */}
              <span className="mt-4 block h-40 border border-line md:hidden">
                <Glyph slug={p.slug} />
              </span>
            </TransitionLink>
          </li>
        ))}
      </ul>

      {/* desktop: floating preview */}
      <motion.div
        aria-hidden
        style={{ x, y }}
        className="pointer-events-none fixed left-0 top-0 z-40 hidden md:block"
        initial={{ scale: 0 }}
        animate={{ scale: hover === null ? 0 : 1 }}
        transition={{ duration: 0.35, ease: EASE }}
      >
        <div className="-translate-x-1/2 -translate-y-1/2">
          <div className="relative h-[260px] w-[360px] overflow-hidden border border-line bg-bg">
            {items.map((p, i) => (
              <div
                key={p.slug}
                className="absolute inset-0 transition-transform duration-[var(--dur-slow)] ease-[var(--ease-out)]"
                style={{ transform: `translateY(${(i - (hover ?? 0)) * 100}%)` }}
              >
                <Glyph slug={p.slug} />
                <span className="text-label absolute bottom-3 left-3 text-muted">{p.metrics[0]?.value ?? p.category}</span>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
}

/* ============ Horizontal gallery: vertical scroll drives a sideways track (desktop) ============ */

export function HorizontalGallery({ children, title }: { children: ReactNode; title: ReactNode }) {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [dist, setDist] = useState(0);
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });
  const xRaw = useTransform(scrollYProgress, [0, 1], [0, -dist]);
  const x = useSpring(xRaw, { stiffness: 120, damping: 30 });

  useEffect(() => {
    const measure = () => {
      const t = track.current;
      if (!t) return;
      setDist(window.innerWidth >= 768 ? Math.max(0, t.scrollWidth - window.innerWidth) : 0);
    };
    const ro = new ResizeObserver(measure);
    if (track.current) ro.observe(track.current);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  return (
    <section ref={section} style={{ height: dist ? `calc(100vh + ${dist}px)` : undefined }} className="relative">
      <div className={dist ? "sticky top-0 flex h-screen flex-col justify-center gap-10 overflow-hidden" : "flex flex-col gap-10"}>
        <div className="px-4 md:px-10">{title}</div>
        <motion.div
          ref={track}
          style={dist ? { x } : undefined}
          className={`flex gap-4 px-4 md:px-10 ${dist ? "w-max" : "snap-x snap-mandatory overflow-x-auto pb-4"}`}
        >
          {children}
        </motion.div>
      </div>
    </section>
  );
}

/* ============ Floating menu: appears once the header scrolls away ============ */

export function FloatingMenu({ links, socials }: { links: { label: string; href: string }[]; socials: { label: string; href: string }[] }) {
  const [show, setShow] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const on = () => setShow(window.scrollY > window.innerHeight * 0.6);
    const raf = requestAnimationFrame(on);
    window.addEventListener("scroll", on, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", on);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  return (
    <>
      <AnimatePresence>
        {(show || open) && (
          <motion.div
            className="fixed right-4 top-4 z-[90] md:right-8 md:top-6"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0 }}
            transition={{ duration: 0.35, ease: EASE }}
          >
            <Magnetic strength={0.25}>
              <button
                type="button"
                aria-expanded={open}
                aria-label={open ? "Close menu" : "Open menu"}
                onClick={() => setOpen(!open)}
                className="flex h-16 w-16 items-center justify-center rounded-full bg-hot text-on-hot md:h-20 md:w-20"
              >
                <span className="relative block h-3 w-6">
                  <span className={`absolute left-0 h-px w-6 bg-current transition-all duration-[var(--dur-base)] ${open ? "top-1.5 rotate-45" : "top-0"}`} />
                  <span className={`absolute left-0 h-px w-6 bg-current transition-all duration-[var(--dur-base)] ${open ? "top-1.5 -rotate-45" : "top-3"}`} />
                </span>
              </button>
            </Magnetic>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              className="fixed inset-0 z-[80] bg-black/50"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            />
            <motion.nav
              aria-label="Menu"
              className="fixed inset-y-0 right-0 z-[85] flex w-full max-w-lg flex-col justify-between bg-[#0c0e12] px-10 pb-12 pt-32 text-[#e8ecf1] md:px-16"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}
            >
              <div className="flex flex-col gap-2">
                <span className="text-label mb-6 border-b border-white/15 pb-4 text-white/50">Navigation</span>
                {links.map((l, i) => (
                  <motion.a
                    key={l.href}
                    href={l.href}
                    onClick={() => setOpen(false)}
                    className="text-h1 hover:text-[#ff5a1f]"
                    initial={{ x: 60, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ duration: 0.6, delay: 0.15 + i * 0.06, ease: EASE }}
                  >
                    {l.label}
                  </motion.a>
                ))}
              </div>
              <div className="flex flex-col gap-3">
                <span className="text-label text-white/50">Socials</span>
                <div className="flex flex-wrap gap-6">
                  {socials.map((s) => (
                    <a key={s.href} href={s.href} target="_blank" rel="noreferrer" className="hover:text-[#ff5a1f]">
                      {s.label}
                    </a>
                  ))}
                </div>
              </div>
            </motion.nav>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

/* ============ Local time in Bengaluru ============ */

export function LocalTime() {
  const [t, setT] = useState("--:--");
  useEffect(() => {
    const fmt = () =>
      setT(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" }).format(new Date()));
    const first = setTimeout(fmt, 0);
    const id = setInterval(fmt, 20_000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);
  return <span className="tabular-nums">{t} IST</span>;
}

/* ============ CurveDown: the section's bottom edge bulges, then flattens as you scroll past ============ */

export function CurveDown() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const height = useTransform(scrollYProgress, [0, 0.8], ["14vh", "0vh"]);
  return (
    <div ref={ref} aria-hidden className="pointer-events-none relative z-10 h-0">
      <motion.div style={{ height }} className="absolute left-[-10%] top-0 w-[120%] rounded-b-[50%] bg-bg" />
    </div>
  );
}
