import "server-only";
import { fetchAll } from "@/lib/supabase/fetch-all";

import { cache } from "react";
import { unstable_cache } from "next/cache";
import type { PublishedSite, SponsoredSlot } from "@/lib/supabase/types";
import { DUMMY_SITES, DUMMY_SPONSORED } from "@/lib/dummy-data";
import { rankSites, injectSponsored, latestRefresh } from "@/lib/ranking";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createServiceClient } from "@/lib/supabase/server";
import { hostname } from "@/lib/utils";
import { siteConfig } from "@/lib/config";
import { toRankedSite } from "@/lib/types";
import type { LeaderboardRow, RankedSite, RankingView } from "@/lib/types";

export interface LeaderboardData {
  rows: LeaderboardRow[];
  organic: RankedSite[];
  /** Active sponsored slots, so callers can re-inject ads per paginated page. */
  sponsored: SponsoredSlot[];
  lastUpdated: string | null;
  totalSites: number;
  totalClicks28d: number;
  /**
   * How many sites appear on each view's board (for the toggle counts). Both
   * views now list every active site — ranked ones plus pending (no-traffic)
   * rows — so these match the number of rows shown.
   */
  counts: { momentum: number; volume: number };
  /** Founding program: created_at cutoff (≤ = founding) and spots remaining. */
  founding: FoundingInfo;
  usingDummyData: boolean;
}

export interface FoundingInfo {
  /** created_at of the last founding site; a site is founding if created_at ≤ this. */
  cutoff: string | null;
  /** Founding spots still open (0 once the program is full). */
  spotsLeft: number;
  /** Founding spots already claimed. */
  claimed: number;
  /** Total founding spots in the program. */
  total: number;
}

/** Compute founding status from all active sites (first N by join date). */
export function computeFounding(sites: PublishedSite[]): FoundingInfo {
  const total = siteConfig.foundingSpots;
  const active = sites.filter((s) => s.is_active);
  const byAge = [...active].sort((a, b) => (a.created_at < b.created_at ? -1 : 1));
  const claimed = Math.min(active.length, total);
  const cutoff = byAge.length > 0 ? byAge[Math.min(byAge.length, total) - 1].created_at : null;
  return { cutoff, spotsLeft: Math.max(0, total - active.length), claimed, total };
}

/** Whether a site (by its join date) is a founding member. */
export function isFounding(createdAt: string, cutoff: string | null): boolean {
  return cutoff !== null && createdAt <= cutoff;
}

/**
 * Single source of truth for the public leaderboard.
 * Reads from Supabase when configured; otherwise falls back to seed data so the
 * app renders end-to-end during development. Called from Server Components.
 */
export async function getLeaderboardData(
  view: RankingView,
  opts: { category?: string } = {},
): Promise<LeaderboardData> {
  const { sites, slots, usingDummyData } = await loadRaw();

  const scoped = opts.category
    ? sites.filter((s) => s.category === opts.category)
    : sites;

  // Rank sites with traffic in the relevant window first: momentum is "who's
  // growing right now", so a site with 0 clicks this week has no momentum story
  // (showing "-100% · 0 clicks" would read as broken). Sites with no clicks in
  // the window aren't hidden — they're appended below the ranked list in a
  // "no clicks yet / pending data" state so newly joined sites are still visible.
  const hasTraffic = (s: PublishedSite) =>
    view === "volume" ? s.clicks_28d > 0 : s.clicks_7d > 0;

  const withTraffic = scoped.filter((s) => s.is_active && hasTraffic(s));
  const pending = scoped.filter((s) => s.is_active && !hasTraffic(s));

  const ranked = rankSites(withTraffic, view);
  // Pending rows sit after the ranked list, newest first, with no numeric rank
  // (rank 0) — the leaderboard renders them in a muted "pending" state.
  const pendingRows = [...pending]
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
    .map((s) => toRankedSite(s, 0, null, true));

  const organic = [...ranked, ...pendingRows];
  const rows = injectSponsored(organic, slots);

  const totalClicks28d = scoped.reduce(
    (sum, s) => (s.is_active ? sum + s.clicks_28d : sum),
    0,
  );

  // Both views now list every active site (ranked + pending), so the toggle
  // counts reflect the full board rather than only sites with recent traffic.
  const activeInScope = scoped.filter((s) => s.is_active).length;
  const counts = { momentum: activeInScope, volume: activeInScope };

  // Founding status is program-wide (all active sites), not category-scoped.
  const founding = computeFounding(sites);

  return {
    rows,
    organic,
    sponsored: slots,
    lastUpdated: latestRefresh(scoped),
    totalSites: organic.length,
    totalClicks28d,
    counts,
    founding,
    usingDummyData,
  };
}

/**
 * Raw active sites from the same source as the leaderboard (Supabase or seed).
 * Used by the stats page so both surfaces agree on the underlying data.
 */
export async function getActiveSites(): Promise<{
  sites: PublishedSite[];
  usingDummyData: boolean;
}> {
  const { sites, usingDummyData } = await loadRaw();
  return { sites: sites.filter((s) => s.is_active), usingDummyData };
}

/** Founding-program status (spots claimed/left), for the /founding page. */
export async function getFoundingInfo(): Promise<FoundingInfo> {
  const { sites } = await getActiveSites();
  return computeFounding(sites);
}

export interface FoundingMember {
  /** Founder number: 1 for the first site to join, up to siteConfig.foundingSpots. */
  number: number;
  /** The site's live row on the momentum board. */
  row: RankedSite;
}

