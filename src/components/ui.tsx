import type { ComponentProps, ReactNode } from "react";
import type { Metric, Project } from "@/content/profile";
import { withBase } from "@/lib/paths";

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");

/* ---------- Button ---------- */
type ButtonProps = {
  variant?: "primary" | "ghost" | "link";
  href?: string;
  children: ReactNode;
} & Omit<ComponentProps<"button">, "children">;

export function Button({ variant = "primary", href, className, children, ...rest }: ButtonProps) {
  const base =
    "inline-flex items-center gap-2 font-sans font-semibold transition-[background-color,color,border-color,transform] duration-[var(--dur-fast)] ease-[var(--ease-out)] active:scale-[0.97]";
  const styles = {
    // the only rounded element on the site: the "deck"
    primary: "rounded-deck bg-hot text-on-hot px-6 py-3 hover:brightness-110",
    ghost: "rounded-sm border border-line text-fg px-5 py-[11px] hover:border-fg",
    link: "text-scan underline decoration-1 underline-offset-4 hover:decoration-2",
  }[variant];
  const cls = cx(base, styles, className);
  if (href) {
    const external = href.startsWith("http");
    return (
      <a href={href} className={cls} {...(external ? { target: "_blank", rel: "noreferrer" } : {})}>
        {children}
      </a>
    );
  }
  return (
    <button className={cls} {...rest}>
      {children}
    </button>
  );
}

/* ---------- Pill link: outlined, fills on hover ---------- */
export function PillLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  const newTab = href.startsWith("http");
  return (
    <a
      href={withBase(href)}
      {...(newTab ? { target: "_blank", rel: "noreferrer" } : {})}
      className={cx(
        "group relative inline-flex items-center justify-center overflow-hidden rounded-deck border border-line px-8 py-5 text-center transition-colors duration-[var(--dur-slow)] hover:border-fg",
        className,
      )}
    >
      <span className="absolute inset-0 translate-y-full rounded-deck bg-fg transition-transform duration-[var(--dur-slow)] ease-[var(--ease-out)] group-hover:translate-y-0" />
      <span className="relative transition-colors duration-[var(--dur-slow)] group-hover:text-bg">{children}</span>
    </a>
  );
}

