import { achievements, profile, projects, skills, stories } from "@/content/profile";
import { Button, PillLink, ProjectCard, ProjectFeature, ProjectRow, Readout, SectionHeader, Tag, TopoLines } from "@/components/ui";
import { Reticle, Reveal, SmoothScroll, SoundToggle, ThemeToggle } from "@/components/client";
import {
  CurveDown,
  FloatingMenu,
  HorizontalGallery,
  LineReveal,
  LocalTime,
  Marquee,
  Preloader,
  RoundButton,
  TransitionLink,
  WordReveal,
  WorkIndex,
} from "@/components/fx";
import { SkateCity } from "@/components/city/SkateCity";
import { CommandBar, Prompt, Ticker, WindowLayer } from "@/components/os/os";

const features = projects.filter((p) => p.tier === "feature");
const work = features.map((p) => ({ ...p, category: stories[p.slug].category, year: stories[p.slug].year }));
const cards = projects.filter((p) => p.tier === "card" && p.published);
const archive = projects.filter((p) => p.tier === "archive" && p.published);

const socials = [
  { label: "GitHub", href: profile.links.github },
  { label: "LinkedIn", href: profile.links.linkedin },
  { label: "Codeforces", href: profile.links.codeforces },
];

const highlights = [
  { label: "Hackathon wins", value: "4", note: "iQOO, IEEE Dataport, Novo Nordisk, Bengaluru Tech Week" },
  { label: "Samsung EnovateX", value: "Top 50", note: "of 1,00,000+ registrations" },
  { label: "WorldQuant BRAIN", value: "Gold", note: "Research Consultant, 10,000+ points" },
  { label: "Codeforces", value: "1400+", note: "Specialist" },
];

const focus = [
  {
    on: "On",
    word: "Sensors",
    text: "Cameras, depth, LiDAR and sound, turned into decisions on the device that carries them.",
    href: "/work/secondsense",
    label: "SecondSense",
  },
  {
    on: "On",
    word: "Markets",
    text: "Feeds at millions of messages a second, causal models, and alpha research that survives a backtest.",
    href: "/work/chronosfeed",
    label: "ChronosFeed",
  },
  {
    on: "Off",
    word: "Code",
    text: "Wheels first: I founded my school’s skating club and grew it to 50+ skaters across the city. That’s why you arrived on a board.",
    href: "#contact",
    label: "Contact",
  },
];