/**
 * The founding members in join order (#1 first), each with its live board row.
 * Members are the first siteConfig.foundingSpots active sites by join date,
 * the same rule as the Founder badge. A member missing from the board read
 * (rare: a failed refresh) is left out rather than shown with made-up numbers.
 */
export async function getFoundingMembers(): Promise<FoundingMember[]> {
  const [{ sites }, board] = await Promise.all([getActiveSites(), getLeaderboardData("momentum").catch(() => null)]);
  const byId = new Map((board?.organic ?? []).map((r) => [r.id, r]));
  return [...sites]
    .sort((a, b) => (a.created_at < b.created_at ? -1 : 1))
    .slice(0, siteConfig.foundingSpots)
    .flatMap((s, i) => {
      const row = byId.get(s.id);
      return row ? [{ number: i + 1, row }] : [];
    });
}

/**
 * Attach a compact recent daily-click series to each organic row for the inline
 * sparkline, from one cached read of every site's recent history (readSparkSeries).
 * Falls back to a synthetic series in preview mode.
 */
export async function attachSparklines(
  rows: LeaderboardRow[],
  days = 21,
): Promise<LeaderboardRow[]> {
  const organic = rows.filter((r): r is RankedSite => r.kind === "organic");
  if (organic.length === 0) return rows;

  const map = new Map<string, number[]>();

  if (!isSupabaseConfigured()) {
    for (const s of organic) map.set(s.id, synthSpark(s.clicks7d, s.clicks28d, days));
  } else {
    try {
      const series = new Map(await readSparkSeries(days, new Date().toISOString().slice(0, 10)));
      for (const s of organic) map.set(s.id, series.get(s.id) ?? []);
    } catch (err) {
      console.error("[data] sparkline read failed:", err);
    }
  }

  return rows.map((r) =>
    r.kind === "organic" ? { ...r, spark: map.get(r.id) ?? [] } : r,
  );
}

/** Preview-only compact series from a site's totals. Never used live. */
function synthSpark(clicks7d: number, clicks28d: number, days: number): number[] {
  const dailyRecent = clicks7d / 7;
  const dailyPrev = Math.max(clicks28d - clicks7d, 0) / 21;
  const out: number[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const base = i < 7 ? dailyRecent : dailyPrev;
    const wobble = 1 + 0.18 * Math.sin(i * 1.3);
    out.push(Math.max(0, Math.round(base * wobble)));
  }
  return out;
}

export interface SiteTraffic {
  /** Human traffic — what the public figures show. */
  visitors: number;
  sessions: number;
  pageviews: number;
  /** Hits the beacon classified as automated (see lib/bot.ts). */
  botVisitors: number;
  botSessions: number;
  botPageviews: number;
}

/**
 * All-time first-party traffic totals for RealRank itself (visitors, sessions,
 * pageviews), summed from the daily counter. Powers the homepage activity pill.
 * Returns zeros gracefully when Supabase isn't configured or on any error —
 * traffic display must never break the page.
 */
export async function getSiteTraffic(): Promise<SiteTraffic> {
  const empty: SiteTraffic = {
    visitors: 0,
    sessions: 0,
    pageviews: 0,
    botVisitors: 0,
    botSessions: 0,
    botPageviews: 0,
  };
  if (!isSupabaseConfigured()) return empty;
  try {
    const supabase = createServiceClient();
    // The bot_* columns arrive with the classify-bot-traffic migration. This
    // read is the public homepage pill, so it must not depend on the migration
    // having landed before this code did: if the wide select fails, fall back
    // to the columns that have always existed and report zero bots rather than
    // zero traffic.
    let rows: {
      visitors: number;
      sessions: number;
      pageviews: number;
      bot_visitors?: number;
      bot_sessions?: number;
      bot_pageviews?: number;
    }[];
    const wide = await supabase
      .from("site_traffic_daily")
      .select("visitors, sessions, pageviews, bot_visitors, bot_sessions, bot_pageviews");
    if (wide.error) {
      console.error("[data] traffic bot columns unavailable, falling back:", wide.error);
      const narrow = await supabase
        .from("site_traffic_daily")
        .select("visitors, sessions, pageviews");
      if (narrow.error) throw narrow.error;
      rows = narrow.data ?? [];
    } else {
      rows = wide.data ?? [];
    }

    return rows.reduce<SiteTraffic>(
      (acc, r) => ({
        visitors: acc.visitors + Number(r.visitors),
        sessions: acc.sessions + Number(r.sessions),
        pageviews: acc.pageviews + Number(r.pageviews),
        botVisitors: acc.botVisitors + Number(r.bot_visitors ?? 0),
        botSessions: acc.botSessions + Number(r.bot_sessions ?? 0),
        botPageviews: acc.botPageviews + Number(r.bot_pageviews ?? 0),
      }),
      empty,
    );
  } catch (err) {
    console.error("[data] traffic read failed:", err);
    return empty;
  }
}

export interface TrafficDay {
  day: string; // YYYY-MM-DD
  visitors: number;
  sessions: number;
  pageviews: number;
}

/**
 * Daily first-party traffic rows for the last `days` (ascending) — for the
 * traffic trend chart on /stats. Empty when unconfigured or on error.
 */
export async function getSiteTrafficSeries(days = 30): Promise<TrafficDay[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const since = new Date();
    since.setUTCDate(since.getUTCDate() - days);
    const supabase = createServiceClient();
    const { data, error } = await supabase
      .from("site_traffic_daily")
      .select("day, visitors, sessions, pageviews")
      .gte("day", since.toISOString().slice(0, 10))
      .order("day", { ascending: true });
    if (error) throw error;
    return (data ?? []).map((r) => ({
      day: r.day,
      visitors: Number(r.visitors),
      sessions: Number(r.sessions),
      pageviews: Number(r.pageviews),
    }));
  } catch (err) {
    console.error("[data] traffic series read failed:", err);
    return [];
  }
}

