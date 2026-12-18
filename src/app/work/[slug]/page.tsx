import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { profile, projects, stories } from "@/content/profile";
import { AwardLine, PillLink, Readout, Tag, TopoLines } from "@/components/ui";
import { Reticle, Reveal, SmoothScroll, ThemeToggle } from "@/components/client";
import { CurveDown, Glyph, LineReveal, LiteYouTube, RoundButton, TransitionLink } from "@/components/fx";

const features = projects.filter((p) => p.tier === "feature");

export function generateStaticParams() {
  return features.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = features.find((f) => f.slug === slug);
  return p ? { title: `${p.name} · Bhavya Garg`, description: p.tagline } : {};
}

// params are read inside Suspense so client navigations between cases stay instant
export default function CaseStudy({ params }: PageProps<"/work/[slug]">) {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <CaseBody params={params} />
    </Suspense>
  );
}

async function CaseBody({ params }: { params: PageProps<"/work/[slug]">["params"] }) {
  const { slug } = await params;
  const i = features.findIndex((f) => f.slug === slug);
  if (i < 0) notFound();
  const p = features[i];
  const s = stories[p.slug];
  const next = features[(i + 1) % features.length];

  return (
    <>
      <SmoothScroll />
      <Reticle />

      <header className="absolute inset-x-0 top-0 z-50 flex items-center justify-between gap-4 px-4 py-6 md:px-10">
        <TransitionLink href="/#work" label="All work" className="group inline-flex items-center gap-2 font-medium">
          <span className="transition-transform duration-[var(--dur-base)] group-hover:-translate-x-1">←</span> All work
        </TransitionLink>
        <ThemeToggle />
      </header>

      <main className="flex flex-col">
        {/* ---------- title ---------- */}
        <section className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 pb-16 pt-36 md:px-10 md:pt-48">
          <span className="text-label text-muted">
            Case {String(i + 1).padStart(2, "0")} / {String(features.length).padStart(2, "0")}
          </span>
          <h1 className="text-[clamp(3rem,9vw,9rem)] font-extrabold leading-[0.9] tracking-[-0.035em] [font-stretch:112%]">
            <LineReveal onMount delay={0.35} lines={[p.name]} />
          </h1>
          <p className="text-h2 max-w-[34ch] font-medium">{p.tagline}</p>
        </section>

        {/* ---------- meta row ---------- */}
        <section className="mx-auto grid w-full max-w-7xl gap-8 border-y border-line px-4 py-10 sm:grid-cols-2 md:grid-cols-4 md:px-10">
          <div className="flex flex-col gap-2">
            <span className="text-label text-muted">Discipline</span>
            <span>{s.category}</span>
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-label text-muted">Year</span>
            <span>{s.year}</span>
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-label text-muted">Recognition</span>
            {p.award ? <AwardLine>{p.award}</AwardLine> : <span className="text-muted">—</span>}
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-label text-muted">Links</span>
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {p.repo && (
                <a href={p.repo} target="_blank" rel="noreferrer" className="text-scan underline underline-offset-4">
                  Code
                </a>
              )}
              {p.links?.map((l) => (
                <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="text-scan underline underline-offset-4">
                  {l.label}
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- point-art banner ---------- */}
        <section className="mx-auto w-full max-w-7xl px-4 py-16 md:px-10">
          <div className="relative h-[46vh] min-h-[320px] border border-line bg-surface md:h-[62vh]">
            {p.video ? (
              <LiteYouTube id={p.video} title={`${p.name} demo`} />
            ) : (
              <>
                <Glyph slug={p.slug} />
                <span className="text-label absolute bottom-4 left-4 text-muted">{p.name} · rendered as LiDAR returns</span>
              </>
            )}
          </div>
        </section>

        {/* ---------- numbers ---------- */}
        {p.metrics.length > 0 && (
          <section className="mx-auto flex w-full max-w-7xl flex-wrap gap-x-20 gap-y-10 px-4 pb-24 md:px-10">
            {p.metrics.map((m, k) => (
              <Reveal key={m.label} delay={k * 0.08}>
                <Readout {...m} size="lg" />
              </Reveal>
            ))}
          </section>
        )}

        {/* ---------- the story, on paper ---------- */}
        <section className="paper relative overflow-hidden">
          <TopoLines seed={p.slug.length * 7} className="opacity-60" />
          <div className="relative mx-auto flex w-full max-w-7xl flex-col gap-28 px-4 py-32 md:px-10 md:py-44">
            <Reveal className="grid gap-8 md:grid-cols-[14rem_1fr]">
              <span className="text-label pt-3 text-muted">The problem</span>
              <p className="serif-i text-[clamp(2rem,4.2vw,3.75rem)] leading-[1.1]">{s.problem}</p>
            </Reveal>

            <div className="grid gap-8 md:grid-cols-[14rem_1fr]">
              <span className="text-label pt-3 text-muted">What I built</span>
              <ol className="flex flex-col">
                {s.built.map((b, k) => (
                  <Reveal key={k} delay={k * 0.06}>
                    <li className="grid grid-cols-[3.5rem_1fr] gap-4 border-t border-line py-8">
                      <span className="text-h2 text-hot">{String(k + 1).padStart(2, "0")}</span>
                      <span className="text-[1.25rem] leading-relaxed md:text-[1.4rem]">{b}</span>
                    </li>
                  </Reveal>
                ))}
              </ol>
            </div>

            <Reveal className="grid gap-8 md:grid-cols-[14rem_1fr]">
              <span className="text-label pt-3 text-muted">Result</span>
              <p className="text-h2 font-semibold">{s.result}</p>
            </Reveal>

            <div className="grid gap-8 md:grid-cols-[14rem_1fr]">
              <span className="text-label pt-3 text-muted">Stack</span>
              <div className="flex flex-wrap gap-2">
                {p.stack.map((t) => (
                  <Tag key={t}>{t}</Tag>
                ))}
              </div>
            </div>
          </div>
          <CurveDown />
        </section>

        {/* ---------- next case ---------- */}
        <section className="mx-auto flex w-full max-w-7xl flex-col gap-12 px-4 pb-16 pt-40 md:px-10 md:pt-56">
          <span className="text-label text-muted">Next case</span>
          <TransitionLink href={`/work/${next.slug}`} label={next.name} className="group grid items-center gap-10 md:grid-cols-[1fr_22rem]">
            <span className="text-[clamp(2.75rem,7vw,7rem)] font-extrabold leading-[0.9] tracking-[-0.035em] [font-stretch:112%] transition-colors duration-[var(--dur-base)] group-hover:text-hot">{next.name}</span>
            <span className="relative block h-56 border border-line transition-transform duration-[var(--dur-slow)] ease-[var(--ease-out)] group-hover:-rotate-2">
              <Glyph slug={next.slug} />
            </span>
          </TransitionLink>
          <div className="flex flex-wrap items-center gap-6 border-t border-line pt-12">
            <RoundButton href={`mailto:${profile.email}`}>Get in touch</RoundButton>
            <PillLink href="/#work">All work</PillLink>
          </div>
        </section>
      </main>
    </>
  );
}
