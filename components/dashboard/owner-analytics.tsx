import Link from "next/link";
import { Activity, Layers, Sparkles, Filter, CalendarRange, Bot, Users, Eye, History, MousePointerClick, PlusCircle, DollarSign, Wrench, ChevronDown, ArrowRight } from "lucide-react";
import { StatTile } from "@/components/dash/stat-tile";
import { GrowthSection } from "@/components/dash/growth-section";
import { getGrowth } from "@/lib/growth";
import { EventsAreaChart } from "@/components/dash/events-area-chart";
import { TrafficBreakdown } from "@/components/traffic-breakdown";
import { Actions, MoneyFunnelView, OutboundView, SourcesView, VisitorsRevenue, delta, pct } from "@/components/dashboard/action-board";
import { StorySummary } from "@/components/dashboard/story-summary";
import { getStory, type Story } from "@/lib/impact";
import { heardFromName } from "@/lib/heard-from";
import { buildTrendingPost, weekLabel, xLength } from "@/lib/weekly-trending";
import { TrendingPostBox } from "@/components/dashboard/trending-post-box";
import { getActionBoard } from "@/lib/action-board";
import {
  getEventStats,
  getConnectFunnel,
  getFeatureUsageReport,
  getBotTraffic,
  getTrafficBreakdown,
  isReportPeriod,
  REPORT_PERIODS,
} from "@/lib/data";
import type {
  EventStat,
  ConnectFunnel,
  FeatureUsageReport,
  ReportPeriod,
  BotTrafficSummary,
} from "@/lib/data";
import { cn, formatCompact, formatGrowth } from "@/lib/utils";
import { dashVar, dashColorAt } from "@/lib/dash-colors";


/** Friendly labels for the raw event names the beacons emit. */
const EVENT_LABELS: Record<string, string> = {
  report_card: "Report Card",
  rank_check: "Rank checker",
  momentum_calc: "Momentum calculator",
  growth_grader: "Growth grader",
  traffic_reality: "Is my traffic real?",
  badge_copy: "Badge copied",
  embed_copy: "Widget copied",
  cite_copy: "Index citation copied",
  cite_embed_copy: "Index embed copied",
  connect_click: "Connect clicked",
  list_click: "List-your-project clicked",
  movers_post_copy: "Movers post copied",
  movers_post_share: "Movers post shared",
  listing_created: "Listing created",
  listing_verified: "Listing verified",
  outbound_click: "Outbound click to a listed site",
  signup: "Signed up",
  permalink_copy: "Listing link copied",
  share_click: "Listing shared",
  listing_heard_from: "How did you hear (list form)",
  trending_post_copy: "Monday trending post copied",
  trending_post_share: "Monday trending post: Post to X clicked",
  claim_start: "Claim started",
  claim_code_copy: "Claim code copied",
  claim_verified: "Claim verified",
  listing_edited: "Listing edited by owner",
  sponsor_contact_click: "Sponsor contact clicked",
  archive_checkout_click: "Archive: founding checkout clicked",
  archive_reserve_click: "Archive: waitlist CTA clicked",
  report_cite_copy: "Report citation copied",
  report_embed_copy: "Report embed copied",
  spotlight_checkout_click: "Spotlight: checkout clicked",
  spotlight_contact_click: "Spotlight: request clicked",
  sponsor_checkout_click: "Sponsor: checkout clicked",
  sponsor_click: "Sponsor: link clicked",
  page_sponsor_view: "Page sponsor: row shown",
  page_sponsor_click: "Page sponsor: link clicked",
  success_explore_click: "After listing: explore link clicked",
  spotlight_click: "Spotlight: booking link clicked",
  boost_checkout_click: "Launch boost: checkout clicked",
  lane_view: "Spotlight lane seen",
  spotlight_view: "Spotlighted card shown",
  spotlight_visit: "Spotlighted card: visit clicked",
  board_sponsor_view: "Leaderboard ad shown",
  board_sponsor_click: "Leaderboard ad clicked",
  listing_view: "Listing page viewed",
  support_contact_click: "Support contact clicked",
  title_rewrite_request: "Title suggestions requested",
  title_rewrite_copy: "Suggested title copied",
  outbound_surface: "Outbound click (by page)",
  random_rising_click: "Random rising site clicked",
  random_project_click: "Random project clicked (directory)",
  sticky_visit_view: "Sticky Visit bar shown",
  next_project_click: "Next project clicked (listing pages)",
  blog_list_click: "List yours clicked (blog projects block)",
};