export interface BreakdownItem {
  label: string;
  hits: number;
}
export interface TrafficBreakdown {
  sources: BreakdownItem[];
  pages: BreakdownItem[];
  countries: BreakdownItem[];
  devices: BreakdownItem[];
}

/**
 * Aggregate first-party traffic breakdowns for RealRank itself: top sources,
 * landing pages, countries, and devices over the recent window. Counts come
 * from the privacy-safe site_traffic_breakdown counter (no per-visitor rows).
 */
export async function getTrafficBreakdown(days = 30): Promise<TrafficBreakdown> {
  const empty: TrafficBreakdown = { sources: [], pages: [], countries: [], devices: [] };
  if (!isSupabaseConfigured()) return empty;
  try {
    const since = new Date();
    since.setUTCDate(since.getUTCDate() - days);
    const supabase = createServiceClient();
    const sinceDay = since.toISOString().slice(0, 10);
    // Top labels per dimension, summed in the database (a handful of rows).
    try {
      const { data: top, error } = await supabase.rpc("traffic_breakdown_top", { p_from: sinceDay, p_limit: 6 });
      if (error) throw error;
      const pick = (d: string) =>
        (top ?? []).filter((r) => r.dimension === d).map((r) => ({ label: r.label, hits: Number(r.hits) }));
      return { sources: pick("source"), pages: pick("path"), countries: pick("country"), devices: pick("device") };
    } catch (err) {
      if (!isMissingFunction(err)) throw err;
    }
    // Before migration 20261219: one row per day × dimension × label, paged past the 1,000-row cap.
    const data = await fetchAll((from, to) =>
      supabase
        .from("site_traffic_breakdown")
        .select("dimension, label, hits, day")
        .gte("day", since.toISOString().slice(0, 10))
        .order("day")
        .order("dimension")
        .order("label")
        .range(from, to),
    );

    const buckets: Record<string, Map<string, number>> = {
      source: new Map(),
      path: new Map(),
      country: new Map(),
      device: new Map(),
    };
    for (const r of data ?? []) {
      const m = buckets[r.dimension];
      if (!m) continue;
      m.set(r.label, (m.get(r.label) ?? 0) + Number(r.hits));
    }
    const top = (m: Map<string, number>, n = 6): BreakdownItem[] =>
      [...m.entries()]
        .map(([label, hits]) => ({ label, hits }))
        .sort((a, b) => b.hits - a.hits)
        .slice(0, n);

    return {
      sources: top(buckets.source),
      pages: top(buckets.path),
      countries: top(buckets.country),
      devices: top(buckets.device),
    };
  } catch (err) {
    console.error("[data] traffic breakdown read failed:", err);
    return empty;
  }
}

export interface EventStat {
  event: string;
  hits: number;
}
export interface EventDay {
  day: string;
  hits: number;
}
export interface EventStats {
  /** Named feature-usage events, most-used first. */
  events: EventStat[];
  /** Total events per day, ascending — for the trend chart. */
  daily: EventDay[];
  total: number;
  distinct: number;
}

/**
 * Product-analytics rollup for the owner dashboard: which features got used and
 * how usage trends, from the privacy-safe site_events counter. Aggregate only.
 */
export async function getEventStats(days = 30): Promise<EventStats> {
  const empty: EventStats = { events: [], daily: [], total: 0, distinct: 0 };
  if (!isSupabaseConfigured()) return empty;
  try {
    const since = new Date();
    since.setUTCDate(since.getUTCDate() - days);
    const supabase = createServiceClient();
    // Paged past the 1,000-row cap (one row per day × event × label, and the
    // per-listing view events add one per listing per day).
    const data = await readEventRows(supabase, since.toISOString().slice(0, 10), new Date().toISOString().slice(0, 10));

    const byEvent = new Map<string, number>();
    const byDay = new Map<string, number>();
    let total = 0;
    for (const r of data ?? []) {
      const hits = Number(r.hits);
      total += hits;
      byEvent.set(r.event, (byEvent.get(r.event) ?? 0) + hits);
      byDay.set(r.day, (byDay.get(r.day) ?? 0) + hits);
    }
    const events = [...byEvent.entries()]
      .map(([event, hits]) => ({ event, hits }))
      .sort((a, b) => b.hits - a.hits);
    const daily = [...byDay.entries()]
      .map(([day, hits]) => ({ day, hits }))
      .sort((a, b) => (a.day < b.day ? -1 : 1));

    return { events, daily, total, distinct: byEvent.size };
  } catch (err) {
    console.error("[data] event stats read failed:", err);
    return empty;
  }
}

/** Free-tool usage events that count as "used a tool" in the connect funnel. */
const FUNNEL_TOOL_EVENTS = [
  "momentum_calc",
  "growth_grader",
  "traffic_reality",
  "rank_check",
  "report_card",
];

export interface ConnectFunnel {
  /** Site visits over the window (summed daily sessions). */
  visits: number;
  /** Free-tool interactions over the window. */
  toolUses: number;
  /** Connect-CTA clicks over the window. */
  connectClicks: number;
  /** Sites currently live on the board (cumulative state, not windowed). */
  connectedSites: number;
  /** Connect clicks broken down by the CTA's source label, most first. */
  bySource: { source: string; hits: number }[];
  days: number;
}

