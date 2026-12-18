import "server-only";

import { unstable_cache } from "next/cache";
import { createServiceClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { fetchAll } from "@/lib/supabase/fetch-all";
import { getListedSites } from "@/lib/listed";
import { EMAIL_SOURCES } from "@/lib/comeback";
import { SPOTLIGHT, LAUNCH_BOOST } from "@/lib/spotlight";
import { getUserGscClient, listUserProperties } from "@/lib/gsc-server";
import { fetchSearchRange } from "@/lib/google";
import { siteConfig } from "@/lib/config";
import { SHIPS, type ImpactGoal } from "@/lib/impact-ships";
import { HEARD_FROM_EVENT } from "@/lib/heard-from";

/**
 * The owner's Impact view: did the changes we shipped move the numbers they
 * were meant to move? One number per goal, as a rate where traffic would
 * otherwise skew it (per 100 or 1,000 visitors), read 14 days before vs 14 days
 * after each ship date, plus a weekly series to chart with the ship dates on it.
 * Everything is first-party aggregate data, except search, which is
 * realrank.lol's own Search Console (through the owner's Google connection).
 */

const DAY_MS = 86_400_000;
/** History read: 16 weeks, enough for a 14-day "before" ahead of the oldest ships. */
const WEEKS = 16;
const SPAN = WEEKS * 7;
/** Before/after window around a ship date. */
const WINDOW = 14;
/** Fewer events than this across both windows reads as "too little data". */
const MIN_EVENTS = 20;
/** A change smaller than this either way reads as flat. */
const FLAT = 0.15;

const dayOf = (t: number) => new Date(t).toISOString().slice(0, 10);
const addDays = (d: string, n: number) => dayOf(Date.parse(`${d}T00:00:00Z`) + n * DAY_MS);
const dollars = (price: string) => Number(price.replace(/[^0-9.]/g, "")) || 0;

export type Verdict = "up" | "down" | "flat" | "early" | "thin";

export interface ShipResult {
  date: string;
  titles: string[];
  /** Rate in the 14 days before / after (null when there's nothing to divide by). */
  before: number | null;
  after: number | null;
  beforeEvents: number;
  afterEvents: number;
  /** Complete days of data after the ship so far (up to 14). */
  afterDays: number;
  verdict: Verdict;
  /** after ÷ before − 1, when both exist. */
  change: number | null;
}

export interface Reading {
  label: string;
  cur: string;
  prev: string;
  /** Up is good for every reading here; null when not comparable. */
  direction: "up" | "down" | "flat" | null;
}

export interface GoalImpact {
  goal: ImpactGoal;
  /** Where the goal sits in the visitor's story ("1 · Arrive"…), set when goals are ordered. */
  step?: string;
  label: string;
  /** The question this goal answers, in plain words. */
  question: string;
  /** What the number is, e.g. "new listings per 1,000 visitors". */
  metric: string;
  available: boolean;
  /** Why the goal can't be read yet, when unavailable. */
  note?: string;
  /** Last 28 complete days vs the 28 before. */
  headline: { cur: number | null; prev: number | null; curEvents: number; prevEvents: number; verdict: Verdict; change: number | null };
  /** One point per week, oldest first; the last is the latest 7 complete days. */
  weekly: { start: string; value: number | null }[];
  ships: ShipResult[];
  /** Supporting numbers, last 28 days vs the 28 before. */
  readings: Reading[];
  /** Search only: pages that gained / lost the most clicks, last 28 days vs the 28 before. */
  pages?: { gained: PageMove[]; lost: PageMove[] };
  /** Last day the data covers (search lags Google's ~3 days). */
  lastDay: string;
}

export interface PageMove {
  path: string;
  cur: number;
  prev: number;
}

export interface Impact {
  available: boolean;
  goals: GoalImpact[];
  /** Is the directory still worth being in? Last 7 days vs the 7 before. */
  health: Health | null;
  /** Search Console property used for realrank.lol, if any. */
  searchProperty: string | null;
}

/** A goal's daily numerator and denominator (den = 1 per day for absolute counts). */
interface Daily {
  days: string[];
  num: Map<string, number>;
  den: Map<string, number>;
  scale: number;
}

function sumRange(m: Map<string, number>, from: string, to: string): number {
  let s = 0;
  for (const [d, v] of m) if (d >= from && d <= to) s += v;
  return s;
}

function rate(d: Daily, from: string, to: string): { value: number | null; events: number } {
  const num = sumRange(d.num, from, to);
  const den = sumRange(d.den, from, to);
  return { value: den > 0 ? (num / den) * d.scale : null, events: num };
}

function verdictFor(before: number | null, after: number | null, events: number, afterDays: number): { verdict: Verdict; change: number | null } {
  if (afterDays < 7) return { verdict: "early", change: null };
  const change = before != null && after != null && before > 0 ? after / before - 1 : null;
  if (events < MIN_EVENTS) return { verdict: "thin", change };
  if (change == null) return { verdict: after && after > 0 ? "up" : "flat", change };
  // Compare whole percents, so the label always agrees with the shown "+15%".
  const p = Math.round(change * 100);
  return { verdict: p >= FLAT * 100 ? "up" : p <= -FLAT * 100 ? "down" : "flat", change };
}

function analyse(d: Daily, goal: ImpactGoal, lastDay: string) {
  const firstDay = d.days[0];
  const weekly = Array.from({ length: WEEKS }, (_, i) => {
    const end = addDays(lastDay, -7 * (WEEKS - 1 - i));
    const start = addDays(end, -6);
    return { start, value: start < firstDay ? null : rate(d, start, end).value };
  });

  const cur = rate(d, addDays(lastDay, -27), lastDay);
  const prev = rate(d, addDays(lastDay, -55), addDays(lastDay, -28));
  const headline = { cur: cur.value, prev: prev.value, curEvents: cur.events, prevEvents: prev.events, ...verdictFor(prev.value, cur.value, cur.events + prev.events, 28) };

  // Ships on the same day for the same goal read as one batch.
  const byDate = new Map<string, string[]>();
  for (const s of SHIPS) if (s.goal === goal) byDate.set(s.date, [...(byDate.get(s.date) ?? []), s.title]);
  const ships = [...byDate]
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .map(([date, titles]) => {
      const before = rate(d, addDays(date, -WINDOW), addDays(date, -1));
      const afterEnd = addDays(date, WINDOW - 1) < lastDay ? addDays(date, WINDOW - 1) : lastDay;
      const afterDays = afterEnd >= date ? Math.round((Date.parse(afterEnd) - Date.parse(date)) / DAY_MS) + 1 : 0;
      const after = afterDays > 0 ? rate(d, date, afterEnd) : { value: null, events: 0 };
      return {
        date,
        titles,
        before: before.value,
        after: after.value,
        beforeEvents: before.events,
        afterEvents: after.events,
        afterDays,
        ...verdictFor(before.value, after.value, before.events + after.events, afterDays),
      };
    });
  return { weekly, headline, ships };
}

function direction(cur: number, prev: number): Reading["direction"] {
  if (prev === 0 && cur === 0) return null;
  if (prev === 0) return "up";
  const c = cur / prev - 1;
  return c >= FLAT ? "up" : c <= -FLAT ? "down" : "flat";
}

const fmt = (n: number, digits = 0) => n.toLocaleString("en-US", { maximumFractionDigits: digits, minimumFractionDigits: 0 });
const pct = (n: number) => `${Math.round(n * 100)}%`;

// ── First-party data (one cached read for every goal but search) ─────────

interface RawData {
  lastDay: string;
  visitors: [string, number][];
  checkouts: [string, number][];
  listings: [string, number][];
  verifiedNew: [number, number];
  verifiedPrev: [number, number];
  outbound: [string, number][];
  olderShare: { cur: [number, number]; prev: [number, number] };
  revenue: { cur: number; prev: number; paidCur: number; paidPrev: number };
  emailVisits: [string, number][];
  emailsSent: [string, number][];
  /** Project (listing) pages viewed per day, last DISCOVERY_DAYS days. */
  views: [string, number][];
  /** Discovery and story numbers per window (see Win). */
  windows: Record<WinKey, Win>;
}

/** Listing-view history read for Discovery: 8 weeks (28 days vs the 28 before). */
const DISCOVERY_DAYS = 56;

type WinKey = "c28" | "p28" | "c7" | "p7";

const CHECKOUT_EVENTS = new Set(["spotlight_checkout_click", "boost_checkout_click", "sponsor_checkout_click"]);

/** One window's discovery and story numbers. */
export interface Win {
  visitors: number;
  views: number;
  /** Different projects with at least one page view. */
  viewedProjects: number;
  /** Views of projects older than 30 days on the day of the view / views of known projects. */
  olderViews: [number, number];
  visitsSent: number;
  /** Different projects sent at least one visit. */
  visitedProjects: number;
  listings: number;
  verifiedListings: number;
  /** Projects live in the directory on the window's last day (today's list, by listing date). */
  liveListings: number;
  /** Listings whose badge was confirmed (owner-verified) during the window. */
  badgesLive: number;
  /** Share clicks after listing or on a listing page (X, LinkedIn, copied post). */
  shares: number;
  /** Badge snippets copied. */
  badgeCopies: number;
  /** "How did you hear about RealRank?" answers, most first. */
  heardFrom: [string, number][];
  checkouts: number;
  paid: number;
  revenue: number;
}

const readRaw = unstable_cache(
  async (): Promise<RawData> => {
    const supabase = createServiceClient();
    const now = Date.now();
    const lastDay = dayOf(now - DAY_MS); // complete days only
    const firstDay = addDays(lastDay, -(SPAN - 1));
    const firstIso = `${firstDay}T00:00:00Z`;

    const viewsFrom = addDays(lastDay, -(DISCOVERY_DAYS - 1));
    const [traffic, events, listed, outbound, payments, emailVisits, emailLog, live, viewRows, verifiedRows] = await Promise.all([
      fetchAll((a, b) =>
        supabase.from("site_traffic_daily").select("day, visitors").gte("day", firstDay).lte("day", lastDay).order("day").range(a, b),
      ),
      fetchAll((a, b) =>
        supabase
          .from("site_events")
          .select("day, event, label, hits")
          .in("event", [...CHECKOUT_EVENTS, "share_click", "badge_copy", HEARD_FROM_EVENT])
          .gte("day", firstDay)
          .lte("day", lastDay)
          .order("day")
          .order("event")
          .order("label")
          .range(a, b),
      ),
      fetchAll((a, b) =>
        supabase.from("listed_sites").select("id, created_at, owner_verified").gte("created_at", firstIso).order("id").range(a, b),
      ),
      fetchAll((a, b) =>
        supabase.from("site_outbound_clicks").select("host, day, hits").gte("day", firstDay).lte("day", lastDay).order("host").order("day").range(a, b),
      ),
      fetchAll((a, b) =>
        supabase
          .from("spotlight_payments")
          .select("payment_id, plan, refunded_at, created_at")
          .gte("created_at", `${addDays(lastDay, -55)}T00:00:00Z`)
          .order("payment_id")
          .range(a, b),
      ),
      fetchAll((a, b) =>
        supabase
          .from("site_traffic_breakdown")
          .select("day, dimension, label, hits")
          .eq("dimension", "source")
          .in("label", Object.values(EMAIL_SOURCES))
          .gte("day", firstDay)
          .lte("day", lastDay)
          .order("day")
          .order("label")
          .range(a, b),
      ),
      fetchAll((a, b) => supabase.from("email_log").select("id, sent_at").gte("sent_at", firstIso).order("id").range(a, b)),
      getListedSites(),
      // Project-page views per project per day (the listing_view beacon, bots excluded).
      fetchAll((a, b) =>
        supabase
          .from("site_events")
          .select("day, label, hits")
          .eq("event", "listing_view")
          .gte("day", viewsFrom)
          .lte("day", lastDay)
          .order("day")
          .order("label")
          .range(a, b),
      ),
      // When each badge was confirmed (a listing turning owner-verified), whenever it was listed.
      fetchAll((a, b) =>
        supabase.from("listed_sites").select("id, verified_at").gte("verified_at", firstIso).order("id").range(a, b),
      ),
    ]);

    const add = (m: Map<string, number>, k: string, v: number) => m.set(k, (m.get(k) ?? 0) + v);
    const visitors = new Map<string, number>();
    for (const r of traffic) add(visitors, r.day, Number(r.visitors));
    const checkouts = new Map<string, number>();
    for (const r of events) if (CHECKOUT_EVENTS.has(r.event)) add(checkouts, r.day, Number(r.hits));
    const listings = new Map<string, number>();
    const curFrom = addDays(lastDay, -27);
    const prevFrom = addDays(lastDay, -55);
    const verifiedNew: [number, number] = [0, 0];
    const verifiedPrev: [number, number] = [0, 0];
    for (const r of listed) {
      const d = r.created_at.slice(0, 10);
      if (d > lastDay) continue;
      add(listings, d, 1);
      const bucket = d >= curFrom ? verifiedNew : d >= prevFrom ? verifiedPrev : null;
      if (bucket) {
        bucket[1] += 1;
        if (r.owner_verified) bucket[0] += 1;
      }
    }

    // Visits sent per day, and the share going to listings older than 30 days
    // on the day of the visit (the "older listings" work).
    const created = new Map(live.map((l) => [l.host, Date.parse(l.createdAt)]));
    const out = new Map<string, number>();
    const older = { cur: [0, 0] as [number, number], prev: [0, 0] as [number, number] };
    for (const r of outbound) {
      const hits = Number(r.hits);
      add(out, r.day, hits);
      const c = created.get(r.host);
      const bucket = r.day >= curFrom ? older.cur : r.day >= prevFrom ? older.prev : null;
      if (bucket && c != null) {
        bucket[1] += hits;
        if (Date.parse(`${r.day}T00:00:00Z`) - c > 30 * DAY_MS) bucket[0] += hits;
      }
    }

    const PAID = (id: string) => !/^(admin-|manual-|rerun-)/.test(id);
    const revenue = { cur: 0, prev: 0, paidCur: 0, paidPrev: 0 };
    for (const p of payments) {
      if (p.refunded_at || !PAID(p.payment_id)) continue;
      const d = p.created_at.slice(0, 10);
      if (d > lastDay) continue;
      const value = p.plan === "boost" ? dollars(LAUNCH_BOOST.price) : dollars(SPOTLIGHT.price);
      if (d >= curFrom) (revenue.cur += value), (revenue.paidCur += 1);
      else if (d >= prevFrom) (revenue.prev += value), (revenue.paidPrev += 1);
    }

    const ev = new Map<string, number>();
    for (const r of emailVisits) add(ev, r.day, Number(r.hits));
    const sent = new Map<string, number>();
    for (const r of emailLog) {
      const d = r.sent_at.slice(0, 10);
      if (d <= lastDay) add(sent, d, 1);
    }

    // Discovery and the story: per window, how many project pages were opened,
    // how many different projects they covered, and the rest of the funnel.
    const ranges: Record<WinKey, [string, string]> = {
      c28: [curFrom, lastDay],
      p28: [prevFrom, addDays(lastDay, -28)],
      c7: [addDays(lastDay, -6), lastDay],
      p7: [addDays(lastDay, -13), addDays(lastDay, -7)],
    };
    const views = new Map<string, number>();
    for (const r of viewRows) if (r.label) add(views, r.day, Number(r.hits));
    const inRange = (d: string, [a, b]: [string, string]) => d >= a && d <= b;
    const windows = {} as Record<WinKey, Win>;
    for (const key of Object.keys(ranges) as WinKey[]) {
      const rg = ranges[key];
      const w: Win = {
        visitors: 0,
        views: 0,
        viewedProjects: 0,
        olderViews: [0, 0],
        visitsSent: 0,
        visitedProjects: 0,
        listings: 0,
        verifiedListings: 0,
        liveListings: 0,
        badgesLive: 0,
        shares: 0,
        badgeCopies: 0,
        heardFrom: [],
        checkouts: 0,
        paid: 0,
        revenue: 0,
      };
      for (const r of traffic) if (inRange(r.day, rg)) w.visitors += Number(r.visitors);
      const viewed = new Set<string>();
      for (const r of viewRows) {
        if (!r.label || !inRange(r.day, rg)) continue;
        const hits = Number(r.hits);
        w.views += hits;
        viewed.add(r.label);
        const c = created.get(r.label);
        if (c != null) {
          w.olderViews[1] += hits;
          if (Date.parse(`${r.day}T00:00:00Z`) - c > 30 * DAY_MS) w.olderViews[0] += hits;
        }
      }
      w.viewedProjects = viewed.size;
      const visited = new Set<string>();
      for (const r of outbound) if (inRange(r.day, rg)) (w.visitsSent += Number(r.hits)), visited.add(r.host);
      w.visitedProjects = visited.size;
      for (const r of listed) {
        const d = r.created_at.slice(0, 10);
        if (inRange(d, rg)) (w.listings += 1), (w.verifiedListings += r.owner_verified ? 1 : 0);
      }
      const endMs = Date.parse(`${rg[1]}T23:59:59.999Z`);
      w.liveListings = live.filter((l) => Date.parse(l.createdAt) <= endMs).length;
      for (const r of verifiedRows) if (r.verified_at && inRange(r.verified_at.slice(0, 10), rg)) w.badgesLive += 1;
      const heard = new Map<string, number>();
      for (const r of events) {
        if (!inRange(r.day, rg)) continue;
        const hits = Number(r.hits);
        if (CHECKOUT_EVENTS.has(r.event)) w.checkouts += hits;
        else if (r.event === "share_click") w.shares += hits;
        else if (r.event === "badge_copy") w.badgeCopies += hits;
        else if (r.event === HEARD_FROM_EVENT && r.label) add(heard, r.label, hits);
      }
      w.heardFrom = [...heard].sort((a, b) => b[1] - a[1]);
      for (const p of payments) {
        if (p.refunded_at || !PAID(p.payment_id) || !inRange(p.created_at.slice(0, 10), rg)) continue;
        w.paid += 1;
        w.revenue += p.plan === "boost" ? dollars(LAUNCH_BOOST.price) : dollars(SPOTLIGHT.price);
      }
      windows[key] = w;
    }

    return {
      lastDay,
      views: [...views],
      windows,
      visitors: [...visitors],
      checkouts: [...checkouts],
      listings: [...listings],
      verifiedNew,
      verifiedPrev,
      outbound: [...out],
      olderShare: older,
      revenue,
      emailVisits: [...ev],
      emailsSent: [...sent],
    };
  },
  ["impact-v3"],
  // Six hours: it reads complete days only, so data changes once a day, and
  // each refresh pulls weeks of raw rows (Supabase egress).
  { revalidate: 6 * 3600 },
);

/**
 * The early warning for growth: visits sent per listed project. If listings
 * rise faster than visits, each project gets less, makers stop finding it
 * worthwhile, and listings follow down.
 */
export interface Health {
  lastDay: string;
  cur: Win;
  prev: Win;
}

/** Visits sent per listed project in a window (null with no listings). */
export function visitsPerListing(w: Win): number | null {
  return w.liveListings ? w.visitsSent / w.liveListings : null;
}

/** Share of listed projects that were sent at least one visit in a window. */
export function visitedShare(w: Win): number | null {
  return w.liveListings ? w.visitedProjects / w.liveListings : null;
}

// ── Search: realrank.lol's own Search Console ─────────────────────────────

interface SearchRaw {
  property: string | null;
  lastDay: string;
  daily: [string, number, number][]; // day, clicks, impressions
  pagesCur: [string, number][];
  pagesPrev: [string, number][];
  error?: string;
}

/** The property for this site in a list of Search Console properties (domain property first). */
export function pickSiteProperty(properties: string[], host = new URL(siteConfig.url).hostname.replace(/^www\./, "")): string | null {
  const domain = properties.find((p) => p === `sc-domain:${host}`);
  if (domain) return domain;
  return properties.find((p) => p.startsWith("http") && new URL(p).hostname.replace(/^www\./, "") === host) ?? null;
}

const readSearch = unstable_cache(
  async (userId: string): Promise<SearchRaw> => {
    const lastDay = dayOf(Date.now() - 3 * DAY_MS); // Search Console lags ~3 days
    const empty: SearchRaw = { property: null, lastDay, daily: [], pagesCur: [], pagesPrev: [] };
    const property = pickSiteProperty(await listUserProperties(userId));
    if (!property) return empty;
    const client = await getUserGscClient(userId);
    if (!client) return empty;
    try {
      const [daily, cur, prev] = await Promise.all([
        fetchSearchRange(client, property, { startDate: addDays(lastDay, -(SPAN - 1)), endDate: lastDay, dimension: "date", rowLimit: SPAN + 5 }),
        fetchSearchRange(client, property, { startDate: addDays(lastDay, -27), endDate: lastDay, dimension: "page", rowLimit: 500 }),
        fetchSearchRange(client, property, { startDate: addDays(lastDay, -55), endDate: addDays(lastDay, -28), dimension: "page", rowLimit: 500 }),
      ]);
      return {
        property,
        lastDay,
        daily: daily.map((r) => [r.key, r.clicks, r.impressions]),
        pagesCur: cur.map((r) => [r.key, r.clicks]),
        pagesPrev: prev.map((r) => [r.key, r.clicks]),
      };
    } catch (err) {
      console.error("[impact] search console read failed:", err);
      return { ...empty, property, error: "Search Console didn't answer. Try again in a few minutes." };
    }
  },
  ["impact-search-v1"],
  { revalidate: 6 * 3600 },
);

function pageMoves(cur: [string, number][], prev: [string, number][]): { gained: PageMove[]; lost: PageMove[] } {
  const path = (u: string) => {
    try {
      return new URL(u).pathname || "/";
    } catch {
      return u;
    }
  };
  const m = new Map<string, PageMove>();
  for (const [u, c] of cur) m.set(path(u), { path: path(u), cur: (m.get(path(u))?.cur ?? 0) + c, prev: m.get(path(u))?.prev ?? 0 });
  for (const [u, c] of prev) {
    const row = m.get(path(u)) ?? { path: path(u), cur: 0, prev: 0 };
    row.prev += c;
    m.set(path(u), row);
  }
  const rows = [...m.values()];
  return {
    gained: rows.filter((r) => r.cur > r.prev).sort((a, b) => b.cur - b.prev - (a.cur - a.prev)).slice(0, 5),
    lost: rows.filter((r) => r.cur < r.prev).sort((a, b) => a.cur - a.prev - (b.cur - b.prev)).slice(0, 5),
  };
}

// ── Assemble ──────────────────────────────────────────────────────────────

function daysFrom(lastDay: string): string[] {
  return Array.from({ length: SPAN }, (_, i) => addDays(lastDay, -(SPAN - 1 - i)));
}

const ones = (days: string[]) => new Map(days.map((d) => [d, 1]));

export async function getImpact(userId: string): Promise<Impact> {
  const unavailable = (goal: ImpactGoal, label: string, question: string, metric: string, note: string, lastDay: string): GoalImpact => ({
    goal,
    label,
    question,
    metric,
    available: false,
    note,
    headline: { cur: null, prev: null, curEvents: 0, prevEvents: 0, verdict: "thin", change: null },
    weekly: [],
    ships: [],
    readings: [],
    lastDay,
  });
  if (!isSupabaseConfigured()) return { available: false, goals: [], health: null, searchProperty: null };

  const [raw, search] = await Promise.all([
    readRaw().catch((err) => {
      console.error("[impact] read failed:", err);
      return null;
    }),
    readSearch(userId).catch((err) => {
      console.error("[impact] search read failed:", err);
      return null;
    }),
  ]);

  const goals: GoalImpact[] = [];
  if (raw) {
    const days = daysFrom(raw.lastDay);
    const visitors = new Map(raw.visitors);
    const curFrom = addDays(raw.lastDay, -27);
    const prevFrom = addDays(raw.lastDay, -55);
    const prevTo = addDays(raw.lastDay, -28);
    const sumCur = (m: Map<string, number>) => sumRange(m, curFrom, raw.lastDay);
    const sumPrev = (m: Map<string, number>) => sumRange(m, prevFrom, prevTo);

    // Make money: checkouts opened per 1,000 visitors (sales are too few to rate yet).
    const checkouts = new Map(raw.checkouts);
    const money: Daily = { days, num: checkouts, den: visitors, scale: 1000 };
    goals.push({
      goal: "money",
      label: "Make money",
      question: "Are more visitors opening a checkout?",
      metric: "checkouts opened per 1,000 visitors",
      available: true,
      ...analyse(money, "money", raw.lastDay),
      readings: [
        { label: "Revenue", cur: `$${fmt(raw.revenue.cur)}`, prev: `$${fmt(raw.revenue.prev)}`, direction: direction(raw.revenue.cur, raw.revenue.prev) },
        { label: "Paid bookings", cur: fmt(raw.revenue.paidCur), prev: fmt(raw.revenue.paidPrev), direction: direction(raw.revenue.paidCur, raw.revenue.paidPrev) },
        { label: "Checkouts opened", cur: fmt(sumCur(checkouts)), prev: fmt(sumPrev(checkouts)), direction: direction(sumCur(checkouts), sumPrev(checkouts)) },
      ],
      lastDay: raw.lastDay,
    });

    // Get more listings: new listings per 1,000 visitors.
    const listings = new Map(raw.listings);
    const vShare = (b: [number, number]) => (b[1] ? b[0] / b[1] : 0);
    goals.push({
      goal: "listings",
      label: "Get more listings",
      question: "Are more visitors listing a project?",
      metric: "new listings per 1,000 visitors",
      available: true,
      ...analyse({ days, num: listings, den: visitors, scale: 1000 }, "listings", raw.lastDay),
      readings: [
        { label: "New listings", cur: fmt(sumCur(listings)), prev: fmt(sumPrev(listings)), direction: direction(sumCur(listings), sumPrev(listings)) },
        { label: "Verified at listing", cur: pct(vShare(raw.verifiedNew)), prev: pct(vShare(raw.verifiedPrev)), direction: direction(vShare(raw.verifiedNew), vShare(raw.verifiedPrev)) },
        { label: "Visitors", cur: fmt(sumCur(visitors)), prev: fmt(sumPrev(visitors)), direction: direction(sumCur(visitors), sumPrev(visitors)) },
      ],
      lastDay: raw.lastDay,
    });

    // Send visitors on: visits sent per 100 visitors.
    const outbound = new Map(raw.outbound);
    const older = (b: [number, number]) => (b[1] ? b[0] / b[1] : 0);
    goals.push({
      goal: "visits",
      label: "Send visitors to projects",
      question: "Are more visitors clicking through to the projects?",
      metric: "visits sent per 100 visitors",
      available: true,
      ...analyse({ days, num: outbound, den: visitors, scale: 100 }, "visits", raw.lastDay),
      readings: [
        { label: "Visits sent", cur: fmt(sumCur(outbound)), prev: fmt(sumPrev(outbound)), direction: direction(sumCur(outbound), sumPrev(outbound)) },
        {
          label: "Visits per listed project",
          cur: fmt(visitsPerListing(raw.windows.c28) ?? 0, 2),
          prev: fmt(visitsPerListing(raw.windows.p28) ?? 0, 2),
          direction: direction(visitsPerListing(raw.windows.c28) ?? 0, visitsPerListing(raw.windows.p28) ?? 0),
        },
        {
          label: "Share to listings older than 30 days",
          cur: pct(older(raw.olderShare.cur)),
          prev: pct(older(raw.olderShare.prev)),
          direction: direction(older(raw.olderShare.cur), older(raw.olderShare.prev)),
        },
      ],
      lastDay: raw.lastDay,
    });

    // Discover: are visitors opening more project pages, and more different ones?
    const viewDays = daysFrom(raw.lastDay).slice(-DISCOVERY_DAYS);
    const w = raw.windows;
    const olderShare = (b: [number, number]) => (b[1] ? b[0] / b[1] : 0);
    goals.push({
      goal: "discovery",
      label: "See more projects",
      question: "Are visitors opening more projects, and more different ones?",
      metric: "project pages viewed per 100 visitors",
      available: true,
      ...analyse({ days: viewDays, num: new Map(raw.views), den: visitors, scale: 100 }, "discovery", raw.lastDay),
      readings: [
        { label: "Project pages viewed", cur: fmt(w.c28.views), prev: fmt(w.p28.views), direction: direction(w.c28.views, w.p28.views) },
        { label: "Different projects viewed", cur: fmt(w.c28.viewedProjects), prev: fmt(w.p28.viewedProjects), direction: direction(w.c28.viewedProjects, w.p28.viewedProjects) },
        { label: "Different projects sent a visit", cur: fmt(w.c28.visitedProjects), prev: fmt(w.p28.visitedProjects), direction: direction(w.c28.visitedProjects, w.p28.visitedProjects) },
        {
          label: "Views of projects older than 30 days",
          cur: pct(olderShare(w.c28.olderViews)),
          prev: pct(olderShare(w.p28.olderViews)),
          direction: direction(olderShare(w.c28.olderViews), olderShare(w.p28.olderViews)),
        },
      ],
      lastDay: raw.lastDay,
    });

    // Email: visits back per 100 emails sent.
    const ev = new Map(raw.emailVisits);
    const sent = new Map(raw.emailsSent);
    const emailDaily: Daily = { days, num: ev, den: sent, scale: 100 };
    const emailAnalysis = analyse(emailDaily, "email", raw.lastDay);
    goals.push({
      goal: "email",
      label: "Email",
      question: "Do the emails bring people back?",
      metric: "visits back per 100 emails sent",
      available: true,
      ...emailAnalysis,
      readings: [
        { label: "Emails sent", cur: fmt(sumCur(sent)), prev: fmt(sumPrev(sent)), direction: null },
        { label: "Visits back from emails", cur: fmt(sumCur(ev)), prev: fmt(sumPrev(ev)), direction: direction(sumCur(ev), sumPrev(ev)) },
      ],
      lastDay: raw.lastDay,
    });
  }

  // Search: Google clicks per day to realrank.lol.
  const searchLabel = ["Search traffic", "Is Google sending realrank.lol more clicks?", "Google clicks per day"] as const;
  if (search?.property && !search.error && search.daily.length) {
    const days = daysFrom(search.lastDay);
    const clicks = new Map(search.daily.map(([d, c]) => [d, c]));
    const impressions = new Map(search.daily.map(([d, , i]) => [d, i]));
    const curFrom = addDays(search.lastDay, -27);
    const prevFrom = addDays(search.lastDay, -55);
    const prevTo = addDays(search.lastDay, -28);
    const imCur = sumRange(impressions, curFrom, search.lastDay);
    const imPrev = sumRange(impressions, prevFrom, prevTo);
    const clCur = sumRange(clicks, curFrom, search.lastDay);
    const clPrev = sumRange(clicks, prevFrom, prevTo);
    goals.splice(3, 0, {
      goal: "search",
      label: searchLabel[0],
      question: searchLabel[1],
      metric: searchLabel[2],
      available: true,
      ...analyse({ days, num: clicks, den: ones(days), scale: 1 }, "search", search.lastDay),
      readings: [
        { label: "Impressions", cur: fmt(imCur), prev: fmt(imPrev), direction: direction(imCur, imPrev) },
        { label: "Click-through rate", cur: imCur ? `${fmt((clCur / imCur) * 100, 1)}%` : "—", prev: imPrev ? `${fmt((clPrev / imPrev) * 100, 1)}%` : "—", direction: imCur && imPrev ? direction(clCur / imCur, clPrev / imPrev) : null },
      ],
      pages: pageMoves(search.pagesCur, search.pagesPrev),
      lastDay: search.lastDay,
    });
  } else {
    const lastDay = search?.lastDay ?? dayOf(Date.now() - 3 * DAY_MS);
    const note = search?.error
      ? search.error
      : search?.property
        ? "Search Console has no data for this range yet."
        : `Connect the Google account that owns realrank.lol in Search Console (Setup on the Overview) to read this goal.`;
    goals.splice(Math.min(3, goals.length), 0, unavailable("search", searchLabel[0], searchLabel[1], searchLabel[2], note, lastDay));
  }

  // Tell it as the visitor's story: arrive → discover → visit → list → pay, then come back.
  const ordered = STORY.flatMap(({ goal, step }) => goals.filter((g) => g.goal === goal).map((g) => ({ ...g, step })));
  const health = raw ? { lastDay: raw.lastDay, cur: raw.windows.c7, prev: raw.windows.p7 } : null;
  return { available: Boolean(raw), goals: ordered, health, searchProperty: search?.property ?? null };
}

/** The order the dashboard tells things in, and each goal's place in it. */
export const STORY: { goal: ImpactGoal; step: string; chapter: string }[] = [
  { goal: "search", step: "1 · Arrive", chapter: "arrive" },
  { goal: "discovery", step: "2 · Discover", chapter: "discover" },
  { goal: "visits", step: "3 · Visit", chapter: "visit" },
  { goal: "listings", step: "4 · List", chapter: "list" },
  { goal: "money", step: "5 · Pay", chapter: "pay" },
  { goal: "email", step: "Come back", chapter: "return" },
];

/** Last 7 complete days vs the 7 before, for the story at the top of Analytics. */
export interface Story {
  available: boolean;
  lastDay: string;
  cur: Win;
  prev: Win;
  /** Last 28 complete days, for counts too small to read week by week. */
  month: Win;
}

export async function getStory(): Promise<Story | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const raw = await readRaw();
    return { available: true, lastDay: raw.lastDay, cur: raw.windows.c7, prev: raw.windows.p7, month: raw.windows.c28 };
  } catch (err) {
    console.error("[impact] story read failed:", err);
    return null;
  }

}
