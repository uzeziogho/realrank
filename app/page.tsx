import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, Plus, Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LeaderboardSection } from "@/components/leaderboard-section";
import { TrendingProjects, NewToday, newTodayItems, NEW_TODAY } from "@/components/home-projects";
import { SpotlightLane } from "@/components/spotlight-lane";
import { activeSpotlights, spotlightAvailability } from "@/lib/spotlight";
import { getLeaderboardData, getOutboundClicks, getListingViews } from "@/lib/data";
import { getListedSites } from "@/lib/listed";
import { BadgeMarquee } from "@/components/badge-marquee";
import { siteConfig } from "@/lib/config";
import { cn, formatCompact, timeAgo } from "@/lib/utils";

// Verified sites shown on the homepage before "See all ranked sites".
const HOMEPAGE_BOARD_ROWS = 10;

// Incremental Static Regeneration — full ranked list is in the initial HTML,
// refreshed at most hourly (and on-demand after the cron writes new data).
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Fastest-Growing Websites by Organic Traffic",
  description: siteConfig.description,
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  // The homepage tells RealRank's story in the order a visitor lives it:
  // discover projects people are looking at → see which sites really get
  // traffic (the verified board) → get seen (Spotlight) → list yours (new
  // today). It prerenders (ISR) and serves cached HTML; search, the volume
  // toggle and every detail live on their own pages.
  const [data, listed, outboundClicks, weekVisits, weekViews] = await Promise.all([
    getLeaderboardData("momentum"),
    getListedSites(),
    // Visits each listing has sent its site (all time): social proof on the cards.
    getOutboundClicks(),
    // This week's attention, for "Trending this week".
    getOutboundClicks(7),
    getListingViews(7),
  ]);

  return (
    <>
      {/* Board header — SEO h1 + the pitch on the left, a "how ranking works"
          explainer card on the right. Two columns on desktop, stacked on mobile. */}
      <section className="hero-glow border-b border-border/60">
        <div className="container grid items-center gap-10 py-10 sm:py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
          {/* Left — the pitch */}
          <div className="flex flex-col items-start gap-5">
            {/* One short line that never wraps: the scarcity hook (founding spots
                left), or — once the program is full — that the board is live. */}
            <Link
              href={data.founding.spotsLeft > 0 ? "/founding" : "/leaderboard"}
              className="inline-flex max-w-full items-center gap-2 whitespace-nowrap rounded-full border border-border bg-card px-3.5 py-1.5 text-sm transition-colors hover:border-primary/40"
              title={`The first ${data.founding.total} verified sites get a permanent Founder badge`}
            >
              <span className="relative flex size-2 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
                <span className="relative inline-flex size-2 rounded-full bg-primary" />
              </span>
              {data.founding.spotsLeft > 0 ? (
                <span className="truncate">
                  <span className="font-semibold tabular-nums">{data.founding.spotsLeft}</span> of {data.founding.total} founding
                  spots left
                </span>
              ) : (
                <span className="truncate">Live board · updated {data.lastUpdated ? timeAgo(data.lastUpdated) : "daily"}</span>
              )}
              <span className="shrink-0 font-medium text-primary">→</span>
            </Link>

            <h1 className="max-w-2xl text-balance text-3xl font-bold tracking-tight sm:text-5xl">
              Discover new projects, and see which ones actually get traffic.
            </h1>
            <p className="max-w-xl text-pretty text-base text-muted-foreground sm:text-lg">
              <ShieldCheck
                className="mr-1.5 inline-block size-4 align-[-0.2em] text-primary"
                aria-hidden="true"
              />
              {listed.length > 0 ? `${listed.length.toLocaleString("en-US")} projects to explore, and a` : "A"} leaderboard
              of sites ranked by real Google Search Console clicks. Verified, not votes or estimates.
            </p>

            {/* Visitors first (explore), then makers (list free); site owners get their own line. */}
            <div className="flex w-full flex-col items-start gap-2">
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button asChild size="lg">
                  <Link href="/listed">
                    <Compass className="size-4" /> Explore {listed.length > 0 ? `${formatCompact(listed.length)} ` : ""}projects
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link href="/submit">
                    <Plus className="size-4" /> List your project — free
                  </Link>
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Own a site with Google traffic?{" "}
                <Link href="/login" className="font-medium text-primary hover:underline">
                  Get a verified rank
                </Link>{" "}
                free: connect Search Console (read-only).
              </p>
            </div>

            {/* Proof the board is real and worth joining — the numbers a visitor
                (and a maker deciding whether to list) actually cares about. */}
            <HeroStats
              stats={heroStats(data, listed.length, outboundClicks)}
              updated={data.lastUpdated}
            />
          </div>

          {/* Right — how ranking works */}
          <HowItWorksCard />
        </div>
      </section>

      {/* 1 · Discover: what visitors are opening and visiting this week. */}
      <TrendingProjects
        exclude={new Set(newTodayItems(listed).items.slice(0, NEW_TODAY).map((l) => l.host))}
        listings={listed}
        total={listed.length}
        visits={outboundClicks}
        weekVisits={weekVisits}
        weekViews={weekViews}
      />

      {/* 2 · Proof: the verified leaderboard, the top sites, then the full board. */}
      <LeaderboardSection
        data={data}
        view="momentum"
        query=""
        page={1}
        interactive={false}
        limit={HOMEPAGE_BOARD_ROWS}
      />

      {/* 3 · Get seen: Spotlight, earned (this week's fastest-growing verified
          site) beside paid (labelled, owner-verified listings). Never part of the ranking. */}
      {listed.length > 0 && (
        <section className="border-t border-border/60">
          <div className="container py-10">
            <SpotlightLane
              surface="home"
              spotlights={activeSpotlights(listed)}
              mover={data.organic.find((s) => !s.pending) ?? null}
              visits={outboundClicks}
              slotsLeft={spotlightAvailability(listed).slotsLeft}
            />
          </div>
        </section>
      )}

      {/* 4 · Join: today's new projects, and the way to list yours. */}
      <NewToday listings={listed} visits={outboundClicks} />

      {/* Featured-on badges — scrolling marquee */}
      <BadgeMarquee />
    </>
  );
}

