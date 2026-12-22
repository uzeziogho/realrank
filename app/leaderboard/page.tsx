import type { Metadata } from "next";
import Link from "next/link";
import { WeeklyActivity, joinedThisWeek } from "@/components/weekly-activity";
import { ChevronLeft } from "lucide-react";
import { LeaderboardSection } from "@/components/leaderboard-section";
import { BoardViews } from "@/components/board-views";
import { RankChecker } from "@/components/rank-checker";
import { getLeaderboardData } from "@/lib/data";
import { siteConfig, type RankingView } from "@/lib/config";
import { hostname } from "@/lib/utils";
import { GetOnBoard } from "@/components/get-on-board";

type SearchParams = Promise<{ view?: string; page?: string; q?: string }>;

function parseView(v?: string): RankingView {
  return v === "volume" ? "volume" : "momentum";
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const sp = await searchParams;
  const view = parseView(sp.view);
  const page = Number.parseInt(sp.page ?? "1", 10) || 1;
  const base =
    view === "volume"
      ? "Top Websites by Organic Traffic Volume"
      : "The Organic Traffic Leaderboard";
  const title = page > 1 ? `${base} — Page ${page}` : base;

  // Each view and page keeps its own canonical (same param order as the
  // pagination links), so pages 2+ aren't folded into page 1 and the sites on
  // them stay discoverable. The search view (?q=) stays out of the index to
  // avoid thin/duplicate query pages.
  const searching = Boolean(sp.q?.trim());
  const params = new URLSearchParams();
  if (view === "volume") params.set("view", "volume");
  if (page > 1) params.set("page", String(page));
  const canonical = params.size > 0 ? `/leaderboard?${params}` : "/leaderboard";

  return {
    title,
    description: siteConfig.description,
    alternates: { canonical: searching ? "/leaderboard" : canonical },
    ...(searching ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function LeaderboardPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  const view = parseView(sp.view);
  const page = Number.parseInt(sp.page ?? "1", 10) || 1;
  const query = (sp.q ?? "").trim().toLowerCase();

  const data = await getLeaderboardData(view);

  // For the rank checker: hostnames already on the board + the top volume.
  const knownHosts = data.organic.map((s) => hostname(s.siteUrl).toLowerCase());
  const topClicks = data.organic.reduce((m, s) => Math.max(m, s.clicks28d), 0);
  const joined = joinedThisWeek(data.organic);
  const checker = (
    <>
      <RankChecker knownHosts={knownHosts} topClicks={topClicks} totalSites={data.totalSites} />
      <p className="mt-2 text-xs text-muted-foreground">
        Check your domain against the board, then connect Google Search Console
        (read-only) to claim your verified spot.
      </p>
    </>
  );

  return (
    <>
      <section className="border-b border-border/60">
        <div className="container py-10">
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ChevronLeft className="size-4" />
            Home
          </Link>
          <h1 className="mt-4 text-balance text-3xl font-bold tracking-tight sm:text-4xl">
            Organic traffic leaderboard
          </h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            Every verified site, ranked by real Google Search Console clicks.
            Switch between momentum and volume, search for a site, or page through
            the full board.
          </p>
          <WeeklyActivity
            className="mt-3 inline-flex items-center gap-2 text-sm text-muted-foreground"
            joined={joined.count}
            latestName={joined.latest?.displayName ?? null}
            latestAt={joined.latest?.createdAt ?? null}
            noun="the board"
            cta={{ label: "Get a verified rank", href: "/login", event: "connect_click", source: "board_activity" }}
          />

          <BoardViews className="mt-5" />

          {/* Rank checker — make the visitor the subject before asking for OAuth.
              On phones it sits after the top 10 instead, so the board comes first. */}
          <div className="mt-6 hidden w-full max-w-xl flex-col sm:flex">
            {checker}
          </div>
        </div>
      </section>

      <LeaderboardSection
        data={data}
        view={view}
        query={query}
        page={page}
        interactive
        openSlot
        phoneInsert={{ after: 10, node: checker }}
      />
      <div className="container pb-16">
        <GetOnBoard source="leaderboard" primary="rank" title="Want your site on this board?" />
      </div>
    </>
  );
}