/**
 * A simple acquisition funnel for the owner dashboard: visits -> used a free
 * tool -> clicked connect -> sites on the board. Built from the privacy-safe
 * first-party counters (site_traffic_daily, site_events) plus the live board.
 * Aggregate only. The visit/tool/click stages are windowed; connected sites is
 * the cumulative board total, so it is labelled as such in the UI.
 */
export async function getConnectFunnel(days = 30): Promise<ConnectFunnel> {
  const empty: ConnectFunnel = {
    visits: 0,
    toolUses: 0,
    connectClicks: 0,
    connectedSites: 0,
    bySource: [],
    days,
  };
  if (!isSupabaseConfigured()) return empty;
  try {
    const since = new Date();
    since.setUTCDate(since.getUTCDate() - days);
    const sinceDay = since.toISOString().slice(0, 10);
    const supabase = createServiceClient();

    const [series, eventsRes, active] = await Promise.all([
      getSiteTrafficSeries(days),
      fetchAll((from, to) =>
        // Only the events counted below: listing views alone add a row per project per day.
        supabase
          .from("site_events")
          .select("event, label, hits, day")
          .in("event", [...FUNNEL_TOOL_EVENTS, "connect_click"])
          .gte("day", sinceDay)
          .order("day")
          .order("event")
          .order("label")
          .range(from, to),
      ).then((data) => ({ data })),
      getActiveSites(),
    ]);

    const visits = series.reduce((sum, d) => sum + d.sessions, 0);

    let toolUses = 0;
    let connectClicks = 0;
    const bySourceMap = new Map<string, number>();
    for (const r of eventsRes.data ?? []) {
      const hits = Number(r.hits);
      if (FUNNEL_TOOL_EVENTS.includes(r.event)) toolUses += hits;
      if (r.event === "connect_click") {
        connectClicks += hits;
        const src = (r.label || "unknown").trim() || "unknown";
        bySourceMap.set(src, (bySourceMap.get(src) ?? 0) + hits);
      }
    }
    const bySource = [...bySourceMap.entries()]
      .map(([source, hits]) => ({ source, hits }))
      .sort((a, b) => b.hits - a.hits);

    return {
      visits,
      toolUses,
      connectClicks,
      connectedSites: active.sites.length,
      bySource,
      days,
    };
  } catch (err) {
    console.error("[data] connect funnel read failed:", err);
    return empty;
  }
}

/**
 * Outbound click-throughs per site host, all-time by default (pass `days` to
 * narrow to a rolling window), from the
 * first-party site_outbound_clicks counter (written by the /api/visit beacon,
 * and by the legacy /visit redirect for links already out in the world).
 * Keyed by lowercase host. Aggregate only. Returns an empty map on any failure
 * or before the migration is run, so callers stay safe while data accumulates.
 * Not wired into ranking — ranking is Search Console clicks. This is what a
 * listing can be shown as proof its listing did something, so see
 * VISITS_FLOOR (lib/config.ts) before putting a number on a page.
 */
/**
 * Per-host totals, paged past Supabase's 1,000-row cap (one row per host per
 * day adds up fast) and cached for 30 minutes so the directory doesn't re-read
 * every row on each visit. Returned as pairs: Maps don't survive the cache.
 */
/**
 * The summing functions from migration 20261219_aggregate_reads.sql return
 * totals instead of raw rows (the main lever on Supabase egress). Until that
 * migration runs, PostgREST answers "function not found" and each caller falls
 * back to reading raw rows as before.
 */
export function isMissingFunction(err: unknown): boolean {
  const e = err as { code?: string; message?: string } | null;
  return e?.code === "PGRST202" || e?.code === "42883" || /could not find the function/i.test(e?.message ?? "");
}

/** Hits per label for one event between two days, summed in the database (falls back to raw rows). */
export async function eventLabelTotals(event: string, fromDay: string, toDay: string): Promise<Map<string, number>> {
  const supabase = createServiceClient();
  const totals = new Map<string, number>();
  try {
    const rows = await fetchAll((a, b) =>
      supabase.rpc("event_label_totals", { p_event: event, p_from: fromDay, p_to: toDay }).range(a, b),
    );
    for (const r of rows) totals.set(r.label, Number(r.hits));
    return totals;
  } catch (err) {
    if (!isMissingFunction(err)) throw err;
  }
  const rows = await fetchAll((a, b) =>
    supabase
      .from("site_events")
      .select("label, hits, day")
      .eq("event", event)
      .gte("day", fromDay)
      .lte("day", toDay)
      .order("label")
      .order("day")
      .range(a, b),
  );
  for (const r of rows) totals.set(r.label, (totals.get(r.label) ?? 0) + Number(r.hits));
  return totals;
}

/** Visits sent per host from a day (null = all time), summed in the database (falls back to raw rows). */
export async function outboundHostTotals(fromDay: string | null, toDay?: string): Promise<Map<string, number>> {
  const supabase = createServiceClient();
  const totals = new Map<string, number>();
  if (!toDay) {
    try {
      const rows = await fetchAll((a, b) => supabase.rpc("outbound_host_totals", { p_from: fromDay }).range(a, b));
      for (const r of rows) totals.set(r.host, Number(r.hits));
      return totals;
    } catch (err) {
      if (!isMissingFunction(err)) throw err;
    }
  }
  const rows = await fetchAll((a, b) => {
    let q = supabase.from("site_outbound_clicks").select("host, hits, day");
    if (fromDay) q = q.gte("day", fromDay);
    if (toDay) q = q.lte("day", toDay);
    return q.order("host").order("day").range(a, b);
  });
  for (const r of rows) totals.set(r.host, (totals.get(r.host) ?? 0) + Number(r.hits));
  return totals;
}