interface HeroStat {
  value: string;
  label: string;
  href: string;
}

/** Verified sites read as proof only once the board is this big; below it, the number undersells. */
const BOARD_PROOF_FLOOR = 100;
/** Visits sent below this say little. */
const VISITS_PROOF_FLOOR = 100;

/**
 * The hero numbers that make a maker want to list, biggest first: how big the
 * directory is, and the visits it has sent listed projects (the proof that
 * listing works). Verified sites join once the board is big enough to read as
 * proof. Weak numbers are left out rather than shown, and nothing here repeats
 * the leaderboard right below it.
 */
function heroStats(
  data: Awaited<ReturnType<typeof getLeaderboardData>>,
  listedCount: number,
  visits: Map<string, number>,
): HeroStat[] {
  const ranked = data.organic.filter((s) => !s.pending).length;
  const sent = [...visits.values()].reduce((a, b) => a + b, 0);
  const out: HeroStat[] = [];
  if (listedCount > 0) out.push({ value: formatCompact(listedCount), label: "projects in the directory", href: "/listed" });
  if (sent >= VISITS_PROOF_FLOOR) out.push({ value: formatCompact(sent), label: "visits sent to listed projects", href: "/listed" });
  if (ranked >= BOARD_PROOF_FLOOR) out.push({ value: formatCompact(ranked), label: "verified sites ranked", href: "/leaderboard" });
  return out;
}

function HeroStats({ stats, updated }: { stats: HeroStat[]; updated: string | null }) {
  if (stats.length === 0) return null;
  const when = updated ? timeAgo(updated) : "daily";
  return (
    <div className="w-full max-w-2xl">
      {/* Phones: one line, so the board starts higher on the screen. */}
      <p className="text-sm text-muted-foreground sm:hidden">
        {stats.map((s, i) => (
          <span key={s.label}>
            {i > 0 && " · "}
            <Link href={s.href} className="hover:text-foreground">
              <span className="font-semibold tabular-nums text-foreground">{s.value}</span> {s.label}
            </Link>
          </span>
        ))}
      </p>
      <ul className={cn("hidden gap-2 sm:grid", stats.length >= 3 ? "sm:grid-cols-3" : "sm:grid-cols-2")}>
        {stats.map((s) => (
          <li key={s.label} className="min-w-0">
            <Link
              href={s.href}
              className="flex h-full flex-col rounded-xl border border-border bg-card/80 px-3 py-2.5 transition-colors hover:border-primary/40"
            >
              <span className="text-xl font-bold tabular-nums tracking-tight">{s.value}</span>
              <span className="line-clamp-2 text-xs leading-snug text-muted-foreground">{s.label}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-2 hidden text-xs text-muted-foreground sm:block">
        Live from {siteConfig.name} · updated {when} ·{" "}
        <Link href="/stats" className="font-medium text-primary hover:underline">
          more stats
        </Link>
      </p>
    </div>
  );
}

/**
 * The three-step "how RealRank works" card beside the hero: the same story the
 * page tells below it. Discover projects, list yours free, prove your traffic.
 */
const RANK_STEPS = [
  {
    title: "Discover projects",
    body: "Browse what people are opening this week, or what launched today, and visit the ones you like.",
  },
  {
    title: "List yours, free",
    body: "A permanent listing in a minute. Every visit we send is tagged ?ref=realrank.lol in your analytics.",
  },
  {
    title: "Prove your traffic",
    body: "Connect Search Console (read-only) for a verified rank. Real clicks decide it: no votes, no pay-to-rank.",
  },
] as const;

function HowItWorksCard() {
  return (
    // Desktop only: on a phone it pushes the board below the fold, and the board
    // carries its own "How does ranking work?" explainer.
    <div className="hidden overflow-hidden rounded-2xl border border-border bg-card lg:block">
      <div className="border-b border-border/70 px-5 py-3.5 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
        How RealRank works
      </div>
      <ol className="divide-y divide-border/60">
        {RANK_STEPS.map((step, i) => (
          <li key={step.title} className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-3 p-5">
            <span className="flex size-7 items-center justify-center rounded-lg bg-primary/10 font-mono text-sm font-semibold text-primary">
              {i + 1}
            </span>
            <div className="flex flex-col gap-1">
              <span className="font-semibold">{step.title}</span>
              <span className="text-sm leading-relaxed text-muted-foreground">{step.body}</span>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
