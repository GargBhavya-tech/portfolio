"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { profile, projects } from "@/content/profile";
import { scrollToY } from "@/components/client";
import { Marquee, navigateWithCurtain } from "@/components/fx";
import { ChronosDemo } from "@/components/lab/ChronosDemo";
import { CausalDemo } from "@/components/lab/CausalDemo";
import { closeWindow, focusWindow, openWindow, useWindows, type AppId } from "./store";

const EASE = [0.16, 1, 0.3, 1] as const;
const features = projects.filter((p) => p.tier === "feature");

/* ================= Windows ================= */

const APPS: Record<AppId, { title: string; status: string; body: () => ReactNode }> = {
  chronos: { title: "chronosfeed — live", status: "running in your browser", body: () => <ChronosDemo /> },
  causal: { title: "urbanpulse — causal graph", status: "interactive", body: () => <CausalDemo /> },
  help: { title: "help", status: "bhavyaOS", body: () => <Help /> },
};

function Window({ id, z, index }: { id: AppId; z: number; index: number }) {
  const app = APPS[id];
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const drag = useRef<{ dx: number; dy: number } | null>(null);

  return (
    <motion.section
      ref={ref}
      role="dialog"
      aria-label={app.title}
      onPointerDown={() => focusWindow(id)}
      initial={{ opacity: 0, scale: 0.96, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, y: 20 }}
      transition={{ duration: 0.35, ease: EASE }}
      style={{
        zIndex: 100 + z,
        ...(pos ? { left: pos.x, top: pos.y } : { left: `calc(50% - min(380px, 47vw) + ${index * 28}px)`, top: `calc(14vh + ${index * 28}px)` }),
      }}
      className="fixed flex max-h-[78vh] w-[min(760px,94vw)] flex-col border border-line bg-surface text-fg shadow-[0_30px_80px_-20px_rgba(0,0,0,0.6)] max-sm:!left-[3vw] max-sm:!top-auto max-sm:bottom-3"
    >
      <header
        className="flex cursor-grab touch-none items-center justify-between gap-4 border-b border-line px-4 py-2.5 active:cursor-grabbing"
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest("button")) return;
          const r = ref.current!.getBoundingClientRect();
          drag.current = { dx: e.clientX - r.left, dy: e.clientY - r.top };
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          setPos({
            x: Math.min(Math.max(e.clientX - drag.current.dx, -200), innerWidth - 120),
            y: Math.min(Math.max(e.clientY - drag.current.dy, 0), innerHeight - 60),
          });
        }}
        onPointerUp={() => (drag.current = null)}
      >
        <span className="text-label flex items-center gap-3">
          <span className="text-hot">●</span>
          {app.title}
        </span>
        <span className="flex items-center gap-4">
          <span className="text-label hidden text-muted sm:inline">{app.status}</span>
          <button type="button" onClick={() => closeWindow(id)} aria-label={`Close ${app.title}`} className="text-label px-1 text-muted hover:text-hot">
            ✕
          </button>
        </span>
      </header>
      <div className="overflow-auto p-5" data-lenis-prevent>
        {app.body()}
      </div>
    </motion.section>
  );
}

export function WindowLayer() {
  const wins = useWindows();
  return (
    <AnimatePresence>
      {wins.map((w, i) => (
        <Window key={w.id} id={w.id} z={w.z} index={i} />
      ))}
    </AnimatePresence>
  );
}

/* ================= Command bar ================= */

const cmdEvents = new EventTarget();
export const openCommandBar = () => cmdEvents.dispatchEvent(new Event("open"));

type Cmd = { k: string; label: string; run: () => void };

function jump(id: string) {
  const el = document.getElementById(id);
  if (el) scrollToY(el.getBoundingClientRect().top + window.scrollY);
}

function toggleTheme() {
  const next = document.documentElement.dataset.theme === "day" ? "night" : "day";
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem("theme", next);
  } catch {}
}

function useCommands(): Cmd[] {
  return useMemo(
    () => [
      { k: "chronos", label: "Run ChronosFeed live in your browser", run: () => openWindow("chronos") },
      { k: "causal", label: "Poke UrbanPulse's causal graph", run: () => openWindow("causal") },
      ...features.map((p) => ({ k: p.slug, label: `Case study: ${p.name}`, run: () => navigateWithCurtain(`/work/${p.slug}`, p.name) })),
      { k: "skate", label: "Back to the city (WASD to drive)", run: () => scrollToY(0) },
      { k: "work", label: "Jump to selected work", run: () => jump("work") },
      { k: "about", label: "Jump to about", run: () => jump("about") },
      { k: "awards", label: "Jump to the hall of fame", run: () => jump("recognition") },
      { k: "contact", label: "Jump to contact", run: () => jump("contact") },
      { k: "email", label: `Write to ${profile.email}`, run: () => (location.href = `mailto:${profile.email}`) },
      { k: "github", label: "Open GitHub", run: () => window.open(profile.links.github, "_blank", "noreferrer") },
      { k: "linkedin", label: "Open LinkedIn", run: () => window.open(profile.links.linkedin, "_blank", "noreferrer") },
      { k: "codeforces", label: "Open Codeforces", run: () => window.open(profile.links.codeforces, "_blank", "noreferrer") },
      { k: "recruiter", label: "Toggle recruiter mode", run: toggleTheme },
      { k: "help", label: "Commands and controls", run: () => openWindow("help") },
    ],
    [],
  );
}