const readOutboundTotals = unstable_cache(
  async (days: number | null): Promise<[string, number][]> => {
    const sinceDay =
      days === null ? null : new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);
    return [...(await outboundHostTotals(sinceDay))];
  },
  ["outbound-totals-v2"],
  // 30 minutes. Summed in the database, so a refresh reads one row per host.
  { revalidate: 1800 },
);

export async function getOutboundClicks(days?: number): Promise<Map<string, number>> {
  if (!isSupabaseConfigured()) return new Map();
  try {
    // `days` omitted = all-time cumulative; a number narrows to a rolling window.
    return new Map(await readOutboundTotals(typeof days === "number" ? days : null));
  } catch (err) {
    console.error("[data] outbound clicks read failed:", err);
    return new Map();
  }
}

/**
 * Listing-page views per host over the last `days` (the listing_view event,
 * bots excluded). With visits sent, the signal behind the directory's
 * "Trending" sort. Cached for 30 minutes; pairs because Maps don't survive the cache.
 */
const readListingViews = unstable_cache(
  async (days: number): Promise<[string, number][]> => {
    const sinceDay = new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);
    const today = new Date().toISOString().slice(0, 10);
    const totals = await eventLabelTotals("listing_view", sinceDay, today);
    totals.delete("");
    return [...totals];
  },
  ["listing-views-v2"],
  // 30 minutes. Summed in the database, so a refresh reads one row per project.
  { revalidate: 1800 },
);

export async function getListingViews(days = 7): Promise<Map<string, number>> {
  if (!isSupabaseConfigured()) return new Map();
  try {
    return new Map(await readListingViews(days));
  } catch (err) {
    console.error("[data] listing views read failed:", err);
    return new Map();
  }
}

/**
 * Outbound clicks RealRank sent one host between two UTC days (inclusive), from
 * the same first-party site_outbound_clicks counter. Powers Spotlight results.
 */
export async function getHostClicksBetween(host: string, fromDay: string, toDay: string): Promise<number> {
  if (!isSupabaseConfigured()) return 0;
  try {
    const supabase = createServiceClient();
    const { data, error } = await supabase
      .from("site_outbound_clicks")
      .select("hits")
      .eq("host", host)
      .gte("day", fromDay)
      .lte("day", toDay);
    if (error) throw error;
    return (data ?? []).reduce((sum, r) => sum + Number(r.hits), 0);
  } catch (err) {
    console.error("[data] host clicks read failed:", err);
    return 0;
  }
}

/**
 * Hits of one named event (site_events) between two UTC days, inclusive;
 * optionally for one label. Powers the per-Spotlight views in the results
 * emails (spotlight_view, listing_view per host).
 */
export async function getEventHitsBetween(event: string, fromDay: string, toDay: string, label?: string): Promise<number> {
  if (!isSupabaseConfigured()) return 0;
  try {
    const supabase = createServiceClient();
    const rows = await fetchAll((from, to) => {
      let q = supabase.from("site_events").select("hits, day, label").eq("event", event).gte("day", fromDay).lte("day", toDay);
      if (label !== undefined) q = q.eq("label", label);
      return q.order("day").order("label").range(from, to);
    });
    return rows.reduce((sum, r) => sum + Number(r.hits), 0);
  } catch (err) {
    console.error("[data] event hits read failed:", err);
    return 0;
  }
}

/** Hits of one named event over the last `days` days (all labels). */
export async function getEventTotal(event: string, days: number): Promise<number> {
  const now = Date.now();
  return getEventHitsBetween(event, new Date(now - (days - 1) * 86_400_000).toISOString().slice(0, 10), new Date(now).toISOString().slice(0, 10));
}

export interface MoversData {
  /** Sites that gained rank since the previous refresh (largest gain first). */
  climbers: RankedSite[];
  /** Sites that lost rank since the previous refresh (largest drop first). */
  fallers: RankedSite[];
  /** New entrants this period (had no prior momentum score). */
  newcomers: RankedSite[];
  weekOf: string | null;
  totalSites: number;
  usingDummyData: boolean;
}

/**
 * Week-over-week movement on the momentum board — the "who's heating up right
 * now" story. Reuses the same ranking (and its per-site rankDelta) as the main
 * leaderboard so the numbers always agree. Momentum-only: it *is* the growth view.
 */
export async function getMovers(limit = 5): Promise<MoversData> {
  const { sites, usingDummyData } = await loadRaw();
  // Same universe as the momentum board: active sites with clicks this week.
  const withTraffic = sites.filter((s) => s.is_active && s.clicks_7d > 0);
  const ranked = rankSites(withTraffic, "momentum");

  const climbers = ranked
    .filter((s) => s.rankDelta !== null && s.rankDelta > 0)
    .sort((a, b) => (b.rankDelta ?? 0) - (a.rankDelta ?? 0))
    .slice(0, limit);

  const fallers = ranked
    .filter((s) => s.rankDelta !== null && s.rankDelta < 0)
    .sort((a, b) => (a.rankDelta ?? 0) - (b.rankDelta ?? 0))
    .slice(0, limit);

  // New entrants worth celebrating: no prior score, but a real foothold now.
  const newcomers = ranked
    .filter((s) => s.rankDelta === null)
    .sort((a, b) => a.rank - b.rank)
    .slice(0, limit);

  return {
    climbers,
    fallers,
    newcomers,
    weekOf: latestRefresh(sites),
    totalSites: ranked.length,
    usingDummyData,
  };
}

