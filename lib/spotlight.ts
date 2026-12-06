import { siteConfig } from "@/lib/config";
import type { Listing } from "@/lib/listed";

/**
 * Spotlight — RealRank's paid placement, built around the core rule: money buys
 * labelled visibility, never a rank, a "verified" mark, or a followed link.
 *
 *  - Open to every listed project. Verification is separate and earned (the
 *    badge or Search Console): it brings the checkmark and the followed link,
 *    and money never buys either.
 *  - A separate, labelled lane on the directory pages; never inserted into the
 *    ranked leaderboard and never touching anyone's momentum score.
 *  - Outbound links in the lane are rel="sponsored".
 *  - A fixed number of concurrent slots, so a spotlight actually stands out.
 *  - Results are shown honestly afterwards (clicks sent during vs before).
 *
 * Offer terms live here so every surface quotes the same numbers.
 */
export const SPOTLIGHT = {
  price: "$25",
  days: 7,
  slots: 3,
  /**
   * The re-run promise: a paid run that sends fewer visits than this gets one
   * more run free (once; a free re-run never earns another). Costs an unsold
   * slot, not cash, and takes the risk out of a first booking.
   */
  rerunFloor: 10,
} as const;

/**
 * Launch boost: a Spotlight run plus a labelled feature in the Monday emails
 * and a post from RealRank's X account. Same slots, same rules.
 */
export const LAUNCH_BOOST = {
  price: "$49",
  days: SPOTLIGHT.days,
  extras: ["Featured in the Monday emails, labelled “Sponsored”", "A post about it from RealRank on X"],
} as const;

export type SpotlightPlan = "spotlight" | "boost";

/**
 * How the two plans are told apart, everywhere they're offered: who each is
 * for, and a side-by-side list of what's included. One definition so the
 * booking page, the "You're listed" screen and pricing always agree.
 */
export const PLAN_COPY: Record<SpotlightPlan, { name: string; price: string; bestFor: string; pitch: string }> = {
  spotlight: {
    name: "Spotlight",
    price: SPOTLIGHT.price,
    bestFor: "Best for a live project that wants steady visitors",
    pitch: "A week at the top of the directory.",
  },
  boost: {
    name: "Launch boost",
    price: LAUNCH_BOOST.price,
    bestFor: "Best for launch week, when you want something new noticed",
    pitch: "The Spotlight, plus our emails and our X account.",
  },
};

export const PLAN_FEATURES: { label: string; spotlight: boolean; boost: boolean }[] = [
  { label: `Top of the directory, its category page and the homepage for ${SPOTLIGHT.days} days`, spotlight: true, boost: true },
  { label: "A report of the views and visits it got you", spotlight: true, boost: true },
  { label: `Fewer than ${SPOTLIGHT.rerunFloor} visits? It runs again, free`, spotlight: true, boost: true },
  { label: "Featured in the Monday emails to site owners and makers", spotlight: false, boost: true },
  { label: "A post about it from RealRank on X", spotlight: false, boost: true },
];

/** Listings this new are nudged toward the Launch boost; older ones toward Spotlight. */
const LAUNCH_WINDOW_DAYS = 30;

export function recommendedPlan(createdAt: string | null | undefined, now = Date.now()): SpotlightPlan {
  if (!createdAt) return "boost";
  return now - Date.parse(createdAt) <= LAUNCH_WINDOW_DAYS * DAY_MS ? "boost" : "spotlight";
}

export function planName(plan: SpotlightPlan): string {
  return plan === "boost" ? "Launch boost" : "Spotlight";
}

export function planPrice(plan: SpotlightPlan): string {
  return plan === "boost" ? LAUNCH_BOOST.price : SPOTLIGHT.price;
}

const DAY_MS = 86_400_000;

/** A booked run: live now, or queued to start when a slot frees up. */
function windowOf(l: Listing): { start: number; end: number } | null {
  if (!l.spotlightUntil) return null;
  const end = Date.parse(l.spotlightUntil);
  const start = l.spotlightStartedAt ? Date.parse(l.spotlightStartedAt) : end - SPOTLIGHT.days * DAY_MS;
  return { start, end };
}