export function CommandBar() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const commands = useCommands();
  const list = commands.filter((c) => (c.k + " " + c.label).toLowerCase().includes(q.trim().toLowerCase()));

  useEffect(() => {
    const show = () => {
      setQ("");
      setSel(0);
      setOpen(true);
    };
    const key = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.closest?.("input, textarea, [contenteditable]");
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        show();
      } else if (e.key === "Escape") setOpen(false);
    };
    cmdEvents.addEventListener("open", show);
    window.addEventListener("keydown", key);
    return () => {
      cmdEvents.removeEventListener("open", show);
      window.removeEventListener("keydown", key);
    };
  }, []);

  const run = (c?: Cmd) => {
    if (!c) return;
    setOpen(false);
    c.run();
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-[300] bg-black/50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          />
          <motion.div
            role="dialog"
            aria-label="Command bar"
            className="fixed left-1/2 top-[14vh] z-[301] w-[min(640px,94vw)] -translate-x-1/2 border border-line bg-surface text-fg"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25, ease: EASE }}
          >
            <div className="flex items-center gap-3 border-b border-line px-4">
              <span className="text-label text-hot">›</span>
              <input
                autoFocus
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setSel(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setSel((s) => Math.min(s + 1, list.length - 1));
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setSel((s) => Math.max(s - 1, 0));
                  } else if (e.key === "Enter") run(list[sel]);
                }}
                placeholder="type a command: chronos, work, contact, help…"
                aria-label="Command"
                className="text-label w-full bg-transparent py-4 text-base text-fg outline-none placeholder:text-muted"
              />
            </div>
            <ul className="max-h-[50vh] overflow-auto py-2" data-lenis-prevent>
              {list.map((c, i) => (
                <li key={c.k}>
                  <button
                    type="button"
                    onMouseEnter={() => setSel(i)}
                    onClick={() => run(c)}
                    className={`grid w-full grid-cols-[9rem_1fr] gap-4 px-4 py-2.5 text-left ${i === sel ? "bg-bg" : ""}`}
                  >
                    <span className={`text-label ${i === sel ? "text-hot" : "text-scan"}`}>{c.k}</span>
                    <span className="text-sm text-muted">{c.label}</span>
                  </button>
                </li>
              ))}
              {list.length === 0 && <li className="text-label px-4 py-3 text-muted">No command “{q}”. Try help.</li>}
            </ul>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

/** Bottom-left prompt so the command bar is discoverable without knowing the shortcut. */
export function Prompt() {
  return (
    <button
      type="button"
      onClick={openCommandBar}
      className="text-label fixed bottom-4 left-4 z-[70] hidden items-center gap-2 border border-line bg-surface/90 px-3 py-2 text-muted backdrop-blur hover:text-fg md:flex"
    >
      <span className="text-hot">›</span> press <kbd className="rounded-sm border border-line px-1.5 text-fg">/</kbd> for commands
    </button>
  );
}

/* ================= Ticker tape ================= */

const TAPE: { sym: string; last: string; chg: string; go: () => void }[] = [
  { sym: "SNSE", last: "100% SAFE-REFUSAL", chg: "iQOO WIN", go: () => navigateWithCurtain("/work/secondsense", "SecondSense") },
  { sym: "CHRN", last: "2.1M MSG/S", chg: "6.2× TCP", go: () => openWindow("chronos") },
  { sym: "URBP", last: "0.97 AUC", chg: "IEEE WIN", go: () => openWindow("causal") },
  { sym: "DRSH", last: "5→40 CM GRID", chg: "SIH '26", go: () => navigateWithCurtain("/work/drishti", "DRISHTI") },
  { sym: "TRCD", last: "7-LAYER PIPELINE", chg: "FINALIST", go: () => navigateWithCurtain("/work/traced", "T.R.A.C.E.D") },
  { sym: "PHEC", last: "0.957 F1@5CM", chg: "0.98 CM ERR", go: () => navigateWithCurtain("/work/phantom-echo", "Phantom-Echo Reveal") },
  { sym: "WQB", last: "GOLD", chg: "10K+ PTS", go: () => jump("recognition") },
  { sym: "CF", last: "1400+", chg: "SPECIALIST", go: () => window.open(profile.links.codeforces, "_blank", "noreferrer") },
];

export function Ticker() {
  return (
    <div className="fixed inset-x-0 top-0 z-[60] h-7 border-b border-line bg-bg/95 backdrop-blur">
      <Marquee speed={38} className="text-label h-7 leading-7">
        {TAPE.map((t) => (
          <button key={t.sym} type="button" onClick={t.go} className="flex items-center gap-2 px-5 hover:text-hot">
            <span className="font-medium text-fg">{t.sym}</span>
            <span className="text-scan">{t.last}</span>
            <span className="text-hot">▲ {t.chg}</span>
          </button>
        ))}
      </Marquee>
    </div>
  );
}

/* ================= Help ================= */

function Help() {
  const rows: [string, string][] = [
    ["W / ↑", "push forward in the city"],
    ["S / ↓", "brake, roll back"],
    ["Space", "ollie"],
    ["E", "open the district you're at"],
    ["/  or  Ctrl K", "command bar"],
    ["Esc", "close"],
    ["scroll", "autopilot: the skater rides for you"],
  ];
  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-muted">
        This site is a city you can skate, an OS you can command, and a lab where the projects run. Recruiter mode turns all of it into one fast,
        plain page.
      </p>
      <dl className="grid grid-cols-[9rem_1fr] gap-x-4 gap-y-2">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-label text-scan">{k}</dt>
            <dd className="text-sm">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="text-label text-muted">Try: chronos · causal · secondsense · contact</p>
    </div>
  );
}