export default function Home() {
  return (
    <>
      <Preloader />
      <SmoothScroll />
      <Reticle />
      <Ticker />
      <CommandBar />
      <WindowLayer />
      <Prompt />
      <FloatingMenu
        links={[
          { label: "Home", href: "#top" },
          { label: "Work", href: "#work" },
          { label: "About", href: "#about" },
          { label: "Contact", href: "#contact" },
        ]}
        socials={socials}
      />

      <header className="absolute inset-x-0 top-7 z-50 flex items-center justify-between gap-4 px-4 py-6 md:px-10 day:fixed day:top-7 day:border-b day:border-line day:bg-bg day:py-4">
        <a href="#top" className="group flex items-center gap-1 overflow-hidden whitespace-nowrap font-medium">
          <span>©</span>
          <span className="relative inline-flex">
            <span className="transition-transform duration-[var(--dur-slow)] ease-[var(--ease-out)] group-hover:-translate-x-full">Code by</span>
            <span className="pl-1.5">Bhavya</span>
          </span>
        </a>
        <nav className="flex items-center gap-5 md:gap-8">
          <a href="#work" className="hidden hover:text-hot sm:inline">Work</a>
          <a href="#about" className="hidden hover:text-hot sm:inline">About</a>
          <a href="#contact" className="hidden hover:text-hot sm:inline">Contact</a>
          <SoundToggle />
          <ThemeToggle />
        </nav>
      </header>

      <main id="top" className="flex flex-col">
        {/* Night: the city. Day (recruiter mode): renders nothing. */}
        <SkateCity />

        {/* Recruiter mode: a fast flat read. Stays available to screen readers at night. */}
        <div className="sr-only day:not-sr-only">
          <section className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 pb-24 pt-32 md:px-8 md:pt-40">
            <span className="text-label text-muted">
              {profile.education.degree} · {profile.education.school} · {profile.location}
            </span>
            <h2 className="text-display">Bhavya Garg</h2>
            <p className="text-h2 max-w-[30ch] font-medium">{profile.headline}</p>
            <div className="flex flex-wrap gap-2">
              {Object.values(profile.pillars).map((p) => (
                <Tag key={p.label}>{p.label}</Tag>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-6 pt-2">
              <Button href={`mailto:${profile.email}`}>Email me</Button>
              <Button variant="ghost" href={profile.links.github}>GitHub</Button>
              <Button variant="link" href={profile.links.linkedin}>LinkedIn</Button>
            </div>
          </section>
          <section className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 pb-32 md:px-8">
            <SectionHeader index="01" title="Flagship work" />
            {features.map((p, i) => (
              <ProjectFeature key={p.slug} p={p} index={i + 1} />
            ))}
          </section>
        </div>

        {/* ---------- two marquees, opposite directions ---------- */}
        <section aria-label="What I do" className="flex flex-col gap-2 border-y border-line py-10 md:py-14">
          <Marquee speed={45} className="text-[clamp(2.75rem,8vw,8rem)] leading-[1.05]">
            <span className="serif-i px-6 text-hot">sensing the physical world</span>
            <span className="px-6 text-muted">✦</span>
            <span className="serif-i px-6 text-hot">acting in microseconds</span>
            <span className="px-6 text-muted">✦</span>
          </Marquee>
          <Marquee speed={45} reverse className="text-[clamp(2.75rem,8vw,8rem)] font-extrabold uppercase leading-[1.05] [font-stretch:115%]">
            <span className="px-6">Perception</span>
            <span className="px-6 text-muted">/</span>
            <span className="px-6">Quant</span>
            <span className="px-6 text-muted">/</span>
            <span className="px-6">Systems</span>
            <span className="px-6 text-muted">/</span>
          </Marquee>
        </section>

        {/* ---------- manifesto on paper ---------- */}
        <section id="about" className="paper relative overflow-hidden">
          <TopoLines seed={11} className="opacity-70" />
          <div className="relative mx-auto grid w-full max-w-7xl gap-16 px-4 py-32 md:grid-cols-[1fr_20rem] md:gap-20 md:px-10 md:py-48">
            <WordReveal
              className="text-[clamp(2rem,4.6vw,4.25rem)] font-semibold leading-[1.05] tracking-[-0.02em]"
              segments={[
                { text: "I build" },
                { text: "software that senses", serif: true, hot: true },
                { text: "the physical world, from cameras and depth to LiDAR and sound, and" },
                { text: "systems fast enough", serif: true, hot: true },
                { text: "to act on what they find." },
              ]}
            />
            <div className="flex flex-col justify-between gap-12">
              <p className="text-body text-muted">
                Computer Science at {profile.education.school}, class of {profile.education.graduation}. Four hackathon wins, a co-authored IEEE
                dataset, WorldQuant Gold, and a summer of product engineering at CinQue Networks.
              </p>
              <RoundButton href="#focus">About me</RoundButton>
            </div>
          </div>
          <CurveDown />
        </section>

        {/* ---------- selected work ---------- */}
        <section id="work" className="relative">
          <div className="mx-auto flex w-full max-w-7xl flex-col gap-16 px-4 pb-32 pt-40 md:px-10 md:pb-48 md:pt-56">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <h2 className="text-mega">
                <LineReveal lines={["Selected", <span key="w" className="serif-i text-hot">work</span>]} />
              </h2>
              <span className="text-label text-muted">{work.length} case studies</span>
            </div>
            <WorkIndex items={work} />
          </div>
        </section>

        {/* ---------- on / off (paper) ---------- */}
        <section id="focus" className="paper relative overflow-hidden">
          <TopoLines seed={29} className="opacity-60" />
          <div className="relative mx-auto grid w-full max-w-7xl gap-16 px-4 py-32 md:grid-cols-3 md:gap-10 md:px-10 md:py-44">
            {focus.map((f, i) => (
              <Reveal key={f.word} delay={i * 0.1} className="flex flex-col items-start gap-6">
                <h3 className="leading-[0.85]">
                  <span className="serif-i block text-[clamp(2.75rem,4.6vw,4.75rem)] text-hot">{f.on}</span>
                  <span className="block text-[clamp(2.5rem,4.2vw,4.25rem)] font-extrabold uppercase">{f.word}</span>
                </h3>
                <p className="text-body max-w-[32ch] text-muted">{f.text}</p>
                <TransitionLink
                  href={f.href}
                  label={f.label}
                  aria-label={`${f.on} ${f.word}`}
                  className="flex h-11 w-11 items-center justify-center rounded-sm bg-hot text-on-hot transition-transform duration-[var(--dur-fast)] hover:-rotate-45"
                >
                  <svg aria-hidden width="14" height="14" viewBox="0 0 14 14" className="stroke-current">
                    <path d="M1 7 H13 M8 2 L13 7 L8 12" fill="none" strokeWidth="1.6" />
                  </svg>
                </TransitionLink>
              </Reveal>
            ))}
          </div>
          <CurveDown />
        </section>

        {/* ---------- hall of fame ---------- */}
        <section id="recognition" className="relative">
          <div className="mx-auto flex w-full max-w-7xl flex-col gap-16 px-4 pb-32 pt-40 md:px-10 md:pb-48 md:pt-56">
            <div className="grid items-end gap-8 md:grid-cols-[1fr_24rem]">
              <h2 className="leading-[0.85]">
                <LineReveal
                  lines={[
                    <span key="h" className="text-[clamp(3.5rem,10vw,9rem)] font-extrabold uppercase [font-stretch:120%]">Hall</span>,
                    <span key="f" className="serif-i text-[clamp(3.5rem,10vw,9rem)] text-hot">of fame</span>,
                  ]}
                />
              </h2>
              <p className="text-body text-muted">
                Rankings, wins and invitations from national hackathons, quant research and maths competitions.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-x-8 gap-y-12 border-y border-line py-12 md:grid-cols-4">
              {highlights.map((h, i) => (
                <Reveal key={h.label} delay={i * 0.08}>
                  <Readout label={h.label} value={h.value} size="lg" />
                  <p className="mt-2 text-sm text-muted">{h.note}</p>
                </Reveal>
              ))}
            </div>

            {/* an editorial table, not a card grid: the titles are the content */}
            <ol className="border-b border-line">
              {achievements.map((a, i) => (
                <li key={a.title}>
                  <Reveal delay={(i % 4) * 0.05}>
                    <div className="group grid gap-2 border-t border-line py-6 transition-colors duration-[var(--dur-base)] md:grid-cols-[4rem_1.3fr_1fr] md:items-baseline md:gap-8 md:py-8">
                      <span className="text-label text-muted">{String(i + 1).padStart(2, "0")}</span>
                      <h3 className="text-[clamp(1.35rem,2.4vw,2rem)] font-semibold leading-tight tracking-[-0.01em] transition-transform duration-[var(--dur-slow)] ease-[var(--ease-out)] group-hover:translate-x-2 group-hover:text-hot">
                        {a.title}
                      </h3>
                      <p className="text-muted">{a.detail}</p>
                    </div>
                  </Reveal>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ---------- more builds: sideways gallery ---------- */}
        <HorizontalGallery
          title={
            <div className="mx-auto flex w-full max-w-7xl flex-wrap items-end justify-between gap-6">
              <h2 className="text-mega">
                <LineReveal lines={["More", <span key="b" className="serif-i text-hot">builds</span>]} />
              </h2>
              <span className="text-label text-muted">Hackathons, agents & experiments</span>
            </div>
          }
        >
          {cards.map((p) => (
            <div key={p.slug} className="flex w-[82vw] shrink-0 snap-start sm:w-[380px]">
              <ProjectCard p={p} />
            </div>
          ))}
        </HorizontalGallery>

        {/* ---------- archive + toolbox ---------- */}
        <section className="mx-auto grid w-full max-w-7xl gap-20 px-4 py-32 md:grid-cols-2 md:px-10 md:py-40">
          <div className="flex flex-col gap-6">
            <h2 className="text-h2">
              Also <span className="serif-i text-hot">built</span>
            </h2>
            <ul>
              {archive.map((p) => (
                <ProjectRow key={p.slug} p={p} />
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-6">
            <h2 className="text-h2">
              The <span className="serif-i text-hot">toolbox</span>
            </h2>
            <dl className="flex flex-col">
              {Object.entries(skills).map(([group, list]) => (
                <div key={group} className="flex flex-col gap-3 border-t border-line py-5">
                  <dt className="text-label text-muted">{group}</dt>
                  <dd className="flex flex-wrap gap-2">
                    {list.map((s) => (
                      <Tag key={s}>{s}</Tag>
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* ---------- contact ---------- */}
        <section id="contact" className="relative overflow-hidden border-t border-line">
          <TopoLines seed={47} className="opacity-40" />
          <div className="relative mx-auto flex w-full max-w-7xl flex-col px-4 pb-10 pt-32 md:px-10 md:pt-44">
            <h2 className="text-[clamp(3rem,9vw,8.5rem)] font-semibold leading-[0.95] tracking-[-0.03em]">
              <LineReveal
                lines={[
                  <span key="l" className="flex items-center gap-5">
                    <span aria-hidden className="flex h-[0.8em] w-[0.8em] shrink-0 items-center justify-center rounded-full border border-scan text-[0.28em] font-bold text-scan">
                      BG
                    </span>
                    Let’s work
                  </span>,
                  <span key="t" className="serif-i text-hot">together</span>,
                ]}
              />
            </h2>

            <div className="relative mt-16 border-t border-line md:mt-24">
              <div className="absolute right-0 top-0 -translate-y-1/2 md:right-[12%]">
                <RoundButton href={`mailto:${profile.email}`}>Get in touch</RoundButton>
              </div>
            </div>

            <div className="mt-28 flex flex-col gap-4 md:mt-24 md:flex-row">
              <PillLink href={`mailto:${profile.email}`}>{profile.email}</PillLink>
              <PillLink href={profile.links.linkedin}>LinkedIn</PillLink>
              <PillLink href={profile.links.github}>GitHub</PillLink>
            </div>

            <footer className="mt-32 flex flex-col gap-8 text-sm md:flex-row md:items-end md:justify-between">
              <div className="flex gap-12">
                <div className="flex flex-col gap-2">
                  <span className="text-label text-muted">Version</span>
                  <span>2026 © Edition</span>
                </div>
                <div className="flex flex-col gap-2">
                  <span className="text-label text-muted">Local time</span>
                  <LocalTime />
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <span className="text-label text-muted">Socials</span>
                <div className="flex gap-6">
                  {socials.map((s) => (
                    <a key={s.href} href={s.href} target="_blank" rel="noreferrer" className="hover:text-hot">
                      {s.label}
                    </a>
                  ))}
                </div>
              </div>
            </footer>
          </div>
        </section>
      </main>
    </>
  );
}