export interface UnderdogsData {
  /** Low-authority sites with outsized momentum, best overperformers first. */
  underdogs: RankedSite[];
  weekOf: string | null;
  usingDummyData: boolean;
}

/**
 * "Punching above their weight" — small sites (by verified traffic volume) that
 * are nonetheless ranking well on momentum. Size is only context here, never a
 * ranking input: the board still ranks on real clicks. This cut surfaces the
 * underdog story — small domains beating big ones on actual growth — by scoring
 * momentum earned per unit of volume, so a low-traffic site growing fast rises
 * above a high-traffic incumbent that's merely coasting.
 */
export async function getUnderdogs(limit = 9): Promise<UnderdogsData> {
  const { sites, usingDummyData } = await loadRaw();
  const withTraffic = sites.filter((s) => s.is_active && s.clicks_7d > 0);
  const ranked = rankSites(withTraffic, "momentum");

  const underdogs = ranked
    .filter((s) => !s.pending && s.momentumScore > 0)
    // Momentum earned per unit of size: the more momentum a small domain shows
    // relative to its 28-day volume, the further "above its weight" it's
    // punching. log10 dampens volume so the metric isn't dominated by tiny
    // sites; +10 avoids a blow-up as clicks approach zero.
    .sort(
      (a, b) =>
        b.momentumScore / Math.log10(b.clicks28d + 10) -
        a.momentumScore / Math.log10(a.clicks28d + 10),
    )
    .slice(0, limit);

  return {
    underdogs,
    weekOf: latestRefresh(sites),
    usingDummyData,
  };
}

export interface RecentSite {
  displayName: string;
  host: string;
}

/** Newest active sites, for the "recently joined" liveness strip on the home page. */
export async function getRecentlyJoined(limit = 6): Promise<RecentSite[]> {
  try {
    const { sites } = await getActiveSites();
    return [...sites]
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
      .slice(0, limit)
      .map((s) => ({
        displayName: s.display_name,
        host: hostname(s.site_url).toLowerCase(),
      }));
  } catch {
    return [];
  }
}

/**
 * Cross-request cache of the active board (published sites + sponsored slots).
 * The home page is dynamic, so without this every visit would hit Supabase;
 * caching it makes the common case near-instant TTFB. Refreshes at most hourly
 * (matching the refresh cron) and is busted immediately on any write via
 * `revalidateTag(LEADERBOARD_TAG)`. Errors are NOT cached — they throw so the
 * caller falls back for that request only and the next request retries.
 */
export const LEADERBOARD_TAG = "leaderboard";

/**
 * Every site's daily clicks over the last `days` days, oldest first, as
 * [siteId, clicks[]] pairs (Maps don't survive the cache). One read for the whole
 * board, refreshed hourly and whenever the board changes (LEADERBOARD_TAG): it
 * was uncached, so every /leaderboard visit and every homepage or category
 * rebuild re-read ~1,000 rows (Supabase query stats, Dec 26: 41K calls).
 * `today` is in the key so the window moves each day.
 */
const readSparkSeries = unstable_cache(
  async (days: number, today: string): Promise<[string, number[]][]> => {
    const since = new Date(`${today}T00:00:00Z`);
    since.setUTCDate(since.getUTCDate() - days);
    const supabase = createServiceClient();
    const rows = await fetchAll((a, b) =>
      supabase
        .from("site_click_history")
        .select("site_id, date, clicks")
        .gte("date", since.toISOString().slice(0, 10))
        .order("site_id")
        .order("date")
        .range(a, b),
    );
    const out = new Map<string, number[]>();
    for (const r of rows) {
      const arr = out.get(r.site_id) ?? [];
      arr.push(r.clicks);
      out.set(r.site_id, arr);
    }
    return [...out];
  },
  ["spark-series-v1"],
  { revalidate: 3600, tags: [LEADERBOARD_TAG] },
);

const readBoardRaw = unstable_cache(
  async (): Promise<{ sites: PublishedSite[]; slots: SponsoredSlot[] }> => {
    const supabase = createServiceClient();
    const [sitesRes, slotsRes] = await Promise.all([
      fetchAll((from, to) => supabase.from("published_sites").select("*").eq("is_active", true).order("id").range(from, to)).then(
        (data) => ({ data, error: null }),
        (error) => ({ data: null, error }),
      ),
      supabase.from("sponsored_slots").select("*").eq("is_active", true),
    ]);
    if (sitesRes.error) throw sitesRes.error;
    if (slotsRes.error) throw slotsRes.error;
    return { sites: sitesRes.data ?? [], slots: slotsRes.data ?? [] };
  },
  ["board-raw-v1"],
  { revalidate: 3600, tags: [LEADERBOARD_TAG] },
);

// Per-request memoized on top of the cross-request cache: the home page derives
// the board, movers, and "recently joined" from the same read — `cache`
// collapses those to ONE call per render instead of three.
const loadRaw = cache(async function loadRaw(): Promise<{
  sites: PublishedSite[];
  slots: SponsoredSlot[];
  usingDummyData: boolean;
}> {
  if (!isSupabaseConfigured()) {
    return { sites: DUMMY_SITES, slots: DUMMY_SPONSORED, usingDummyData: true };
  }

  try {
    // Supabase is connected: always show real data, never seed data — even when
    // the table is empty (the UI renders a proper empty state instead).
    const { sites, slots } = await readBoardRaw();
    return { sites, slots, usingDummyData: false };
  } catch (err) {
    console.error("[data] Supabase read failed:", err);
    // Don't fall back to seed data on the live site — surface an empty board.
    return { sites: [], slots: [], usingDummyData: false };
  }
});

