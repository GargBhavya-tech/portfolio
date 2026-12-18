import type { Metadata } from "next";
import { projects, profile } from "@/content/profile";
import {
  AwardLine,
  Button,
  DistrictMarker,
  ProjectCard,
  ProjectFeature,
  ProjectRow,
  Readout,
  SectionHeader,
  Tag,
} from "@/components/ui";
import { ScanReveal, SkylineScan, ThemeToggle } from "@/components/client";

export const metadata: Metadata = { title: "Design system · Bhavya Garg" };

const colors = [
  { token: "bg", night: "#07080B", day: "#F4F3EF", use: "Page ground" },
  { token: "surface", night: "#0E1116", day: "#FFFFFF", use: "Cards, panels" },
  { token: "line", night: "#1E242D", day: "#DAD8D1", use: "Hairlines" },
  { token: "fg", night: "#E8ECF1", day: "#0B0D10", use: "Primary text" },
  { token: "muted", night: "#8A93A0", day: "#565E68", use: "Secondary text" },
  { token: "scan", night: "#5CF2FF", day: "#00768A", use: "Data, links, metrics" },
  { token: "hot", night: "#FF5A1F", day: "#C43C06", use: "The one accent" },
];

const typeScale = [
  { cls: "text-display", name: "display", sample: "Bhavya" },
  { cls: "text-h1", name: "h1", sample: "Selected work" },
  { cls: "text-h2", name: "h2", sample: "ChronosFeed" },
  { cls: "text-h3", name: "h3", sample: "Risk Sentinel AI" },
  { cls: "text-body", name: "body", sample: profile.headline },
  { cls: "text-label", name: "label (mono)", sample: "THROUGHPUT · p99 · 49 B wire message" },
];

const spacing = [4, 8, 12, 16, 24, 32, 48, 64, 96, 128, 192];

const motion = [
  { name: "dur-fast", v: "140ms", use: "Hover, press" },
  { name: "dur-base", v: "280ms", use: "Small reveals, theme switch" },
  { name: "dur-slow", v: "600ms", use: "Section reveals" },
  { name: "dur-scene", v: "1200ms", use: "Page transitions, scan sweep" },
];

export default function DesignSystem() {
  const feature = projects.find((p) => p.slug === "chronosfeed")!;
  const cards = projects.filter((p) => p.tier === "card" && p.published).slice(0, 3);
  const rows = projects.filter((p) => p.tier === "archive").slice(0, 3);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-32 px-4 py-12 md:px-8 md:py-16">
      <div className="flex flex-wrap-reverse items-start justify-between gap-6">
        <div className="flex min-w-0 flex-col gap-3">
          <span className="text-label text-muted">Design system · v0.1</span>
          <h1 className="text-display">Night scan</h1>
          <p className="text-body max-w-[52ch] text-muted">
            Tokens and components for the portfolio. Use the toggle to see Recruiter mode (day theme).
          </p>
        </div>
        <ThemeToggle />
      </div>

      <section className="flex flex-col gap-10">
        <SectionHeader index="00" title="Motif" intro="The city as LiDAR returns. Cyan is data; orange is you, skating through it." />
        <div className="border border-line bg-surface">
          <SkylineScan />
        </div>
      </section>

      <section className="flex flex-col gap-10">
        <SectionHeader index="01" title="Colour" intro="Two cores, one data colour, one accent. Every text pairing passes WCAG AA." />
        <div className="grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-4 lg:grid-cols-7">
          {colors.map((c) => (
            <div key={c.token} className="flex flex-col gap-3 bg-bg p-4">
              <div className="h-16 border border-line" style={{ background: `var(--${c.token})` }} />
              <span className="font-semibold">{c.token}</span>
              <span className="text-label text-muted">
                {c.night}
                <br />
                {c.day}
              </span>
              <span className="text-sm text-muted">{c.use}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-10">
        <SectionHeader index="02" title="Type" intro="Archivo (wide axis for display, normal for body) + IBM Plex Mono for measured values." />
        <div className="flex flex-col">
          {typeScale.map((t) => (
            <div key={t.name} className="grid gap-2 border-t border-line py-6 md:grid-cols-[8rem_1fr] md:items-baseline">
              <span className="text-label text-muted">{t.name}</span>
              <span className={t.cls}>{t.sample}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-10">
        <SectionHeader index="03" title="Space & motion" />
        <div className="grid gap-12 md:grid-cols-2">
          <div className="flex flex-col gap-3">
            {spacing.map((s) => (
              <div key={s} className="flex items-center gap-4">
                <span className="text-label w-10 text-muted">{s}</span>
                <span className="h-2 bg-scan" style={{ width: s }} />
              </div>
            ))}
          </div>
          <div className="flex flex-col">
            {motion.map((m) => (
              <div key={m.name} className="grid grid-cols-[7rem_5rem_1fr] gap-4 border-t border-line py-3">
                <span className="text-label">{m.name}</span>
                <span className="text-label text-scan">{m.v}</span>
                <span className="text-sm text-muted">{m.use}</span>
              </div>
            ))}
            <p className="text-label mt-4 text-muted">ease-out cubic-bezier(0.16, 1, 0.3, 1)</p>
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-10">
        <SectionHeader index="04" title="Components" />
        <div className="flex flex-col gap-12">
          <div className="flex flex-wrap items-center gap-6">
            <Button href={`mailto:${profile.email}`}>Get in touch</Button>
            <Button variant="ghost" href={profile.links.github}>GitHub</Button>
            <Button variant="link" href={profile.links.linkedin}>LinkedIn</Button>
          </div>
          <div className="flex flex-wrap gap-x-16 gap-y-8">
            <Readout label="Throughput" value="2.1M msg/s" size="lg" />
            <Readout label="F1 @ 5 cm" value="0.957" />
            <Readout label="Hackathon wins" value="4" />
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <Tag>C++17</Tag>
            <Tag>PyTorch</Tag>
            <AwardLine>Winner, iQOO Hackathon</AwardLine>
            <DistrictMarker code="D-03" coord="12.84°N 77.66°E" />
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-10">
        <SectionHeader index="05" title="Project layouts" intro="Three weights: full case study, card, archive row. Hierarchy follows the work, not a uniform grid." />
        <ScanReveal>
          <ProjectFeature p={feature} index={3} />
        </ScanReveal>
        <div className="grid gap-4 md:grid-cols-3">
          {cards.map((p) => (
            <ProjectCard key={p.slug} p={p} />
          ))}
        </div>
        <ul>
          {rows.map((p) => (
            <ProjectRow key={p.slug} p={p} />
          ))}
        </ul>
      </section>
    </main>
  );
}
