import { getSiteTrafficSeries, getOutboundClicks, getActiveSites, getEventTotal } from "@/lib/data";
import { getListedSites } from "@/lib/listed";
import { countRecentRecipients } from "@/lib/comeback";
import { lastSpotlightResult } from "@/lib/placements";
import { formatCompact } from "@/lib/utils";
import { unstable_cache } from "next/cache";

/**
 * The numbers a buyer asks first ("who will see this?") on the Spotlight and
 * Sponsor pages. All first-party and bots excluded:
 *  - how often the Spotlight lane was seen (counted when it's on screen),
 *    falling back to human visitors until that count has built up;
 *  - visits RealRank sent to listed sites;
 *  - projects listed by their founders (the audience a sponsor wants);
 *  - founders RealRank emailed in the last 30 days;
 *  - what the most recent Spotlight did, once there's one worth showing.
 * Each figure shows only above its floor, so a quiet month never undersells the
 * page; with nothing above the floor, nothing renders.
 */

const FLOORS = { laneViews: 500, visitors: 500, visitsSent: 50, sites: 10, emailed: 50, lastVisits: 15 };

/**
 * The raw figures, read once every 6 hours. These pages render on every visit
 * and the reads behind them (30 days of traffic, events and every email sent)
 * were the largest uncached Supabase egress left on the public site.
 */
const readAudience = unstable_cache(
  async () => {
    const [series, sent, board, listed, laneViews, emailed, last] = await Promise.all([
      getSiteTrafficSeries(30).catch(() => []),
      getOutboundClicks(30).catch(() => new Map<string, number>()),
      getActiveSites().catch(() => ({ sites: [], usingDummyData: false })),
      getListedSites().catch(() => []),
      getEventTotal("lane_view", 30).catch(() => 0),
      countRecentRecipients(30).catch(() => 0),
      lastSpotlightResult().catch(() => null),
    ]);
    return {
      visitors: series.reduce((n, d) => n + d.visitors, 0),
      visitsSent: [...sent.values()].reduce((n, v) => n + v, 0),
      sites: (board.usingDummyData ? 0 : board.sites.length) + listed.length,
      laneViews,
      emailed,
      last,
    };
  },
  ["audience-proof-v1"],
  { revalidate: 6 * 3600 },
);

export async function AudienceProof({ className }: { className?: string }) {
  const { visitors, visitsSent, sites, laneViews, emailed, last } = await readAudience();

  const stats = [
    laneViews >= FLOORS.laneViews
      ? { value: formatCompact(laneViews), label: "times the Spotlight lane was seen (30 days)" }
      : visitors >= FLOORS.visitors && { value: formatCompact(visitors), label: "visitors in the last 30 days" },
    last && last.visits >= FLOORS.lastVisits
      ? { value: formatCompact(last.visits), label: `visits the last Spotlight sent in ${last.days} days` }
      : visitsSent >= FLOORS.visitsSent && { value: formatCompact(visitsSent), label: "visits sent to listed sites (30 days)" },
    sites >= FLOORS.sites && { value: formatCompact(sites), label: "projects listed by their founders" },
    emailed >= FLOORS.emailed && { value: formatCompact(emailed), label: "founders we emailed in the last 30 days" },
  ].filter(Boolean) as { value: string; label: string }[];
  if (stats.length === 0) return null;

  return (
    <dl
      className={
        className ??
        "mt-6 grid gap-3 rounded-2xl border border-border bg-card p-4 text-center [grid-template-columns:repeat(auto-fit,minmax(9rem,1fr))]"
      }
      aria-label="Audience"
    >
      {stats.map((s) => (
        <div key={s.label}>
          <dt className="sr-only">{s.label}</dt>
          <dd className="text-2xl font-bold tabular-nums tracking-tight">{s.value}</dd>
          <dd className="text-xs text-muted-foreground">{s.label}</dd>
        </div>
      ))}
    </dl>
  );
}