function labelFor(event: string): string {
  return EVENT_LABELS[event] ?? event.replace(/_/g, " ");
}

/** A week-over-week style delta pill from a current and prior window total. */
function kpiDelta(cur: number, prev: number): { label: string; direction: "up" | "down" | "flat" } | undefined {
  if (prev <= 0) return undefined;
  const r = (cur - prev) / prev;
  const dir = r > 0.005 ? "up" : r < -0.005 ? "down" : "flat";
  return { label: `${r > 0 ? "+" : ""}${Math.round(r * 100)}%`, direction: dir };
}

/**
 * The owner's analytics, told as one story, in the order a visitor moves:
 * they arrive, discover projects, visit them, list their own, and pay. The
 * last 7 days in a paragraph first, then what to do next, then one chapter
 * per step, and the technical detail folded away at the end.
 */
export async function OwnerAnalytics({ period }: { period: ReportPeriod }) {
  const [stats, funnel, report, bots, stats60, breakdown, growth, board, story, trendingPost] = await Promise.all([
    getEventStats(30),
    getConnectFunnel(30),
    getFeatureUsageReport(period),
    getBotTraffic(30),
    getEventStats(60),
    getTrafficBreakdown(30),
    getGrowth(),
    getActionBoard(),
    getStory(),
    buildTrendingPost(),
  ]);
  const topFeature = stats.events[0] ? labelFor(stats.events[0].event) : "—";

  // Events in the prior 30 days, for the headline delta (last 30 vs the 30 before).
  const eventsPrev = stats60.daily
    .slice(0, Math.max(0, stats60.daily.length - 30))
    .slice(-30)
    .reduce((s, d) => s + d.hits, 0);
  const eventsDelta = kpiDelta(stats.total, eventsPrev);
  const c7 = story?.cur;
  const p7 = story?.prev;
  const kpi = (cur: number, prev: number) => kpiDelta(cur, prev);

  return (
    <section id="analytics">
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight">Analytics</h1>
        <p className="mt-1 text-muted-foreground">
          How visitors move through RealRank: they arrive, discover projects, visit them, list their own, and pay.
          Aggregate, privacy-safe counts; only you can see this.
        </p>
      </div>

      <ChapterNav />

      <div className="mt-6 flex flex-col gap-10">
        <StorySummary story={story} />

        {board.available && <Actions actions={board.actions} />}

        {/* 1 · Arrive */}
        <Chapter id="arrive" n="1" title="Arrive" lede="Who comes to RealRank, and from where.">
          {board.available && (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <StatTile
                color="green"
                label="Visitors (30d)"
                value={formatCompact(board.visitors.cur)}
                sub="people, bots excluded"
                spark={board.daily.map((d) => d.visitors)}
                delta={delta(board.visitors)}
                icon={<Users className="size-4" />}
              />
              {c7 && p7 && (
                <StatTile
                  color="blue"
                  label="Visitors (7d)"
                  value={formatCompact(c7.visitors)}
                  sub="vs the 7 days before"
                  delta={kpi(c7.visitors, p7.visitors)}
                  icon={<Users className="size-4" />}
                />
              )}
            </div>
          )}
          {board.available && <SourcesView board={board} />}
          <div>
            <h3 className="mb-1 text-lg font-semibold">Referrers, landing pages, countries and devices</h3>
            <p className="mb-4 text-sm text-muted-foreground">First-party, cookieless, aggregate. Last 30 days.</p>
            <TrafficBreakdown data={breakdown} />
          </div>
        </Chapter>

        {/* 2 · Discover */}
        <Chapter
          id="discover"
          n="2"
          title="Discover"
          lede="Do visitors find projects worth opening, and more than the same few?"
          more={{ href: "/dashboard/impact#goal-discovery", label: "Trend and what moved it" }}
        >
          <TrendingPostBox
            short={trendingPost.short}
            long={trendingPost.long}
            xIntent={trendingPost.xIntent}
            length={xLength(trendingPost.short)}
            week={weekLabel(trendingPost.week.from, trendingPost.week.to)}
            url={trendingPost.url}
            empty={trendingPost.empty}
          />
          {c7 && p7 ? (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
              <StatTile
                color="cyan"
                label="Project pages viewed (7d)"
                value={formatCompact(c7.views)}
                sub={c7.visitors > 0 ? `${(c7.views / c7.visitors).toFixed(2)} per visitor` : "per visitor: —"}
                delta={kpi(c7.views, p7.views)}
                icon={<Eye className="size-4" />}
              />
              <StatTile
                color="violet"
                label="Different projects viewed (7d)"
                value={formatCompact(c7.viewedProjects)}
                sub="with at least one page view"
                delta={kpi(c7.viewedProjects, p7.viewedProjects)}
                icon={<Layers className="size-4" />}
              />
              <StatTile
                color="amber"
                label="Views of older projects (7d)"
                value={c7.olderViews[1] > 0 ? pct(c7.olderViews[0] / c7.olderViews[1]) : "—"}
                sub="listed more than 30 days before"
                icon={<History className="size-4" />}
              />
            </div>
          ) : (
            <Empty>Discovery numbers appear once the database can be read.</Empty>
          )}
        </Chapter>

        {/* 3 · Visit */}
        <Chapter
          id="visit"
          n="3"
          title="Visit"
          lede="Do they click through to the projects? This is what makes a listing, or a Spotlight, worth having."
          more={{ href: "/dashboard/impact#goal-visits", label: "Trend and what moved it" }}
        >
          {board.available && (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <StatTile
                color="violet"
                label="Visits sent (30d)"
                value={formatCompact(board.visitsSent.cur)}
                sub="to listed sites: what buyers judge"
                delta={delta(board.visitsSent)}
                icon={<MousePointerClick className="size-4" />}
              />
              {c7 && p7 && (
                <StatTile
                  color="cyan"
                  label="Projects visited (7d)"
                  value={formatCompact(c7.visitedProjects)}
                  sub="sent at least one visit"
                  delta={kpi(c7.visitedProjects, p7.visitedProjects)}
                  icon={<Layers className="size-4" />}
                />
              )}
            </div>
          )}
          {board.available && <OutboundView board={board} />}
        </Chapter>

        {/* 4 · List */}
        <Chapter
          id="list"
          n="4"
          title="List"
          lede="Do visitors become makers: listing a project, or connecting Search Console for a verified rank?"
          more={{ href: "/dashboard/impact#goal-listings", label: "Trend and what moved it" }}
        >
          {board.available && (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <StatTile
                color="blue"
                label="New listings (30d)"
                value={formatCompact(board.listings.cur)}
                sub={`${pct(board.listingRate)} of visitors list a project`}
                delta={delta(board.listings)}
                icon={<PlusCircle className="size-4" />}
              />
            </div>
          )}
          {story && <HeardFromView story={story} />}
          {story && <SpreadView story={story} />}
          <GrowthSection growth={growth} />
          <div>
            <div className="mb-1 flex items-center gap-2">
              <Filter className="size-5 text-muted-foreground" />
              <h3 className="text-lg font-semibold">Connect funnel</h3>
            </div>
            <p className="mb-4 text-sm text-muted-foreground">
              From visiting a site on the board to connecting Search Console, last {funnel.days} days. &quot;Sites on the
              board&quot; is the running total.
            </p>
            <div className="rounded-xl border border-border bg-card p-6">
              <ConnectFunnelView funnel={funnel} />
            </div>
          </div>
        </Chapter>

        {/* 5 · Pay */}
        <Chapter
          id="pay"
          n="5"
          title="Pay"
          lede="Do makers pay for visibility? From seeing the offer to a paid Spotlight or Launch boost."
          more={{ href: "/dashboard/impact#goal-money", label: "Trend and what moved it" }}
        >
          {board.available && (
            <>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <StatTile
                  color="amber"
                  label="Revenue (30d)"
                  value={`$${board.revenue.cur.toLocaleString("en-US")}`}
                  sub={`$${board.revenuePerVisitor.toFixed(2)} per visitor${board.activeSponsors > 0 ? ` · + $${board.sponsorMrr}/mo sponsors` : ""}`}
                  delta={delta(board.revenue)}
                  icon={<DollarSign className="size-4" />}
                />
              </div>
              <MoneyFunnelView board={board} />
              <VisitorsRevenue board={board} />
            </>
          )}
        </Chapter>

        {/* Come back */}
        <Chapter
          id="return"
          n="↻"
          title="Come back"
          lede="Emails bring owners and makers back. Their numbers and controls live on their own pages."
        >
          <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
            <Link href="/dashboard/impact#goal-email" className="text-primary hover:underline">
              Visits back per 100 emails →
            </Link>
            <Link href="/admin/emails" className="text-primary hover:underline">
              Email controls →
            </Link>
          </p>
        </Chapter>

        {/* Under the hood: detail for checking the numbers, not for deciding. */}
        <details className="group rounded-2xl border border-border bg-card/40 p-5">
          <summary className="flex cursor-pointer list-none items-center gap-2 [&::-webkit-details-marker]:hidden">
            <Wrench className="size-4 text-muted-foreground" />
            <span className="font-semibold">Under the hood</span>
            <span className="text-sm text-muted-foreground">feature usage, period report, bot traffic, daily events</span>
            <ChevronDown className="ml-auto size-4 text-muted-foreground transition-transform group-open:rotate-180" />
          </summary>
          <div className="mt-6 flex flex-col gap-10">
            <section>
              <div className="mb-1 flex items-center gap-2">
                <CalendarRange className="size-5 text-muted-foreground" />
                <h2 className="text-lg font-semibold">Feature usage report</h2>
              </div>
              <p className="mb-4 text-sm text-muted-foreground">Every feature event in the current window against the one before it.</p>
              <div className="mb-4 grid grid-cols-2 gap-4 lg:grid-cols-3">
                <StatTile
                  color="green"
                  label="Events (30d)"
                  value={formatCompact(stats.total)}
                  sub="vs prior 30 days"
                  delta={eventsDelta}
                  icon={<Activity className="size-4" />}
                  spark={stats.daily.map((d) => d.hits)}
                />
                <StatTile color="blue" label="Distinct features" value={String(stats.distinct)} sub="with at least one use" icon={<Layers className="size-4" />} />
                <StatTile
                  color="violet"
                  label="Top feature"
                  value={topFeature}
                  sub={stats.events[0] ? `${formatCompact(stats.events[0].hits)} uses` : "no data yet"}
                  icon={<Sparkles className="size-4" />}
                />
              </div>
              <PeriodTabs active={report.period} />
              <div className="mt-4 rounded-xl border border-border bg-card p-6">
                <UsageReport report={report} />
              </div>
            </section>

            {stats.total > 0 && (
              <>
                <section>
                  <h2 className="mb-4 text-lg font-semibold">Daily events</h2>
                  <div className="rounded-xl border border-border bg-card p-6">
                    <EventsAreaChart days={stats.daily} />
                  </div>
                </section>
                <section>
                  <h2 className="mb-4 text-lg font-semibold">Feature usage</h2>
                  <div className="rounded-xl border border-border bg-card p-6">
                    <FeatureBars events={stats.events} />
                  </div>
                </section>
              </>
            )}

            <section>
              <div className="mb-1 flex items-center gap-2">
                <Bot className="size-5 text-muted-foreground" />
                <h2 className="text-lg font-semibold">Filtered bot traffic</h2>
              </div>
              <p className="mb-4 text-sm text-muted-foreground">
                Automated hits the beacon classified and kept out of the public figures, last {bots.days} days.
              </p>
              <div className="rounded-xl border border-border bg-card p-6">
                <BotTrafficView bots={bots} />
              </div>
            </section>
          </div>
        </details>
      </div>
    </section>
  );
}