/** Live right now (started, not ended). A queued booking isn't live yet. */
export function isSpotlighted(listing: Listing, now = Date.now()): boolean {
  const w = windowOf(listing);
  return Boolean(w && w.start <= now && w.end > now);
}

/** Booked and paid, waiting for a free slot. */
export function isSpotlightQueued(listing: Listing, now = Date.now()): boolean {
  const w = windowOf(listing);
  return Boolean(w && w.start > now && w.end > now);
}

/** Paid spotlights that are live right now, earliest-booked first. */
export function activeSpotlights(listings: Listing[], now = Date.now()): Listing[] {
  return listings
    .filter((l) => isSpotlighted(l, now))
    .sort((a, b) => windowOf(a)!.start - windowOf(b)!.start);
}

/**
 * When a new `days`-long run could start without ever putting more than
 * `slots` spotlights live at once: now if there's room for the whole run,
 * otherwise the first moment a slot frees up for long enough. Runs are the
 * live and queued bookings. Pure, so the booking pages and the payment
 * webhook agree on the date.
 */
export function earliestSpotlightStart(
  runs: { start: number; end: number }[],
  now = Date.now(),
  days: number = SPOTLIGHT.days,
  slots: number = SPOTLIGHT.slots,
): number {
  const len = days * DAY_MS;
  const upcoming = runs.filter((r) => r.end > now);
  const candidates = [now, ...upcoming.map((r) => r.end)].sort((a, b) => a - b);
  for (const t of candidates) {
    // Occupancy only rises when a run starts, so check t and every start inside [t, t + len).
    const checkpoints = [t, ...upcoming.map((r) => r.start).filter((s) => s > t && s < t + len)];
    const fits = checkpoints.every((p) => upcoming.filter((r) => r.start <= p && r.end > p).length < slots);
    if (fits) return t;
  }
  return candidates[candidates.length - 1];
}

/** Every booked run (live or queued), for scheduling. */
export function spotlightRuns(listings: Listing[], now = Date.now()): { start: number; end: number }[] {
  return listings.map(windowOf).filter((w): w is { start: number; end: number } => Boolean(w && w.end > now));
}

/**
 * Slots live right now, and when a run booked today would start: `nextOpens`
 * is null when it would start immediately, otherwise the ISO date it's queued
 * for. Booking is never refused for want of a slot — it queues.
 */
export function spotlightAvailability(listings: Listing[], now = Date.now()): {
  slotsLeft: number;
  nextOpens: string | null;
} {
  const slotsLeft = Math.max(0, SPOTLIGHT.slots - activeSpotlights(listings, now).length);
  const start = earliestSpotlightStart(spotlightRuns(listings, now), now);
  return { slotsLeft, nextOpens: start > now ? new Date(start).toISOString() : null };
}

/**
 * Checkout link for spotlighting `host` (a Dodo static payment link:
 * SPOTLIGHT_CHECKOUT_URL, or LAUNCH_BOOST_CHECKOUT_URL for the boost). The host
 * and plan travel as metadata so the payment webhook knows what to activate,
 * and the buyer is returned to their listing. Server-only (reads the
 * environment); null when that checkout isn't configured.
 */
export function spotlightCheckoutUrl(host: string, plan: SpotlightPlan = "spotlight"): string | null {
  const raw = (plan === "boost" ? process.env.LAUNCH_BOOST_CHECKOUT_URL : process.env.SPOTLIGHT_CHECKOUT_URL)?.trim();
  if (!raw || !/^https:\/\//.test(raw)) return null;
  try {
    const u = new URL(raw);
    u.searchParams.set("quantity", "1");
    u.searchParams.set("metadata_kind", "spotlight");
    u.searchParams.set("metadata_plan", plan);
    u.searchParams.set("metadata_host", host);
    u.searchParams.set("redirect_url", `${siteConfig.url}/listed/${host}?spotlight=success`);
    return u.toString();
  } catch {
    return null;
  }
}

/** "Nov 17" — short, unambiguous date for slot/expiry copy. */
export function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