// ---------------------------------------------------------------------------
// Feature-usage report: the same site_events counter as getEventStats, but
// aggregated into a current window and the comparable window before it, so the
// owner dashboard can read usage week-over-week, month-over-month,
// year-over-year or year-to-date instead of only "last 30 days".
// ---------------------------------------------------------------------------

export type ReportPeriod = "wow" | "mom" | "yoy" | "ytd";

export const REPORT_PERIODS: { key: ReportPeriod; label: string; short: string }[] = [
  { key: "wow", label: "Week over week", short: "WoW" },
  { key: "mom", label: "Month over month", short: "MoM" },
  { key: "yoy", label: "Year over year", short: "YoY" },
  { key: "ytd", label: "Year to date", short: "YTD" },
];

export function isReportPeriod(v: string | undefined): v is ReportPeriod {
  return v === "wow" || v === "mom" || v === "yoy" || v === "ytd";
}

export interface FeatureDelta {
  event: string;
  current: number;
  previous: number;
  /**
   * Current vs previous as a ratio (0.5 = +50%), or null when the previous
   * window is zero — a percentage against nothing is not a number worth
   * showing, so the UI prints "new" instead of a fake infinity.
   */
  change: number | null;
}

export interface ReportWindow {
  start: string; // YYYY-MM-DD inclusive
  end: string; // YYYY-MM-DD inclusive
}

export interface FeatureUsageReport {
  period: ReportPeriod;
  /** Window currently being reported, and the one it is measured against. */
  current: ReportWindow;
  previous: ReportWindow;
  features: FeatureDelta[];
  totalCurrent: number;
  totalPrevious: number;
  totalChange: number | null;
  /**
   * True when the comparison window starts before the first event we ever
   * recorded, so "previous" is zero because the site did not exist yet rather
   * than because usage dropped. The UI says so instead of charting -100%.
   */
  insufficientHistory: boolean;
}