const CHAPTERS = [
  { id: "arrive", n: "1", label: "Arrive" },
  { id: "discover", n: "2", label: "Discover" },
  { id: "visit", n: "3", label: "Visit" },
  { id: "list", n: "4", label: "List" },
  { id: "pay", n: "5", label: "Pay" },
];

/** The story's steps as a row of jump links. */
/**
 * What makers answered to "How did you hear about RealRank?" on the list form.
 * Self-reported, so it names channels a referrer can't see (an AI answer, a
 * friend, a directory list read elsewhere). The referrer view is Sources.
 */
function HeardFromView({ story }: { story: Story }) {
  const cur = new Map(story.cur.heardFrom);
  const prev = new Map(story.prev.heardFrom);
  const rows = story.month.heardFrom.slice(0, 12);
  const answered = rows.reduce((n, [, v]) => n + v, 0);
  const listings28 = story.month.listings;
  return (
    <div>
      <div className="mb-1 flex items-center gap-2">
        <Users className="size-5 text-muted-foreground" />
        <h3 className="text-lg font-semibold">How new makers found RealRank</h3>
      </div>
      <p className="mb-4 text-sm text-muted-foreground">
        Their own answer on the list form (optional).{" "}
        {listings28 > 0 && answered > 0
          ? `${answered.toLocaleString("en-US")} of ${listings28.toLocaleString("en-US")} listings in the last 28 days answered. `
          : ""}
        For the site that sent them, see{" "}
        <a href="#sources" className="text-primary hover:underline">
          Sources
        </a>
        .
      </p>
      {rows.length === 0 ? (
        <Empty>No answers yet. They appear as new listings come in.</Empty>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full min-w-[480px] text-sm">
            <thead className="whitespace-nowrap bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-4 py-2 text-left font-medium">Answer</th>
                <th className="px-3 py-2 text-right font-medium">Last 7 days</th>
                <th className="px-3 py-2 text-right font-medium">7 days before</th>
                <th className="px-4 py-2 text-right font-medium">Last 28 days</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map(([label, n]) => {
                const c = cur.get(label) ?? 0;
                const p = prev.get(label) ?? 0;
                return (
                  <tr key={label}>
                    <td className="max-w-[18rem] truncate px-4 py-2" title={heardFromName(label)}>
                      {heardFromName(label)}
                    </td>
                    <td className={cn("px-3 py-2 text-right tabular-nums", c > p && "text-success", c < p && "text-danger")}>{c}</td>
                    <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">{p}</td>
                    <td className="px-4 py-2 text-right tabular-nums">
                      {n} <span className="text-xs text-muted-foreground">({Math.round((n / answered) * 100)}%)</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/**
 * Does each new listing bring in the next one? Shares after listing, badge
 * snippets copied, and badges confirmed live (each is a backlink and a way in
 * for the next maker). Last 7 days vs the 7 before.
 */
function SpreadView({ story }: { story: Story }) {
  const { cur, prev } = story;
  const per100 = (n: number, d: number) => (d ? `${((n / d) * 100).toFixed(0)} per 100 new listings` : undefined);
  return (
    <div>
      <div className="mb-1 flex items-center gap-2">
        <Sparkles className="size-5 text-muted-foreground" />
        <h3 className="text-lg font-semibold">Spreading the word</h3>
      </div>
      <p className="mb-4 text-sm text-muted-foreground">
        Does each new listing bring in the next maker? Last 7 days vs the 7 before.
      </p>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatTile
          color="violet"
          label="Shares"
          value={cur.shares.toLocaleString("en-US")}
          sub={per100(cur.shares, cur.listings) ?? "X, LinkedIn and copied posts"}
          delta={kpiDelta(cur.shares, prev.shares)}
          icon={<Sparkles className="size-4" />}
        />
        <StatTile
          color="cyan"
          label="Badges copied"
          value={cur.badgeCopies.toLocaleString("en-US")}
          sub={per100(cur.badgeCopies, cur.listings) ?? "Badge snippets taken"}
          delta={kpiDelta(cur.badgeCopies, prev.badgeCopies)}
          icon={<Layers className="size-4" />}
        />
        <StatTile
          color="green"
          label="Badges live"
          value={cur.badgesLive.toLocaleString("en-US")}
          sub="Listings confirmed with the badge on their site"
          delta={kpiDelta(cur.badgesLive, prev.badgesLive)}
          icon={<Activity className="size-4" />}
        />
      </div>
    </div>
  );
}

function ChapterNav() {
  return (
    <nav aria-label="Chapters" className="-mx-1 flex flex-wrap items-center gap-1.5 px-1 text-sm">
      {CHAPTERS.map((c, i) => (
        <span key={c.id} className="inline-flex items-center gap-1.5">
          <a href={`#${c.id}`} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 hover:border-primary/50">
            <span className="font-mono text-xs text-primary">{c.n}</span> {c.label}
          </a>
          {i < CHAPTERS.length - 1 && <ArrowRight className="size-3.5 text-muted-foreground" aria-hidden />}
        </span>
      ))}
    </nav>
  );
}

function Chapter({
  id,
  n,
  title,
  lede,
  more,
  children,
}: {
  id: string;
  n: string;
  title: string;
  lede: string;
  more?: { href: string; label: string };
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-24 border-t border-border/60 pt-8">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <div>
          <h2 id={`${id}-h`} className="flex items-baseline gap-2 text-2xl font-bold tracking-tight">
            <span className="font-mono text-base text-primary">{n}</span> {title}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{lede}</p>
        </div>
        {more && (
          <Link href={more.href} className="text-sm text-primary hover:underline">
            {more.label} →
          </Link>
        )}
      </div>
      <div className="flex flex-col gap-8">{children}</div>
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">{children}</p>;
}

/** Horizontal bar list — the datafast/umami "most-used" view, colored by rank. */
function FeatureBars({ events }: { events: EventStat[] }) {
  const max = Math.max(1, ...events.map((e) => e.hits));
  return (
    <ul className="flex flex-col gap-3">
      {events.map((e, i) => {
        const pct = Math.max(3, Math.round((e.hits / max) * 100));
        const color = dashVar[dashColorAt(i)];
        return (
          <li key={e.event}>
            <div className="mb-1 flex items-baseline justify-between gap-3">
              <span className="flex min-w-0 items-center gap-2 text-sm font-medium">
                <span className="size-2 shrink-0 rounded-[3px]" style={{ backgroundColor: color }} aria-hidden />
                <span className="truncate">{labelFor(e.event)}</span>
              </span>
              <span className="shrink-0 text-sm font-semibold tabular-nums">
                {formatCompact(e.hits)}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full"
                style={{ width: `${pct}%`, backgroundColor: color }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** Funnel: visits -> tool -> connect click -> on the board, with step conversion. */
function ConnectFunnelView({ funnel }: { funnel: ConnectFunnel }) {
  const stages = [
    { label: "Visits", value: funnel.visits },
    { label: "Used a free tool", value: funnel.toolUses },
    { label: "Clicked connect", value: funnel.connectClicks },
    { label: "Sites on the board", value: funnel.connectedSites, cumulative: true },
  ];
  const top = Math.max(1, funnel.visits);

  if (funnel.visits === 0 && funnel.toolUses === 0 && funnel.connectClicks === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        The funnel fills in as visits, tool usage and connect clicks come in.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {stages.map((s, i) => {
        const prev = i > 0 ? stages[i - 1].value : null;
        const conv = prev && prev > 0 ? Math.round((s.value / prev) * 100) : null;
        const width = Math.max(3, Math.round((s.value / top) * 100));
        return (
          <div key={s.label}>
            <div className="mb-1 flex items-baseline justify-between gap-3">
              <span className="text-sm font-medium">
                {s.label}
                {s.cumulative && (
                  <span className="ml-1.5 text-xs font-normal text-muted-foreground">total</span>
                )}
              </span>
              <span className="flex items-baseline gap-2">
                {conv != null && !s.cumulative && (
                  <span className="text-xs text-muted-foreground tabular-nums">{conv}%</span>
                )}
                <span className="text-sm font-semibold tabular-nums">{formatCompact(s.value)}</span>
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={`h-full rounded-full ${s.cumulative ? "bg-success" : "bg-primary"}`}
                style={{ width: `${width}%` }}
              />
            </div>
          </div>
        );
      })}

      {funnel.bySource.length > 0 && (
        <div className="mt-2 border-t border-border pt-4">
          <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Connect clicks by source
          </p>
          <ul className="flex flex-col gap-1.5">
            {funnel.bySource.map((s) => (
              <li key={s.source} className="flex items-baseline justify-between gap-3 text-sm">
                <span className="truncate text-muted-foreground">{s.source}</span>
                <span className="shrink-0 font-semibold tabular-nums">{formatCompact(s.hits)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function fmtShort(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** Period selector — plain links, so the page stays a server component. */
function PeriodTabs({ active }: { active: ReportPeriod }) {
  return (
    <div
      role="tablist"
      aria-label="Comparison period"
      className="inline-flex items-center rounded-lg border border-border bg-card p-1"
    >
      {REPORT_PERIODS.map((p) => (
        <Link
          key={p.key}
          href={`/dashboard/analytics?period=${p.key}`}
          scroll={false}
          role="tab"
          aria-selected={p.key === active}
          title={p.label}
          className={cn(
            "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
            p.key === active
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {p.short}
        </Link>
      ))}
    </div>
  );
}

function fmtRange(w: { start: string; end: string }): string {
  return `${fmtShort(w.start)} – ${fmtShort(w.end)}`;
}

/** Current vs previous per feature, with the totals line on top. */
function UsageReport({ report }: { report: FeatureUsageReport }) {
  const periodLabel =
    REPORT_PERIODS.find((p) => p.key === report.period)?.label ?? report.period;

  if (report.features.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No feature events in {fmtRange(report.current)} or the window before it.
        Usage will appear here as visitors use the tools.
      </p>
    );
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <div>
          <div className="text-sm font-medium">{periodLabel}</div>
          <div className="text-xs text-muted-foreground">
            {fmtRange(report.current)} vs {fmtRange(report.previous)}
          </div>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-bold tabular-nums">
            {formatCompact(report.totalCurrent)}
          </span>
          <span className="text-xs text-muted-foreground">events</span>
          <ChangeBadge change={report.totalChange} />
        </div>
      </div>

      {/* A zero "previous" means two very different things — usage stopped, or
          the site had no data back then. Say which, rather than print -100%. */}
      {report.insufficientHistory && (
        <p className="mb-4 rounded-lg border border-dashed border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
          No events recorded in {fmtRange(report.previous)} — that window predates
          the data, so treat these as first-period figures rather than a decline.
        </p>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-[11px] uppercase tracking-wider text-muted-foreground">
              <th scope="col" className="pb-2 font-semibold">Feature</th>
              <th scope="col" className="pb-2 text-right font-semibold">Current</th>
              <th scope="col" className="pb-2 text-right font-semibold">Previous</th>
              <th scope="col" className="pb-2 text-right font-semibold">Change</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {report.features.map((f) => (
              <tr key={f.event}>
                <td className="py-2.5 pr-3 font-medium">{labelFor(f.event)}</td>
                <td className="py-2.5 text-right tabular-nums">{formatCompact(f.current)}</td>
                <td className="py-2.5 text-right tabular-nums text-muted-foreground">
                  {formatCompact(f.previous)}
                </td>
                <td className="py-2.5 text-right">
                  <ChangeBadge change={f.change} isNew={f.previous === 0 && f.current > 0} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/** A signed percentage, or "new"/"—" when there is no prior figure to divide by. */
function ChangeBadge({ change, isNew = false }: { change: number | null; isNew?: boolean }) {
  if (change === null) {
    return (
      <span className="text-xs text-muted-foreground">{isNew ? "new" : "—"}</span>
    );
  }
  const tone =
    change > 0.005 ? "text-success" : change < -0.005 ? "text-danger" : "text-muted-foreground";
  return <span className={`text-sm font-medium tabular-nums ${tone}`}>{formatGrowth(change)}</span>;
}

const BOT_REASON_LABELS: Record<string, string> = {
  "user-agent": "Named itself (crawler, monitor or HTTP client)",
  webdriver: "Headless automation (navigator.webdriver)",
  "no-user-agent": "Sent no user-agent",
};

/** How much automated traffic arrived, and which signal caught it. */
function BotTrafficView({ bots }: { bots: BotTrafficSummary }) {
  const totalSessions = bots.botSessions + bots.humanSessions;

  if (totalSessions === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No sessions recorded in the last {bots.days} days, so there is nothing
        to classify yet.
      </p>
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <Reading
          label="Bot sessions"
          value={formatCompact(bots.botSessions)}
          sub={`of ${formatCompact(totalSessions)} total`}
        />
        <Reading
          label="Bot share"
          value={bots.botShare === null ? "—" : `${Math.round(bots.botShare * 100)}%`}
          sub="of all sessions"
        />
        <Reading
          label="Human sessions"
          value={formatCompact(bots.humanSessions)}
          sub="in the public figures"
        />
      </div>

      {bots.reasons.length > 0 ? (
        <div className="mt-6">
          <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            What identified them
          </p>
          <ul className="flex flex-col gap-1.5">
            {bots.reasons.map((r) => (
              <li key={r.reason} className="flex items-baseline justify-between gap-3 text-sm">
                <span className="truncate text-muted-foreground">
                  {BOT_REASON_LABELS[r.reason] ?? r.reason}
                </span>
                <span className="shrink-0 font-semibold tabular-nums">
                  {formatCompact(r.hits)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="mt-6 text-sm text-muted-foreground">
          No automated hits classified yet in this window.
        </p>
      )}

      {/* Be honest about the ceiling: these are self-disclosure signals, so this
          figure reads lower than a behavioural tool's and should not be
          expected to match it. */}
      <p className="mt-6 border-t border-border pt-4 text-xs text-muted-foreground">
        Counts automation that identifies itself — a named user-agent, a missing
        one, or <code>navigator.webdriver</code>. Behavioural detection
        (interaction and device patterns, as Microsoft Clarity does it) needs
        per-visitor signals the beacon deliberately does not collect, so expect
        this share to read lower than Clarity&apos;s and treat them as separate
        measurements.
      </p>
    </>
  );
}

/** Small labelled figure, shared by the bot panel. */
function Reading({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="text-2xl font-bold tabular-nums">{value}</div>
      <div className="mt-0.5 text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
      {sub && <div className="mt-0.5 text-xs text-muted-foreground">{sub}</div>}
    </div>
  );
}
