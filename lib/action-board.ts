import "server-only";

import { createServiceClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { fetchAll } from "@/lib/supabase/fetch-all";
import { getEventHitsBetween, getOutboundClicks, getSiteTrafficSeries } from "@/lib/data";
import { getGrowth } from "@/lib/growth";
import { getSetupCheck } from "@/lib/admin-log";
import { checkinStatus, getEmailReturns } from "@/lib/comeback";
import { SPOTLIGHT, LAUNCH_BOOST } from "@/lib/spotlight";
import { SPONSOR } from "@/lib/sponsor";

/**
 * The owner's "what should I do next?" board: the numbers that drive a
 * decision (visitors, listings, revenue, visits sent), the money funnel from
 * the Spotlight lane to a paid booking, traffic sources this week vs last, and
 * a short, ranked list of actions worked out from those numbers. Every figure
 * is first-party and aggregate; nothing here is per-person.
 */

const DAY_MS = 86_400_000;
const day = (t: number) => new Date(t).toISOString().slice(0, 10);
const dollars = (price: string) => Number(price.replace(/[^0-9.]/g, "")) || 0;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

export interface Kpi {
  cur: number;
  prev: number;
}

export interface MoneyFunnel {
  /** Times the Spotlight lane was on screen. */
  laneViews: number;
  /** Clicks on "Book a Spotlight" links (lane, emails, success screen). */
  bookingClicks: number;
  /** Checkouts opened: Spotlight, Launch boost or Sponsor. */
  checkoutClicks: number;
  /** Paid bookings (comps, hand-started runs and free re-runs excluded). */
  paid: number;
  boosts: number;
}

export interface SourceTrend {
  label: string;
  cur: number;
  prev: number;
}

/** One source, DataFast-style: what it brought in over 30 days, and its trend this week. */
export interface SourceRow {
  label: string;
  visits: number;
  listings: number;
  checkouts: number;
  paid: number;
  revenue: number;
  /** Visits this week and last week. */
  cur7: number;
  prev7: number;
}

export interface Action {
  /** Higher first. */
  priority: number;
  kind: "fix" | "money" | "grow" | "watch";
  title: string;
  why: string;
  href?: string;
  cta?: string;
}

export interface ActionBoard {
  available: boolean;
  visitors: Kpi;
  listings: Kpi;
  /** Dollars from Spotlight + Launch boost payments (before fees). */
  revenue: Kpi;
  /** Sponsor slots billing now × their monthly price. */
  sponsorMrr: number;
  activeSponsors: number;
  visitsSent: Kpi;
  funnel: MoneyFunnel;
  sources: SourceTrend[];
  /** Share of last 7 days' visits with no known source (the "Direct" rows). */
  unknownShare: number;
  /** Revenue ÷ visitors over 30 days. */
  revenuePerVisitor: number;
  /** New listings ÷ visitors over 30 days. */
  listingRate: number;
  /** Visitors and revenue per day, last 30 days (oldest first). */
  daily: { day: string; visitors: number; revenue: number }[];
  /** Sources with visits, goals and revenue over 30 days. */
  sourceRows: SourceRow[];
  /** Revenue from payments made before source tracking existed (no source). */
  unattributedRevenue: number;
  /** Outbound clicks to listed sites by the page they came from, last 30 days (most first). */
  outboundBySurface: { surface: string; clicks: number }[];
  actions: Action[];
}

const PAID = (id: string) => !/^(admin-|manual-|rerun-)/.test(id);

/** Paid Spotlight/boost bookings in [from, to). */
async function paidBookings(supabase: ReturnType<typeof createServiceClient>, from: number, to: number) {
  const rows = await fetchAll((a, b) =>
    supabase
      .from("spotlight_payments")
      .select("payment_id, plan, refunded_at, created_at, source")
      .gte("created_at", new Date(from).toISOString())
      .lt("created_at", new Date(to).toISOString())
      .order("payment_id")
      .range(a, b),
  );
  const paid = rows.filter((r) => !r.refunded_at && PAID(r.payment_id));
  const boosts = paid.filter((r) => r.plan === "boost").length;
  const value = (r: { plan: string | null }) => (r.plan === "boost" ? dollars(LAUNCH_BOOST.price) : dollars(SPOTLIGHT.price));
  return {
    count: paid.length,
    boosts,
    dollars: sum(paid.map(value)),
    rows: paid.map((r) => ({ day: r.created_at.slice(0, 10), source: (r as { source?: string | null }).source ?? null, value: value(r) })),
  };
}

/** Source visits per label for days in [fromDay, toDay]. */
async function sourcesBetween(supabase: ReturnType<typeof createServiceClient>, fromDay: string, toDay: string) {
  const rows = await fetchAll((a, b) =>
    supabase
      .from("site_traffic_breakdown")
      .select("label, hits, day")
      .eq("dimension", "source")
      .gte("day", fromDay)
      .lte("day", toDay)
      .order("day")
      .order("label")
      .range(a, b),
  );
  const m = new Map<string, number>();
  for (const r of rows) m.set(r.label, (m.get(r.label) ?? 0) + Number(r.hits));
  return m;
}

/** Listers with an email who haven't had their one-time check-in yet. */
async function checkinsWaiting(supabase: ReturnType<typeof createServiceClient>): Promise<number> {
  const [listers, done, unsub] = await Promise.all([
    fetchAll((a, b) =>
      supabase.from("listed_sites").select("submitter_email, id").eq("is_active", true).not("submitter_email", "is", null).order("id").range(a, b),
    ),
    fetchAll((a, b) => supabase.from("email_log").select("recipient, id").eq("kind", "listing_checkin").order("id").range(a, b)),
    fetchAll((a, b) => supabase.from("email_unsubscribes").select("email").order("email").range(a, b)),
  ]);
  const skip = new Set([...done.map((r) => r.recipient), ...unsub.map((r) => r.email)].map((e) => e.trim().toLowerCase()));
  return new Set(listers.map((r) => r.submitter_email!.trim().toLowerCase()).filter((e) => e && !skip.has(e))).size;
}

const isDirect = (label: string) => label.startsWith("Direct");

export async function getActionBoard(now = Date.now()): Promise<ActionBoard> {
  const empty: ActionBoard = {
    available: false,
    visitors: { cur: 0, prev: 0 },
    listings: { cur: 0, prev: 0 },
    revenue: { cur: 0, prev: 0 },
    sponsorMrr: 0,
    activeSponsors: 0,
    visitsSent: { cur: 0, prev: 0 },
    funnel: { laneViews: 0, bookingClicks: 0, checkoutClicks: 0, paid: 0, boosts: 0 },
    sources: [],
    unknownShare: 0,
    revenuePerVisitor: 0,
    listingRate: 0,
    daily: [],
    sourceRows: [],
    unattributedRevenue: 0,
    outboundBySurface: [],
    actions: [],
  };
  if (!isSupabaseConfigured()) return empty;
  try {
    const supabase = createServiceClient();
    const today = day(now);
    const d30 = day(now - 29 * DAY_MS);
    const d7 = day(now - 6 * DAY_MS);
    const p7from = day(now - 13 * DAY_MS);
    const p7to = day(now - 7 * DAY_MS);

    const [series, growth, revCur, revPrev, sent30, sent60, src7, srcPrev7, src30, goalRows, surfaceRows, sponsors, setup, emailReturns, waiting, ...events] =
      await Promise.all([
        getSiteTrafficSeries(60),
        getGrowth(),
        paidBookings(supabase, now - 30 * DAY_MS, now + 1),
        paidBookings(supabase, now - 60 * DAY_MS, now - 30 * DAY_MS),
        getOutboundClicks(30),
        getOutboundClicks(60),
        sourcesBetween(supabase, d7, today),
        sourcesBetween(supabase, p7from, p7to),
        sourcesBetween(supabase, d30, today),
        fetchAll((a, b) =>
          supabase
            .from("site_events")
            .select("event, label, hits, day")
            .like("event", "goal:%")
            .gte("day", d30)
            .order("day")
            .order("event")
            .order("label")
            .range(a, b),
        ),
        fetchAll((a, b) =>
          supabase
            .from("site_events")
            .select("label, hits, day")
            .eq("event", "outbound_surface")
            .gte("day", d30)
            .order("day")
            .order("label")
            .range(a, b),
        ),
        supabase.from("sponsor_subscriptions").select("status, paid_through"),
        getSetupCheck(),
        getEmailReturns(30),
        checkinsWaiting(supabase),
        getEventHitsBetween("lane_view", d30, today),
        getEventHitsBetween("spotlight_click", d30, today),
        getEventHitsBetween("spotlight_checkout_click", d30, today),
        getEventHitsBetween("boost_checkout_click", d30, today),
        getEventHitsBetween("sponsor_checkout_click", d30, today),
        getEventHitsBetween("sponsor_click", d30, today),
      ]);
    const [laneViews, spotlightClicks, spotlightCheckouts, boostCheckouts, sponsorCheckouts, sponsorClicks] = events;

    // ── KPIs ────────────────────────────────────────────────────────────
    const last = series.slice(-30);
    const before = series.slice(0, Math.max(0, series.length - 30)).slice(-30);
    const visitors = { cur: sum(last.map((d) => d.visitors)), prev: sum(before.map((d) => d.visitors)) };
    const listingsSeries = growth.series.find((s) => s.key === "listings");
    const listings = { cur: listingsSeries?.last30 ?? 0, prev: listingsSeries?.prev30 ?? 0 };
    const sentCur = sum([...sent30.values()]);
    const visitsSent = { cur: sentCur, prev: Math.max(0, sum([...sent60.values()]) - sentCur) };
    const billing = (sponsors.data ?? []).filter(
      (s) => ["active", "on_hold"].includes(s.status) && s.paid_through && Date.parse(s.paid_through) > now,
    );
    const activeSponsors = billing.length;
    const sponsorMrr = activeSponsors * dollars(SPONSOR.price);

    const funnel: MoneyFunnel = {
      laneViews,
      bookingClicks: spotlightClicks + sponsorClicks,
      checkoutClicks: spotlightCheckouts + boostCheckouts + sponsorCheckouts,
      paid: revCur.count,
      boosts: revCur.boosts,
    };

    // ── Sources this week vs last ─────────────────────────────────────────
    const labels = new Set([...src7.keys(), ...srcPrev7.keys()]);
    const sources = [...labels]
      .map((label) => ({ label, cur: src7.get(label) ?? 0, prev: srcPrev7.get(label) ?? 0 }))
      .sort((a, b) => b.cur - a.cur || b.prev - a.prev);
    const total7 = sum([...src7.values()]);
    const unknown7 = sum([...src7.entries()].filter(([l]) => isDirect(l)).map(([, v]) => v));
    const unknownShare = total7 > 0 ? unknown7 / total7 : 0;

    // ── Revenue-first views (as DataFast does): per day and per source ─────
    const revenueByDay = new Map<string, number>();
    for (const r of revCur.rows) revenueByDay.set(r.day, (revenueByDay.get(r.day) ?? 0) + r.value);
    const daily = last.map((d) => ({ day: d.day, visitors: d.visitors, revenue: revenueByDay.get(d.day) ?? 0 }));

    const rowsBySource = new Map<string, SourceRow>();
    const row = (label: string) => {
      let r = rowsBySource.get(label);
      if (!r) {
        r = { label, visits: 0, listings: 0, checkouts: 0, paid: 0, revenue: 0, cur7: src7.get(label) ?? 0, prev7: srcPrev7.get(label) ?? 0 };
        rowsBySource.set(label, r);
      }
      return r;
    };
    for (const [label, hits] of src30) row(label).visits += hits;
    for (const g of goalRows) {
      const label = (g.label || "unknown").trim() || "unknown";
      const hits = Number(g.hits);
      if (g.event === "goal:listing_created") row(label).listings += hits;
      else if (g.event.endsWith("_checkout_click")) row(label).checkouts += hits;
    }
    let unattributedRevenue = 0;
    for (const r of revCur.rows) {
      if (!r.source) {
        unattributedRevenue += r.value;
        continue;
      }
      const sr = row(r.source);
      sr.paid += 1;
      sr.revenue += r.value;
    }
    const sourceRows = [...rowsBySource.values()]
      .filter((r) => r.visits > 0 || r.listings > 0 || r.checkouts > 0 || r.revenue > 0)
      .sort((a, b) => b.revenue - a.revenue || b.listings - a.listings || b.visits - a.visits)
      .slice(0, 15);

    // ── Actions ───────────────────────────────────────────────────────────
    const actions: Action[] = [];
    const problems = setup.filter((s) => !s.ok);
    if (problems.length) {
      actions.push({
        priority: 100,
        kind: "fix",
        title: problems.length === 1 ? `Fix: ${problems[0].label.replace(/ is set$/, " isn't set")}` : `Fix ${problems.length} setup problems`,
        why: problems.length === 1 ? problems[0].fix : problems.map((p) => p.label).join(" · "),
        href: "/admin/placements",
        cta: "Open setup",
      });
    }
    // Monday and Tuesday: last week's top 10 is fresh. Posting it on X and
    // the makers sharing their "#N trending" placement brings people back.
    const weekday = new Date(now).getUTCDay();
    if (weekday === 1 || weekday === 2) {
      actions.push({
        priority: 70,
        kind: "grow",
        title: "Post last week's trending projects on X",
        why: "The new top 10 is ready, written to fit one post. The projects in it now show a \"#N trending\" chip with a Share button, so their makers can repost it.",
        href: "/dashboard/analytics#x-post",
        cta: "Open the post",
      });
    }
    if (funnel.paid === 0 && funnel.checkoutClicks >= 3) {
      actions.push({
        priority: 90,
        kind: "money",
        title: `${funnel.checkoutClicks} checkouts opened, nobody paid`,
        why: "People want it but stop at payment. Open a checkout yourself on your phone: is the price what the page says, does it load fast, are the payment methods there? A personal note to the people who list (the check-in email) can tip a hesitant buyer.",
        href: "/spotlight",
        cta: "Test the checkout",
      });
    } else if (funnel.paid === 0 && laneViews >= 200 && funnel.checkoutClicks < 3) {
      actions.push({
        priority: 85,
        kind: "money",
        title: `Spotlight lane seen ${laneViews.toLocaleString("en-US")} times, ${funnel.checkoutClicks} checkout${funnel.checkoutClicks === 1 ? "" : "s"} opened`,
        why: "Visitors see the offer but almost nobody starts a booking. Ask directly: email your verified owners personally, and switch on the one-time check-in so every lister hears about it once.",
        href: "/admin/emails",
        cta: "Go to emails",
      });
    }
    if (!(await checkinStatus()).enabled && waiting > 0) {
      actions.push({
        priority: 80,
        kind: "money",
        title: `${waiting.toLocaleString("en-US")} listers haven't had their check-in email`,
        why: "One email each with their listing's numbers and the Spotlight offer, 50 a day. It's the cheapest way to put the offer in front of people who already chose RealRank. Read the drafts, then set LISTING_CHECKIN_ENABLED=true.",
        href: "/admin/emails",
        cta: "Read the drafts",
      });
    }
    if (visitors.prev >= 100) {
      const r = (visitors.cur - visitors.prev) / visitors.prev;
      if (r <= -0.2) {
        actions.push({
          priority: 75,
          kind: "watch",
          title: `Visitors down ${Math.round(-r * 100)}% vs the 30 days before`,
          why: "Check the falling sources below first; a single source drying up usually explains it. Then check Search Console for realrank.lol for lost Google clicks.",
          href: "#sources",
          cta: "See sources",
        });
      } else if (r >= 0.2) {
        actions.push({
          priority: 40,
          kind: "grow",
          title: `Visitors up ${Math.round(r * 100)}% vs the 30 days before`,
          why: "Find out which source did it (below) and do more of that this week.",
          href: "#sources",
          cta: "See sources",
        });
      }
    }
    // Rising and new sources: worth doing again. Falling ones: worth a look.
    // A big source with 30 days of traffic and no conversion at all isn't worth "doing again".
    const neverConverts = new Set(
      sourceRows.filter((r) => r.visits >= 100 && r.listings === 0 && r.checkouts === 0 && r.revenue === 0).map((r) => r.label),
    );
    const rising = sources
      .filter((s) => !isDirect(s.label) && !neverConverts.has(s.label) && s.cur >= 10 && (s.prev === 0 || s.cur >= s.prev * 1.5))
      .slice(0, 2);
    for (const s of rising) {
      actions.push({
        priority: 60,
        kind: "grow",
        title: s.prev === 0 ? `New source: ${s.label} sent ${s.cur} visits this week` : `${s.label} is rising: ${s.cur} visits this week, up from ${s.prev}`,
        why: s.label.startsWith("email-")
          ? "An email is bringing people back. Keep it going and look at which link they clicked."
          : "Whatever happened there (a post, a mention, a listing) is working. Do it again: post there, reply to the thread, thank whoever linked you.",
        href: "#sources",
        cta: "See sources",
      });
    }
    const falling = sources.filter((s) => !isDirect(s.label) && s.prev >= 20 && s.cur <= s.prev * 0.5).slice(0, 1);
    for (const s of falling) {
      actions.push({
        priority: 55,
        kind: "watch",
        title: `${s.label} fell: ${s.cur} visits this week, down from ${s.prev}`,
        why: "Check the link still works and still points at RealRank. If it was a one-off post, plan the next one.",
        href: "#sources",
        cta: "See sources",
      });
    }
    // Which sources convert (revenue-first): the best one deserves more effort,
    // and a big one that never converts deserves a look.
    const overallRate = visitors.cur > 0 ? listings.cur / visitors.cur : 0;
    const converters = sourceRows
      .filter((r) => !isDirect(r.label) && r.label !== "unknown" && r.visits >= 20 && (r.listings >= 3 || r.revenue > 0))
      .map((r) => ({ r, rate: r.listings / r.visits }))
      .sort((a, b) => b.r.revenue - a.r.revenue || b.rate - a.rate);
    const best = converters[0];
    if (best && (best.r.revenue > 0 || best.rate >= overallRate * 1.5)) {
      actions.push({
        // Revenue outranks traffic: a source that pays beats one that's merely rising.
        priority: best.r.revenue > 0 ? 70 : 58,
        kind: "grow",
        title:
          best.r.revenue > 0
            ? `${best.r.label} brings paying customers: $${best.r.revenue} from ${best.r.visits} visits`
            : `${best.r.label} converts best: ${best.r.listings} listings from ${best.r.visits} visits (${Math.round(best.rate * 100)}%)`,
        why: "Visitors from here act, not just browse. Put more effort there this week: post again, update your listing on it, or ask for a feature.",
        href: "#sources",
        cta: "See sources",
      });
    }
    const dud = sourceRows.find((r) => !isDirect(r.label) && r.label !== "unknown" && r.visits >= 100 && r.listings === 0 && r.checkouts === 0);
    if (dud) {
      actions.push({
        priority: 45,
        kind: "watch",
        title: `${dud.label} sent ${dud.visits} visits and none of them converted`,
        why: "Check where those visitors land (Landing pages, below) and whether that page asks them to list or book. If it's the wrong audience, spend your time elsewhere.",
        href: "#sources",
        cta: "See sources",
      });
    }
    if (total7 >= 50 && unknownShare >= 0.4) {
      actions.push({
        priority: 50,
        kind: "grow",
        title: `${Math.round(unknownShare * 100)}% of this week's visits have no known source`,
        why: "Many directories and apps don't pass a referrer. Add ?utm_source=<name> to every link you control (directory listings, bios, posts), e.g. https://www.realrank.lol/?utm_source=saashub, and each one shows up as its own source.",
        href: "#sources",
        cta: "See sources",
      });
    }
    const listingsWeek = listingsSeries ? { cur: listingsSeries.last7, prev: listingsSeries.prev7 } : null;
    if (listingsWeek && listingsWeek.prev >= 10 && listingsWeek.cur <= listingsWeek.prev * 0.7) {
      actions.push({
        priority: 65,
        kind: "watch",
        title: `New listings slowed: ${listingsWeek.cur} this week vs ${listingsWeek.prev} last week`,
        why: "Listings are your top-of-funnel. Re-share the submit page where makers hang out, and check the sources that used to send them.",
        href: "/submit",
        cta: "Open the submit page",
      });
    }
    const emailSent = sum(emailReturns.rows.map((r) => r.sent));
    const emailVisits = sum(emailReturns.rows.map((r) => r.visits));
    if (emailSent >= 30 && emailVisits / emailSent < 0.1) {
      actions.push({
        priority: 35,
        kind: "watch",
        title: `Emails bring few people back: ${emailVisits} visits from ${emailSent} sent`,
        why: "Make the first link the most useful one (their listing or rank), keep subjects specific, and check they aren't landing in spam.",
        href: "/admin/emails",
        cta: "See email returns",
      });
    }
    const verified = growth.verifiedListings;
    const liveListings = growth.series.find((s) => s.key === "listings")?.live ?? 0;
    if (liveListings >= 100 && verified / liveListings < 0.1) {
      actions.push({
        priority: 30,
        kind: "grow",
        title: `Only ${verified} of ${liveListings} listings are verified`,
        why: "Every verified listing puts a RealRank badge (a link back to you) on the owner's site. The check-in email already asks unverified listers to add it.",
        href: "/admin/emails",
        cta: "Go to emails",
      });
    }
    actions.sort((a, b) => b.priority - a.priority);

    return {
      available: true,
      visitors,
      listings,
      revenue: { cur: revCur.dollars, prev: revPrev.dollars },
      sponsorMrr,
      activeSponsors,
      visitsSent,
      funnel,
      sources: sources.slice(0, 10),
      unknownShare,
      revenuePerVisitor: visitors.cur > 0 ? revCur.dollars / visitors.cur : 0,
      listingRate: visitors.cur > 0 ? listings.cur / visitors.cur : 0,
      daily,
      sourceRows,
      unattributedRevenue,
      outboundBySurface: [
        ...surfaceRows.reduce((m, r) => m.set(r.label || "other", (m.get(r.label || "other") ?? 0) + Number(r.hits)), new Map<string, number>()),
      ]
        .map(([surface, clicks]) => ({ surface, clicks }))
        .sort((a, b) => b.clicks - a.clicks),
      actions: actions.slice(0, 5),
    };
  } catch (err) {
    console.error("[action-board] failed:", err);
    return empty;
  }
}