/** UTC day string, N days before the given date. */
function dayOffset(from: Date, days: number): string {
  const d = new Date(from);
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

/** Same calendar day one year earlier, as a UTC day string. */
function yearBefore(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCFullYear(d.getUTCFullYear() - 1);
  return d.toISOString().slice(0, 10);
}

/**
 * The current and comparison windows for a period. Trailing windows (not
 * calendar weeks/months) so a report read mid-week still compares like with
 * like; YTD is the one genuinely calendar-anchored period, so it runs from
 * Jan 1 and compares against Jan 1 to the same day last year.
 */
function windowsFor(period: ReportPeriod, today: Date): { current: ReportWindow; previous: ReportWindow } {
  const end = today.toISOString().slice(0, 10);
  switch (period) {
    case "wow":
      return {
        current: { start: dayOffset(today, 6), end },
        previous: { start: dayOffset(today, 13), end: dayOffset(today, 7) },
      };
    case "mom":
      return {
        current: { start: dayOffset(today, 29), end },
        previous: { start: dayOffset(today, 59), end: dayOffset(today, 30) },
      };
    case "yoy":
      // Last 30 days against the same 30 days a year ago, so seasonality lines up.
      return {
        current: { start: dayOffset(today, 29), end },
        previous: { start: yearBefore(dayOffset(today, 29)), end: yearBefore(end) },
      };
    case "ytd": {
      const year = today.getUTCFullYear();
      return {
        current: { start: `${year}-01-01`, end },
        previous: { start: `${year - 1}-01-01`, end: yearBefore(end) },
      };
    }
  }
}

function ratio(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return (current - previous) / previous;
}

/** One page of site_events rows; PostgREST caps a single response. */
const EVENT_PAGE_SIZE = 1000;

/**
 * Every (day, event, hits) row in an inclusive day range, paged until the
 * source is exhausted so a long window cannot be silently truncated.
 */
async function readEventRows(
  supabase: ReturnType<typeof createServiceClient>,
  start: string,
  end: string,
): Promise<{ day: string; event: string; hits: number }[]> {
  // Summed per (day, event) in the database: one row per event per day instead
  // of one per label (listing views alone add one per project per day).
  try {
    const rows = await fetchAll((a, b) => supabase.rpc("event_day_totals", { p_from: start, p_to: end }).range(a, b));
    return rows.map((r) => ({ day: r.day, event: r.event, hits: Number(r.hits) }));
  } catch (err) {
    if (!isMissingFunction(err)) throw err;
  }
  const out: { day: string; event: string; hits: number }[] = [];
  for (let from = 0; ; from += EVENT_PAGE_SIZE) {
    const { data, error } = await supabase
      .from("site_events")
      .select("day, event, hits")
      .gte("day", start)
      .lte("day", end)
      // Order on the full primary key (day, event, label) so paging is
      // deterministic — (day, event) alone is not unique, and an unstable sort
      // would drop or double-count rows across page boundaries.
      .order("day", { ascending: true })
      .order("event", { ascending: true })
      .order("label", { ascending: true })
      .range(from, from + EVENT_PAGE_SIZE - 1);
    if (error) throw error;
    const page = data ?? [];
    // Goal-by-source rows ("goal:<event>") double-count the feature events they
    // mirror; they're read separately for revenue attribution.
    out.push(...page.filter((r) => !r.event.startsWith("goal:")).map((r) => ({ day: r.day, event: r.event, hits: Number(r.hits) })));
    if (page.length < EVENT_PAGE_SIZE) return out;
  }
}

/**
 * Feature usage for one period, with every event that appears in either
 * window so a feature that went to zero still shows up (it would otherwise
 * vanish from the report exactly when it most needs reading).
 */
export async function getFeatureUsageReport(
  period: ReportPeriod,
  now: Date = new Date(),
): Promise<FeatureUsageReport> {
  const { current, previous } = windowsFor(period, now);
  const empty: FeatureUsageReport = {
    period,
    current,
    previous,
    features: [],
    totalCurrent: 0,
    totalPrevious: 0,
    totalChange: null,
    insufficientHistory: false,
  };
  if (!isSupabaseConfigured()) return empty;

  try {
    const supabase = createServiceClient();
    // Both windows, plus the earliest day on record so a zero "previous" can be
    // told apart from a window that predates the data. A YTD or YoY span can
    // hold more (day, event, label) rows than one PostgREST response returns,
    // so the rows are paged — an unpaged read would silently undercount.
    const [rows, { data: firstRow, error: firstErr }] = await Promise.all([
      readEventRows(supabase, previous.start, current.end),
      supabase.from("site_events").select("day").order("day", { ascending: true }).limit(1),
    ]);
    if (firstErr) throw firstErr;
    const data = rows;

    const inWindow = (day: string, w: ReportWindow) => day >= w.start && day <= w.end;
    const cur = new Map<string, number>();
    const prev = new Map<string, number>();
    let totalCurrent = 0;
    let totalPrevious = 0;

    for (const r of data ?? []) {
      const hits = Number(r.hits);
      if (inWindow(r.day, current)) {
        cur.set(r.event, (cur.get(r.event) ?? 0) + hits);
        totalCurrent += hits;
      } else if (inWindow(r.day, previous)) {
        prev.set(r.event, (prev.get(r.event) ?? 0) + hits);
        totalPrevious += hits;
      }
    }

    const features = [...new Set([...cur.keys(), ...prev.keys()])]
      .map((event) => {
        const c = cur.get(event) ?? 0;
        const p = prev.get(event) ?? 0;
        return { event, current: c, previous: p, change: ratio(c, p) };
      })
      .sort((a, b) => b.current - a.current || b.previous - a.previous);

    const earliest = firstRow?.[0]?.day ?? null;
    const insufficientHistory =
      totalPrevious === 0 && (earliest === null || earliest > previous.end);

    return {
      ...empty,
      features,
      totalCurrent,
      totalPrevious,
      totalChange: ratio(totalCurrent, totalPrevious),
      insufficientHistory,
    };
  } catch (err) {
    console.error("[data] feature usage report read failed:", err);
    return empty;
  }
}


/** One classification reason and how many hits it accounted for. */
export interface BotReasonCount {
  reason: string;
  hits: number;
}

export interface BotTrafficSummary {
  /** Automated sessions and pageviews over the window. */
  botSessions: number;
  botPageviews: number;
  /** Human sessions and pageviews over the same window, for the share. */
  humanSessions: number;
  humanPageviews: number;
  /** Bot share of all sessions, 0-1; null when there were no sessions at all. */
  botShare: number | null;
  /** Why hits were classified as bots, most common first. */
  reasons: BotReasonCount[];
  days: number;
}

/**
 * What the beacon filtered out, for the owner dashboard. Reads the bot_*
 * columns written by bump_bot_traffic plus the 'bot_reason' breakdown rows, so
 * the dashboard can show both how much automated traffic arrived and which
 * signal identified it.
 */
export async function getBotTraffic(days = 30): Promise<BotTrafficSummary> {
  const empty: BotTrafficSummary = {
    botSessions: 0,
    botPageviews: 0,
    humanSessions: 0,
    humanPageviews: 0,
    botShare: null,
    reasons: [],
    days,
  };
  if (!isSupabaseConfigured()) return empty;

  try {
    const since = new Date();
    since.setUTCDate(since.getUTCDate() - days);
    const sinceDay = since.toISOString().slice(0, 10);
    const supabase = createServiceClient();

    const [daily, breakdown] = await Promise.all([
      supabase
        .from("site_traffic_daily")
        .select("sessions, pageviews, bot_sessions, bot_pageviews")
        .gte("day", sinceDay),
      supabase
        .from("site_traffic_breakdown")
        .select("label, hits")
        .eq("dimension", "bot_reason")
        .gte("day", sinceDay),
    ]);
    if (daily.error) throw daily.error;
    if (breakdown.error) throw breakdown.error;

    let botSessions = 0;
    let botPageviews = 0;
    let humanSessions = 0;
    let humanPageviews = 0;
    for (const r of daily.data ?? []) {
      humanSessions += Number(r.sessions);
      humanPageviews += Number(r.pageviews);
      botSessions += Number(r.bot_sessions ?? 0);
      botPageviews += Number(r.bot_pageviews ?? 0);
    }

    const byReason = new Map<string, number>();
    for (const r of breakdown.data ?? []) {
      byReason.set(r.label, (byReason.get(r.label) ?? 0) + Number(r.hits));
    }
    const reasons = [...byReason.entries()]
      .map(([reason, hits]) => ({ reason, hits }))
      .sort((a, b) => b.hits - a.hits);

    const allSessions = botSessions + humanSessions;
    return {
      botSessions,
      botPageviews,
      humanSessions,
      humanPageviews,
      botShare: allSessions > 0 ? botSessions / allSessions : null,
      reasons,
      days,
    };
  } catch (err) {
    console.error("[data] bot traffic read failed:", err);
    return empty;
  }
}