/* ---------- Topographic contour lines: terrain scan lines as a section background ---------- */
export function TopoLines({ seed = 3, className }: { seed?: number; className?: string }) {
  const paths = topoPaths(seed);
  return (
    <svg
      aria-hidden
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      className={cx("pointer-events-none absolute inset-0 h-full w-full", className)}
    >
      {paths.map((d, i) => (
        <path key={i} d={d} fill="none" stroke="var(--line)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  );
}

function topoPaths(seed: number) {
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const centers = Array.from({ length: 4 }, () => [r() * 1440, r() * 900, r() * 6]);
  const paths: string[] = [];
  for (const [cx0, cy0, ph] of centers) {
    for (let rad = 30; rad < 520; rad += 34) {
      let d = "";
      for (let i = 0; i <= 96; i++) {
        const a = (i / 96) * Math.PI * 2;
        const k = 1 + 0.2 * Math.sin(3 * a + ph) + 0.1 * Math.sin(5 * a + rad * 0.012 + ph) + 0.05 * Math.sin(9 * a + ph * 2);
        const x = cx0 + Math.cos(a) * rad * k * 1.35;
        const y = cy0 + Math.sin(a) * rad * k * 0.85;
        d += `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
      }
      paths.push(d + "Z");
    }
  }
  return paths;
}

/* ---------- Readout: how every metric is shown ---------- */
export function Readout({ label, value, size = "md" }: Metric & { size?: "md" | "lg" }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-label text-muted">{label}</span>
      <span
        className={cx(
          "font-sans font-bold text-scan tabular-nums [font-stretch:115%]",
          size === "lg" ? "text-5xl md:text-6xl" : "text-2xl md:text-3xl",
        )}
      >
        {value}
      </span>
    </div>
  );
}

/* ---------- Tag ---------- */
export function Tag({ children }: { children: ReactNode }) {
  return (
    <span className="text-label inline-block rounded-sm border border-line px-2 py-0.5 text-muted">
      {children}
    </span>
  );
}

/* ---------- Section header ---------- */
export function SectionHeader({ index, title, intro }: { index: string; title: string; intro?: string }) {
  return (
    <header className="grid gap-4 md:grid-cols-[6rem_1fr] md:gap-8">
      <span className="text-label pt-2 text-muted">{index}</span>
      <div className="flex flex-col gap-4">
        <h2 className="text-h1">{title}</h2>
        {intro && <p className="text-body max-w-[60ch] text-muted">{intro}</p>}
      </div>
    </header>
  );
}

/* ---------- Award line: chevron is the accent, text stays neutral ---------- */
export function AwardLine({ children }: { children: ReactNode }) {
  return (
    <p className="text-label flex items-center gap-2 text-fg">
      <svg aria-hidden width="10" height="10" viewBox="0 0 10 10" className="shrink-0 fill-hot">
        <path d="M0 0 L10 5 L0 10 Z" />
      </svg>
      {children}
    </p>
  );
}

/* ---------- District marker ---------- */
export function DistrictMarker({ code, coord }: { code: string; coord: string }) {
  return (
    <span className="text-label inline-flex items-center gap-2 text-muted">
      <span className="text-hot">▲</span>
      {code} · {coord}
    </span>
  );
}

/* ---------- Project cards ---------- */
function ProjectLinks({ p }: { p: Project }) {
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-2">
      {p.repo && <Button variant="link" href={p.repo}>Code</Button>}
      {p.links?.map((l) => (
        <Button key={l.href} variant="link" href={l.href}>
          {l.label}
        </Button>
      ))}
    </div>
  );
}

export function ProjectFeature({ p, index }: { p: Project; index: number }) {
  return (
    <article className="grid gap-8 border-t border-line pt-8 md:grid-cols-[6rem_1fr] md:gap-8">
      <span className="text-label text-muted">{String(index).padStart(2, "0")}</span>
      <div className="flex flex-col gap-6">
        {p.award && <AwardLine>{p.award}</AwardLine>}
        <h3 className="text-h2">{p.name}</h3>
        <p className="text-body max-w-[58ch] text-muted">{p.tagline}</p>
        {p.metrics.length > 0 && (
          <div className="flex flex-wrap gap-x-12 gap-y-6">
            {p.metrics.map((m) => (
              <Readout key={m.label} {...m} />
            ))}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          {p.stack.map((s) => (
            <Tag key={s}>{s}</Tag>
          ))}
        </div>
        <ProjectLinks p={p} />
      </div>
    </article>
  );
}

export function ProjectCard({ p }: { p: Project }) {
  return (
    <article className="flex w-full flex-col gap-4 border border-line bg-surface p-6 transition-colors duration-[var(--dur-fast)] hover:border-muted">
      {p.award && <AwardLine>{p.award}</AwardLine>}
      <h3 className="text-h3">{p.name}</h3>
      <p className="text-body text-muted">{p.tagline}</p>
      {p.metrics[0] && <Readout {...p.metrics[0]} />}
      <div className="mt-auto flex flex-wrap gap-2 pt-2">
        {p.stack.slice(0, 4).map((s) => (
          <Tag key={s}>{s}</Tag>
        ))}
      </div>
      <ProjectLinks p={p} />
    </article>
  );
}

export function ProjectRow({ p }: { p: Project }) {
  return (
    <li className="grid gap-2 border-t border-line py-4 md:grid-cols-[14rem_1fr_auto] md:items-baseline md:gap-8">
      <span className="font-semibold">{p.name}</span>
      <span className="text-muted">
        {p.tagline}
        {p.team && <span className="text-label ml-2">({p.team})</span>}
      </span>
      {p.repo && (
        <Button variant="link" href={p.repo}>
          Code
        </Button>
      )}
    </li>
  );
}
