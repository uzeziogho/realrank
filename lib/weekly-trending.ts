import "server-only";

import { showcaseOnly } from "@/lib/showcase";
import { unstable_cache } from "next/cache";
import { createServiceClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { fetchAll } from "@/lib/supabase/fetch-all";
import { getListedSites, type Listing } from "@/lib/listed";
import { trendingOrder, trendingScore } from "@/lib/trending";
import { siteConfig } from "@/lib/config";

/**
 * "Trending last week": the directory's top projects for the last complete
 * Monday–Sunday week (UTC), by the same Trending score the directory uses
 * (visits sent ×3 + project-page views). Fixed for the whole week, so the
 * Monday post on X, the /listed/trending page and the "#3 trending" chip on a
 * project's page all say the same thing until the next Monday.
 */

const DAY_MS = 86_400_000;
export const TRENDING_WEEK_SIZE = 10;
export const TRENDING_WEEK_PATH = "/listed/trending";

const dayOf = (t: number) => new Date(t).toISOString().slice(0, 10);

/** The last complete Monday–Sunday week (UTC) before `now`. */
export function lastWeek(now = Date.now()): { from: string; to: string } {
  const today = new Date(dayOf(now) + "T00:00:00Z");
  const sinceMonday = (today.getUTCDay() + 6) % 7; // Mon = 0 … Sun = 6
  const thisMonday = today.getTime() - sinceMonday * DAY_MS;
  return { from: dayOf(thisMonday - 7 * DAY_MS), to: dayOf(thisMonday - DAY_MS) };
}

/** Visits sent and project-page views per host in one week. Pairs: Maps don't survive the cache. */
const readWeek = unstable_cache(
  async (from: string, to: string): Promise<{ visits: [string, number][]; views: [string, number][] }> => {
    const supabase = createServiceClient();
    const [visitRows, viewRows] = await Promise.all([
      fetchAll((a, b) =>
        supabase.from("site_outbound_clicks").select("host, day, hits").gte("day", from).lte("day", to).order("host").order("day").range(a, b),
      ),
      fetchAll((a, b) =>
        supabase
          .from("site_events")
          .select("label, day, hits")
          .eq("event", "listing_view")
          .gte("day", from)
          .lte("day", to)
          .order("label")
          .order("day")
          .range(a, b),
      ),
    ]);
    const visits = new Map<string, number>();
    for (const r of visitRows) visits.set(r.host, (visits.get(r.host) ?? 0) + Number(r.hits));
    const views = new Map<string, number>();
    for (const r of viewRows) if (r.label) views.set(r.label, (views.get(r.label) ?? 0) + Number(r.hits));
    return { visits: [...visits], views: [...views] };
  },
  ["weekly-trending-v1"],
  // A finished week never changes; the key includes its dates, so a long cache is safe (and cheap on egress).
  { revalidate: 86_400 },
);

export interface TrendingWeek {
  from: string;
  to: string;
  items: { rank: number; listing: Listing; visits: number; views: number }[];
}

export async function getTrendingWeek(limit = TRENDING_WEEK_SIZE): Promise<TrendingWeek> {
  const { from, to } = lastWeek();
  const empty = { from, to, items: [] };
  if (!isSupabaseConfigured()) return empty;
  try {
    const [week, all] = await Promise.all([readWeek(from, to), getListedSites()]);
    const visits = new Map(week.visits);
    const views = new Map(week.views);
    const active = showcaseOnly(all).filter((l) => trendingScore(l.host, visits, views) > 0);
    const items = trendingOrder(active, visits, views)
      .slice(0, limit)
      .map((listing, i) => ({ rank: i + 1, listing, visits: visits.get(listing.host) ?? 0, views: views.get(listing.host) ?? 0 }));
    return { from, to, items };
  } catch (err) {
    console.error("[weekly-trending] read failed:", err);
    return empty;
  }
}

/** This project's place in last week's top list, or null. */
export async function trendingRankFor(host: string): Promise<{ rank: number; from: string; to: string } | null> {
  const week = await getTrendingWeek();
  const hit = week.items.find((i) => i.listing.host === host);
  return hit ? { rank: hit.rank, from: week.from, to: week.to } : null;
}

/** "Dec 8 – 14" style label for a week. */
export function weekLabel(from: string, to: string): string {
  const f = new Date(`${from}T00:00:00Z`);
  const t = new Date(`${to}T00:00:00Z`);
  const month = (d: Date) => d.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });
  return f.getUTCMonth() === t.getUTCMonth()
    ? `${month(f)} ${f.getUTCDate()} – ${t.getUTCDate()}`
    : `${month(f)} ${f.getUTCDate()} – ${month(t)} ${t.getUTCDate()}`;
}

// ── The post ───────────────────────────────────────────────────────────────

/** X's limit for a standard post. */
const X_LIMIT = 280;

/**
 * Length as X counts it: every link is 23 characters, and emoji and CJK
 * characters count double. Close enough to keep a post under the limit.
 */
export function xLength(text: string): number {
  const withLinks = text.replace(/https?:\/\/\S+/g, "x".repeat(23));
  let n = 0;
  for (const ch of withLinks) n += (ch.codePointAt(0) ?? 0) > 0x10ff ? 2 : 1;
  return n;
}

const clip = (s: string, max: number) => (s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s);

export interface TrendingPost {
  /** Fits one standard X post (≤ 280 as X counts). */
  short: string;
  /** Top 10 with one-liners, for LinkedIn, a thread or X Premium. */
  long: string;
  xIntent: string;
  url: string;
  week: TrendingWeek;
  empty: boolean;
}

/**
 * The Monday post: last week's top projects by name (not domain, so X doesn't
 * turn each into a link card), linking to /listed/trending. Drops projects from
 * the bottom until it fits one post.
 */
export async function buildTrendingPost(): Promise<TrendingPost> {
  return composeTrendingPost(await getTrendingWeek());
}

/** The post for a given week (pure, for testing). */
export function composeTrendingPost(week: TrendingWeek): TrendingPost {
  const url = `${siteConfig.url}${TRENDING_WEEK_PATH}`;
  const label = weekLabel(week.from, week.to);
  const empty = week.items.length === 0;

  const compose = (n: number) =>
    [
      `Trending on ${siteConfig.name} last week (${label}) 🔥`,
      "",
      ...week.items.slice(0, n).map((i) => `${i.rank}. ${clip(i.listing.displayName, 32)}`),
      "",
      "The indie projects people actually clicked through to. Who's next?",
      url,
    ].join("\n");

  let n = Math.min(5, week.items.length);
  let short = compose(n);
  while (n > 1 && xLength(short) > X_LIMIT) short = compose(--n);
  if (empty) short = `What's trending in the ${siteConfig.name} directory this week? See the projects people are clicking through to:\n${url}`;

  const long = empty
    ? short
    : [
        `Trending on ${siteConfig.name} last week (${label})`,
        "",
        ...week.items.map((i) => `${i.rank}. ${i.listing.displayName}${i.listing.tagline ? ` — ${clip(i.listing.tagline, 90)}` : ""}`),
        "",
        "Ranked by real clicks through to each project and views of its page, not votes.",
        url,
      ].join("\n");

  const xIntent = `https://x.com/intent/post?text=${encodeURIComponent(short)}`;
  return { short, long, xIntent, url, week, empty };
}
