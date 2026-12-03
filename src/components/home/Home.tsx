import Link from "next/link";
import { compareHref } from "@/lib/share";
import { ArrowRightIcon, GaugeIcon, LinkIcon, TrophyIcon } from "../ui/icons";

/** Ready-made comparisons (IDs from /public/data) so visitors can try it in one click. */
const MATCHUPS = [
  {
    title: "Hot hatch shoot-out",
    cars: ["VW Golf R", "Honda Civic Type R", "Toyota GR Corolla", "Audi RS 3"],
    href: compareHref(
      [
        { brandId: 119, automobileId: 6884, engineId: 27782 },
        { brandId: 45, automobileId: 2629, engineId: 11203 },
        { brandId: 115, automobileId: 6460, engineId: 26143 },
        { brandId: 9, automobileId: 284, engineId: 687 },
      ],
      "performance"
    ),
  },
  {
    title: "Petrol vs electric",
    cars: ["BMW M3 Competition", "Tesla Model 3 AWD"],
    href: compareHref([
      { brandId: 12, automobileId: 709, engineId: 2974 },
      { brandId: 114, automobileId: 6432, engineId: 26079 },
    ]),
  },
  {
    title: "Which 911?",
    cars: ["911 Turbo S (992)", "911 GT3 RS (992)"],
    href: compareHref(
      [
        { brandId: 92, automobileId: 5412, engineId: 21971 },
        { brandId: 92, automobileId: 5400, engineId: 21954 },
      ],
      "performance"
    ),
  },
];

const FEATURES = [
  {
    icon: TrophyIcon,
    title: "A score you can trust",
    text: "Every car gets 0–100 per category based on how far it is from the best, not a simple win or lose. A 1 hp lead no longer counts as a full victory.",
  },
  {
    icon: GaugeIcon,
    title: "Your priorities",
    text: "Switch between Balanced, Performance, Economy and Practicality to see how the ranking changes when different things matter.",
  },
  {
    icon: LinkIcon,
    title: "Share any comparison",
    text: "The URL always holds the cars and priority you picked. Bookmark it, send it, or come back to it later.",
  },
];

export function Home() {
  return (
    <>
      <section className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-40 h-[36rem] bg-[radial-gradient(ellipse_at_top,color-mix(in_oklab,var(--accent)_22%,transparent),transparent_65%)]"
        />
        <div className="relative mx-auto max-w-5xl px-4 pb-16 pt-20 text-center sm:px-6 sm:pt-28">
          <p className="mx-auto inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-muted">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            30,000+ engine variants · 7,000+ models · 124 brands
          </p>
          <h1 className="mt-6 text-4xl font-bold tracking-tight text-balance sm:text-6xl">
            Compare cars like a <span className="text-accent">pro</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-muted text-balance">
            Put up to four cars side by side, choose what matters to you, and get a clear, explained
            verdict with a full spec breakdown.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/compare" className="btn-primary !px-6 !py-3 !text-base">
              Start comparing <ArrowRightIcon size={18} />
            </Link>
            <Link href={MATCHUPS[0].href} className="btn-secondary !px-6 !py-3 !text-base">
              Try an example
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="matchups-title" className="mx-auto max-w-7xl px-4 sm:px-6">
        <h2 id="matchups-title" className="text-sm font-semibold uppercase tracking-[0.14em] text-muted">
          Popular match-ups
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {MATCHUPS.map((m) => (
            <Link
              key={m.title}
              href={m.href}
              className="card group flex flex-col p-5 transition hover:-translate-y-0.5 hover:border-accent/50 hover:shadow-lg"
            >
              <span className="font-semibold">{m.title}</span>
              <span className="mt-1 flex-1 text-sm text-muted">{m.cars.join(" vs ")}</span>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-accent">
                See verdict
                <ArrowRightIcon size={15} className="transition group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="features-title" className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">Why CarStat</p>
          <h2 id="features-title" className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Everything you need to make the right choice
          </h2>
        </div>
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="card p-6">
              <span className="grid size-10 place-items-center rounded-xl bg-accent/10 text-accent">
                <Icon size={20} />
              </span>
              <h3 className="mt-4 font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-brand px-6 py-14 text-center text-white sm:px-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-white/10 blur-2xl"
          />
          <h2 className="text-3xl font-bold tracking-tight">Ready to find your next car?</h2>
          <p className="mx-auto mt-3 max-w-xl text-white/80">
            Pick a few cars you&apos;re considering and see how they stack up in under a minute.
          </p>
          <Link
            href="/compare"
            className="mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 font-semibold text-[#5e45cd] shadow-lg transition hover:bg-white/90"
          >
            Start comparing <ArrowRightIcon size={18} />
          </Link>
        </div>
      </section>
    </>
  );
}
