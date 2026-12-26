import "server-only";
import { cache } from "react";
import { restrictedContent, RESTRICTED_MESSAGE } from "@/lib/content-policy";
import { fetchAll } from "@/lib/supabase/fetch-all";

import { randomUUID } from "node:crypto";
import { unstable_cache, revalidateTag } from "next/cache";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createServiceClient } from "@/lib/supabase/server";
import { hostname } from "@/lib/utils";
import { categories, siteConfig, PRICING_OPTIONS, PLATFORM_OPTIONS } from "@/lib/config";
import { enrichListing } from "@/lib/listing-enrich";
import { isIndexableListing, LISTING_INDEX_STEP } from "@/lib/indexing";
import { SPOTLIGHT, earliestSpotlightStart, type SpotlightPlan } from "@/lib/spotlight";
import type { ListedSite } from "@/lib/supabase/types";

/**
 * The open "$0 listing" tier. Anyone can list a project without connecting
 * Search Console; listings live in their own table and on their own /listed
 * board, kept off the verified momentum leaderboard. Listing is free and needs
 * no badge (since Oct 7, 2026); adding the badge later makes a listing
 * owner-verified, with a dofollow link. Whether a page is indexed is decided
 * by lib/indexing.ts (isIndexableListing).
 * Connecting Search Console is the next rung: it promotes the site into
 * published_sites. All writes go through this module with the service role;
 * the table has no open insert policy.
 */

export const LISTED_TAG = "listed-sites";

/** Public-facing listing row (no internal ids/PII leaked to the UI). */
export interface Listing {
  host: string;
  siteUrl: string;
  displayName: string;
  tagline: string | null;
  description: string | null;
  category: string | null;
  /** The established tool this project is a free/indie alternative to, if declared. */
  alternativeTo: string | null;
  /** Structured profile fields (see PRICING_OPTIONS / PLATFORM_OPTIONS). */
  pricing: string | null;
  platforms: string[];
  details: string | null;
  ownerVerified: boolean;
  createdAt: string;
  /** Paid Spotlight window (labelled sponsored placement; never affects rank). */
  spotlightStartedAt: string | null;
  spotlightUntil: string | null;
}

function toListing(row: ListedSite): Listing {
  return {
    host: row.host,
    siteUrl: row.site_url,
    displayName: row.display_name,
    tagline: row.tagline,
    description: row.description ?? null,
    category: row.category,
    alternativeTo: row.alternative_to,
    // Fields added by a later migration — tolerate their absence (?? ) so the
    // directory keeps working on a DB where the migration hasn't run yet.
    pricing: row.pricing ?? null,
    platforms: row.platforms ?? [],
    details: row.details ?? null,
    ownerVerified: row.owner_verified,
    createdAt: row.created_at,
    spotlightStartedAt: row.spotlight_started_at ?? null,
    spotlightUntil: row.spotlight_until ?? null,
  };
}

const MAX = { name: 80, tagline: 120, description: 400, alternativeTo: 60, details: 1000 } as const;
/** A listing must describe itself — what it does, who it's for, a differentiator. */
const DESC_MIN = 100;
/** Reject a submission only when the AI is at least this sure it isn't legit. */
const LEGIT_REJECT_CONFIDENCE = 0.8;
const VALID_CATEGORIES = new Set<string>(categories.map((c) => c.slug));

// Structured-field vocabularies live in lib/config (client-safe); here we only
// need the validation sets.
const VALID_PRICING = new Set<string>(PRICING_OPTIONS);
const VALID_PLATFORMS = new Set<string>(PLATFORM_OPTIONS);

/**
 * Normalize arbitrary user input (a URL or a bare domain) to a registrable
 * host: lowercased, no scheme, no `www.`, no path. Returns null when the input
 * isn't a plausible public web host (needs a dot, no spaces, valid label chars).
 */
export function normalizeHost(input: string): string | null {
  const raw = input.trim().toLowerCase();
  if (!raw) return null;
  const withScheme = /^https?:\/\//.test(raw) ? raw : `https://${raw}`;
  let host: string;
  try {
    host = new URL(withScheme).hostname;
  } catch {
    return null;
  }
  host = host.replace(/^www\./, "");
  // A public host has at least one dot and only valid label characters.
  if (!host.includes(".")) return null;
  if (!/^[a-z0-9.-]+$/.test(host)) return null;
  if (host.length > 253) return null;
  // Reject obvious localhost / IPs — not listable public projects.
  if (host === "localhost" || /^\d+\.\d+\.\d+\.\d+$/.test(host)) return null;
  return host;
}

/** Canonical https URL for a listed host. */
/**
 * The comparison key for a project name, so names that only differ in case,
 * spacing, punctuation or a trailing domain ending count as the same name:
 * "FormBee", "form-bee", "Form Bee!" and "Formbee.app" all → "formbee".
 * Mirrored in SQL by public.listing_name_key (migration 20261114) — keep the
 * two in step.
 */
export function nameKey(name: string): string {
  return name
    .normalize("NFKC")
    .toLowerCase()
    .trim()
    .replace(/\.[a-z]{2,12}$/u, "") // "formbee.app" → "formbee"
    .replace(/[^\p{L}\p{N}]+/gu, "");
}

export interface NameClash {
  /** The existing name, as it's shown on the site. */
  displayName: string;
  host: string;
}

/**
 * Is this name already used by another directory listing, or by another site on
 * the verified board? Rows for `ownHost` are ignored, so renaming your own
 * listing (or adding your own board site to the directory) never clashes with
 * itself. Inactive (removed) listings don't hold their name.
 */
async function findNameClash(
  supabase: ReturnType<typeof createServiceClient>,
  name: string,
  ownHost: string | null,
): Promise<NameClash | null> {
  const key = nameKey(name);
  if (!key) return null;
  // Only names that could match: the key's letters in order with anything
  // between ("%g%a%i%t%l%e%" for "gaitle"), case-insensitive, then the exact
  // key check below. Reading every active name (~4,400 rows) on each submission
  // was the most-called Supabase query (Dec 26). A name whose stored form only
  // matches after Unicode normalisation (e.g. a ligature) can slip past; rare.
  const pattern = `%${[...key].join("%")}%`;
  const [listed, board] = await Promise.all([
    fetchAll((from, to) =>
      supabase
        .from("listed_sites")
        .select("host, display_name")
        .eq("is_active", true)
        .ilike("display_name", pattern)
        .order("id")
        .range(from, to),
    ),
    fetchAll((from, to) =>
      supabase.from("published_sites").select("site_url, display_name").eq("is_active", true).order("id").range(from, to),
    ),
  ]);
  for (const r of listed ?? []) {
    if (r.host !== ownHost && nameKey(r.display_name) === key) return { displayName: r.display_name, host: r.host };
  }
  for (const r of board ?? []) {
    const h = hostname(r.site_url).toLowerCase();
    if (h !== ownHost && nameKey(r.display_name) === key) return { displayName: r.display_name, host: h };
  }
  return null;
}

/** The message shown when a name is taken — same wording on every path. */
export function nameTakenMessage(clash: NameClash): string {
  return `“${clash.displayName}” is already on ${siteConfig.name} (${clash.host}). Pick a different name — add what makes yours different.`;
}

/** Public check for the submit form's inline hint. */
export async function checkNameAvailable(name: string, ownHost: string | null = null): Promise<{ available: boolean; message?: string }> {
  if (!isSupabaseConfigured() || nameKey(name).length < 2) return { available: true };
  try {
    const clash = await findNameClash(createServiceClient(), name, ownHost);
    return clash ? { available: false, message: nameTakenMessage(clash) } : { available: true };
  } catch (err) {
    console.error("[listed] name check failed:", err);
    return { available: true }; // the submit-time check still applies
  }
}

/** True when a unique-violation came from the name index, not the host one. */
function isNameIndexViolation(error: unknown): boolean {
  const e = error as { code?: string; message?: string; details?: string };
  return e?.code === "23505" && /listed_sites_name_key_idx/.test(`${e.message ?? ""} ${e.details ?? ""}`);
}

export function listingUrl(host: string): string {
  return `https://${host}`;
}

export interface CreateListingInput {
  url: string;
  displayName: string;
  tagline?: string;
  description?: string;
  category?: string;
  alternativeTo?: string;
  pricing?: string;
  platforms?: string[];
  details?: string;
  email?: string;
}

export type CreateListingResult =
  | { ok: true; host: string; ownerVerified: false }
  | {
      ok: false;
      error: string;
      // badge_missing / unreachable are retained so the badge requirement can be
      // switched back on without reshaping the type; currently unused.
      code: "invalid" | "duplicate" | "ranked" | "name_taken" | "rate_limited" | "unavailable" | "server" | "badge_missing" | "unreachable";
    };

const BADGE_FETCH_TIMEOUT_MS = 10000;
const BADGE_MAX_BYTES = 512 * 1024;

/** Homepage URLs to check for the badge: bare host and www variant. */
function badgeCandidates(host: string): string[] {
  const bare = host.replace(/^www\./, "");
  return [`https://${bare}/`, `https://www.${bare}/`];
}

/**
 * Fetch a host's homepage and report whether it carries a RealRank badge/link
 * (any mention of our domain). Tries the bare host and its www variant, and
 * reports whether we reached the site at all — so callers can tell "we loaded
 * your page but the badge isn't in the HTML" apart from "we couldn't reach your
 * site" (bot-blocked / slow host). Bounded per fetch (timeout + size cap) so a
 * hostile page can't hang or balloon memory. Reads raw HTML only — a badge
 * injected by JavaScript won't be seen. Shared by createListing (the list-time
 * requirement) and verifyOwnership (re-check of an existing listing).
 */
async function siteCarriesMarker(
  host: string,
): Promise<{ ok: true; found: boolean } | { ok: false; error: string }> {
  const marker = new URL(siteConfig.url).hostname.replace(/^www\./, ""); // e.g. realrank.lol
  let reachedAny = false;

  for (const url of badgeCandidates(host)) {
    try {
      const res = await fetch(url, {
        redirect: "follow",
        signal: AbortSignal.timeout(BADGE_FETCH_TIMEOUT_MS),
        headers: { "user-agent": `${siteConfig.name}Bot/1.0 (+${siteConfig.url})` },
      });
      if (!res.ok) continue; // try the next candidate (e.g. www) before giving up
      reachedAny = true;
      const buf = await res.arrayBuffer();
      const html = new TextDecoder().decode(buf.slice(0, BADGE_MAX_BYTES)).toLowerCase();
      if (html.includes(marker)) return { ok: true, found: true };
    } catch {
      // Timeout or network error on this candidate — try the next one.
    }
  }

  // Reached at least one page but no badge in the HTML → a real "missing badge".
  if (reachedAny) return { ok: true, found: false };
  // Couldn't load any variant → bot-blocked, slow host, or DNS. Distinct case.
  return { ok: false, error: `Couldn't reach ${host} to check for the badge.` };
}

/** High-precision markers of a parked / for-sale domain (not a real project). */
const PARKED_RE =
  /domain (is )?for sale|buy this domain|this domain is parked|hugedomains|sedoparking|parkingcrew|bodis\.com|dan\.com\/|undeveloped\.com|afternic/i;

/**
 * Liveness gate: does the host actually resolve and answer? Rules out dead,
 * unregistered and typo domains — the most common junk — without false-rejecting
 * a real site that bot-blocks us (any HTTP response counts as live). If the first
 * responding page is an obvious parked/for-sale template, reject that too.
 * Content quality beyond this is left to the AI verdict. Bounded (timeout + size
 * cap); tries the bare host, then the www variant.
 */
async function checkSiteLive(
  host: string,
): Promise<{ ok: true } | { ok: false; code: "unreachable" | "invalid"; error: string }> {
  for (const url of badgeCandidates(host)) {
    try {
      const res = await fetch(url, {
        redirect: "follow",
        signal: AbortSignal.timeout(BADGE_FETCH_TIMEOUT_MS),
        headers: { "user-agent": `${siteConfig.name}Bot/1.0 (+${siteConfig.url})` },
      });
      if (res.ok) {
        const buf = await res.arrayBuffer();
        const html = new TextDecoder().decode(buf.slice(0, BADGE_MAX_BYTES)).toLowerCase();
        if (PARKED_RE.test(html)) {
          return { ok: false, code: "invalid", error: "That domain looks parked or for sale, not a live project." };
        }
      }
      // Any response — even a 403/429 from a bot-blocking host — means it's live.
      return { ok: true };
    } catch {
      // DNS / connection / timeout on this candidate — try the next.
    }
  }
  return {
    ok: false,
    code: "unreachable",
    error: `We couldn't reach ${host}. Make sure the site is live, then try again.`,
  };
}

/**
 * Create a listing. Listing is free and does NOT require the badge: the site is
 * listed immediately as unverified (nofollow link; indexed only if it clears
 * isIndexableListing) and the owner can prove
 * ownership later with the badge (verifyOwnership) to earn a dofollow verified
 * checkmark. Server-side validation + spam guards (the API route adds a honeypot
 * on top): host must be a real public domain, text within limits, a known
 * category, and not already listed or ranked. A coarse per-IP hourly cap blunts
 * floods.
 */
export async function createListing(
  input: CreateListingInput,
  ip: string | null,
): Promise<CreateListingResult> {
  const host = normalizeHost(input.url);
  if (!host) return { ok: false, error: "Enter a valid website URL.", code: "invalid" };

  const displayName = input.displayName.trim().slice(0, MAX.name);
  if (displayName.length < 2 || nameKey(displayName).length < 2) {
    return { ok: false, error: "Add a project name.", code: "invalid" };
  }

  const tagline = input.tagline?.trim().slice(0, MAX.tagline) || null;
  const description = input.description?.trim().slice(0, MAX.description) || null;
  if (!description || description.length < DESC_MIN) {
    return {
      ok: false,
      error: `Add a description of at least ${DESC_MIN} characters — what it does, who it's for, and what makes it different.`,
      code: "invalid",
    };
  }
  // Content rule: no adult or gambling sites (lib/content-policy.ts).
  if (restrictedContent({ host, displayName, tagline, description })) {
    return { ok: false, error: RESTRICTED_MESSAGE, code: "invalid" };
  }
  const category = input.category && VALID_CATEGORIES.has(input.category) ? input.category : null;
  // Required since Dec 17: 58% of a month's listings ended up with no category
  // (the automatic fill only runs with an AI key), so they never appeared on
  // category pages, filters or "More in…" rails.
  if (!category) return { ok: false, error: "Choose a category for your project.", code: "invalid" };
  const alternativeTo = input.alternativeTo?.trim().slice(0, MAX.alternativeTo) || null;
  const pricing = input.pricing && VALID_PRICING.has(input.pricing) ? input.pricing : null;
  const platforms = Array.isArray(input.platforms)
    ? input.platforms.filter((p) => VALID_PLATFORMS.has(p)).slice(0, 8)
    : [];
  const details = input.details?.trim().slice(0, MAX.details) || null;
  const email = input.email?.trim().slice(0, 200) || null;

  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Listings aren't available in this environment yet.", code: "unavailable" };
  }

  try {
    const supabase = createServiceClient();

    // Already a verified site on the ranked board? Point them there instead of
    // creating a shadow listing.
    const { data: published } = await supabase
      .from("published_sites")
      .select("site_url")
      .eq("is_active", true);
    const alreadyRanked = (published ?? []).some(
      (p) => hostname(p.site_url).toLowerCase() === host,
    );
    if (alreadyRanked) {
      return {
        ok: false,
        error:
          "That site is already verified on the leaderboard. If it's yours, add it to the directory from your dashboard — one click, already verified.",
        code: "ranked",
      };
    }

    // Already listed?
    const { data: existing } = await supabase
      .from("listed_sites")
      .select("id")
      .eq("host", host)
      .maybeSingle();
    if (existing) {
      return { ok: false, error: "That site is already listed.", code: "duplicate" };
    }

    // Names are unique across the directory and the board, so two projects
    // can never look like the same thing.
    const clash = await findNameClash(supabase, displayName, host);
    if (clash) return { ok: false, error: nameTakenMessage(clash), code: "name_taken" };

    // Coarse per-IP hourly cap (best-effort; ip may be null behind some proxies).
    if (ip) {
      const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
      const { count } = await supabase
        .from("listed_sites")
        .select("id", { count: "exact", head: true })
        .eq("submitted_ip", ip)
        .gte("created_at", hourAgo);
      if ((count ?? 0) >= 5) {
        return { ok: false, error: "You've listed a lot in a short time. Try again later.", code: "rate_limited" };
      }
    }

    // The site must actually resolve and respond — rules out dead, unregistered
    // and typo domains before we spend an AI call or create a row.
    const live = await checkSiteLive(host);
    if (!live.ok) return { ok: false, error: live.error, code: live.code };

    // AI screen + enrichment in one Claude call: always a legitimacy verdict,
    // plus category / "alternative to" when the submitter left them blank (only
    // when confident — see lib/listing-enrich.ts). A confident "not legit"
    // verdict is rejected with its reason; everything else is best-effort, so a
    // no key / error / timeout fails OPEN and never blocks a real submission.
    let category2 = category;
    let alternativeTo2 = alternativeTo;
    try {
      const enriched = await enrichListing(
        { displayName, tagline, description },
        { needCategory: !category, needAlternativeTo: !alternativeTo },
      );
      if (enriched.legit === false && (enriched.legitConfidence ?? 0) >= LEGIT_REJECT_CONFIDENCE) {
        return {
          ok: false,
          error:
            enriched.legitReason ||
            "This doesn't look like a live product we can list yet. Add more about what it does and who it's for, then resubmit.",
          code: "invalid",
        };
      }
      if (!category2 && enriched.category) category2 = enriched.category;
      if (!alternativeTo2 && enriched.alternativeTo) alternativeTo2 = enriched.alternativeTo;
    } catch {
      /* best-effort — never block a submission on an enrichment error */
    }

    // Badge requirement is OFF for now: list immediately as unverified. The
    // owner can verify later with the badge (verifyOwnership) for a checkmark.
    const { error } = await supabase.from("listed_sites").insert({
      host,
      site_url: listingUrl(host),
      display_name: displayName,
      tagline,
      description,
      category: category2,
      alternative_to: alternativeTo2,
      pricing,
      platforms,
      details,
      submitter_email: email,
      submitted_ip: ip,
      status: "listed",
    });
    if (error) {
      // Unique-violation race: the same name or the same host won by a hair.
      if (isNameIndexViolation(error)) {
        return { ok: false, error: "That name was just taken by another listing. Pick a different name.", code: "name_taken" };
      }
      if ((error as { code?: string }).code === "23505") {
        return { ok: false, error: "That site is already listed.", code: "duplicate" };
      }
      throw error;
    }

    // No revalidateTag here. With ~200 new listings a day, busting the cache
    // on each one made the next visitor re-read the whole directory from
    // Supabase every few minutes (the main source of database egress). The
    // new listing's own page reads its row directly, so it works at once; the
    // directory, homepage and roundups pick it up on their next refresh.
    return { ok: true, host, ownerVerified: false };
  } catch (err) {
    console.error("[listed] create failed:", err);
    return { ok: false, error: "Couldn't save the listing. Please try again.", code: "server" };
  }
}


/**
 * Listing columns the directory, roundups and sitemap use. The long
 * `description` and `details` texts are left out: only the listing's own page
 * (and its edit page) shows them, and those read the row directly. Cards show
 * the tagline. This keeps every full read of the directory small, which is
 * what Supabase bills as egress.
 */
const LIST_COLUMNS =
  "id, host, site_url, display_name, tagline, category, alternative_to, pricing, platforms, owner_verified, created_at, spotlight_started_at, spotlight_until";

/** Rows per cached page: well under both Supabase's row cap and Vercel's 2 MB cache limit. */
const LIST_PAGE = 500;

/**
 * The directory is read in two parts, because each refresh is Supabase egress
 * and the whole directory is thousands of rows:
 * - recent: listings from the last two to three days (a few hundred rows),
 *   refreshed every 30 minutes so new projects reach "New today" quickly;
 * - older: everything before that, read once a day (the key changes with the
 *   day boundary), and at once only for Spotlights and admin refreshes
 *   (refreshListing with { directory: true }).
 * Both are keyed by the same UTC day boundary, so no listing falls between them.
 */
function listBoundary(now = Date.now()): string {
  const d = new Date(now - 2 * 86_400_000);
  return `${d.toISOString().slice(0, 10)}T00:00:00Z`;
}

const listQuery = () =>
  createServiceClient()
    .from("listed_sites")
    .select(LIST_COLUMNS)
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .order("id", { ascending: true }); // unique tiebreaker, so pages never overlap

/** Older listings (created before `boundary`) from row `from`, one cache entry per page. */
const readOlderPage = unstable_cache(
  async (boundary: string, from: number): Promise<Listing[]> => {
    const { data, error } = await listQuery().lt("created_at", boundary).range(from, from + LIST_PAGE - 1);
    if (error) throw error;
    return (data ?? []).map((row) => toListing(row as unknown as ListedSite));
  },
  ["listed-older-page-v1"],
  { revalidate: 86_400, tags: [LISTED_TAG] },
);

/** Listings created since `boundary` (a few hundred). */
const readRecent = unstable_cache(
  async (boundary: string): Promise<Listing[]> => {
    const rows = await fetchAll((a, b) => listQuery().gte("created_at", boundary).range(a, b));
    return rows.map((row) => toListing(row as unknown as ListedSite));
  },
  ["listed-recent-v1"],
  { revalidate: 1800, tags: [LISTED_TAG] },
);

/**
 * Every active listing, verified pinned above unverified, newest first within
 * each, read in pages so the directory never silently stops at Supabase's
 * 1,000-row cap.
 */
export async function getListedSites(): Promise<Listing[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const boundary = listBoundary();
    const out: Listing[] = [];
    const seen = new Set<string>();
    for (const r of await readRecent(boundary)) if (!seen.has(r.host)) (seen.add(r.host), out.push(r));
    // Advance by the rows actually returned, and stop on an empty page, so a
    // lower server-side row cap can never cut the directory short.
    for (let from = 0; ; ) {
      const rows = await readOlderPage(boundary, from);
      if (rows.length === 0) break;
      // Pages refresh independently, so a row can briefly sit on two of them.
      for (const r of rows) if (!seen.has(r.host)) (seen.add(r.host), out.push(r));
      from += rows.length;
    }
    // Verified first, then newest (stable sort keeps the newest-first order within each).
    return out.sort((a, b) => Number(b.ownerVerified) - Number(a.ownerVerified));
  } catch (err) {
    console.error("[listed] read failed:", err);
    return [];
  }
}

/**
 * Unverified listings whose page clears the indexing bar (lib/indexing.ts), for
 * the sitemap. The bar needs the description, which the directory read leaves
 * out, so this reads it for likely candidates only and keeps the host list for
 * a day: a page that qualifies today reaches the sitemap by tomorrow, while its
 * own robots tag follows the rule at once.
 */
const readIndexableHosts = unstable_cache(
  async (step: number): Promise<string[]> => {
    if (step <= 0) return [];
    const rows = await fetchAll((from, to) => {
      let q = createServiceClient()
        .from("listed_sites")
        .select("id, host, display_name, tagline, description, category, pricing, platforms, owner_verified")
        .eq("is_active", true)
        .eq("owner_verified", false)
        .not("category", "is", null);
      if (step === 1) q = q.not("pricing", "is", null);
      return q.order("id").range(from, to);
    });
    return rows
      .filter((r) =>
        isIndexableListing(
          {
            host: r.host,
            displayName: r.display_name,
            tagline: r.tagline,
            description: r.description ?? null,
            category: r.category,
            pricing: r.pricing ?? null,
            platforms: r.platforms ?? [],
            ownerVerified: r.owner_verified,
          },
          step,
        ),
      )
      .map((r) => r.host);
  },
  ["indexable-listing-hosts-v1"],
  { revalidate: 86_400 },
);

export async function getIndexableListedHosts(): Promise<string[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    return await readIndexableHosts(LISTING_INDEX_STEP);
  } catch (err) {
    console.error("[listed] indexable hosts read failed:", err);
    return [];
  }
}

/**
 * Listings whose owner edited them in the last `days` (edited_at), newest edit
 * first, as host → ISO time. Powers the directory's "Recently updated"
 * section. Empty before migration 20261209_listing_edited_at.sql, or on error.
 */
const readRecentlyEdited = unstable_cache(
  async (days: number): Promise<[string, string][]> => {
    const since = new Date(Date.now() - days * 86_400_000).toISOString();
    const { data, error } = await createServiceClient()
      .from("listed_sites")
      .select("host, edited_at")
      .eq("is_active", true)
      .gt("edited_at", since)
      .order("edited_at", { ascending: false })
      .limit(50);
    if (error) throw error;
    return (data ?? []).filter((r) => r.edited_at).map((r) => [r.host, r.edited_at!]);
  },
  ["recently-edited-v1"],
  { revalidate: 1800, tags: [LISTED_TAG] },
);

export async function getRecentlyEdited(days = 7): Promise<Map<string, string>> {
  if (!isSupabaseConfigured()) return new Map();
  try {
    return new Map(await readRecentlyEdited(days));
  } catch (err) {
    if (!isMissingColumn(err as { code?: string; message?: string })) console.error("[listed] recently edited read failed:", err);
    return new Map();
  }
}

/** One active listing by host, or null. */
/** Every column toListing() reads, and nothing else (emails, claim codes and notes stay in the database). */
const LISTING_COLUMNS =
  "host, site_url, display_name, tagline, description, category, alternative_to, pricing, platforms, details, owner_verified, created_at, spotlight_started_at, spotlight_until";

export async function getListingByHost(host: string): Promise<Listing | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const supabase = createServiceClient();
    const { data, error } = await supabase
      .from("listed_sites")
      .select(LISTING_COLUMNS)
      .eq("host", host)
      .eq("is_active", true)
      .maybeSingle();
    if (error) throw error;
    return data ? toListing(data as ListedSite) : null;
  } catch (err) {
    console.error("[listed] read one failed:", err);
    return null;
  }
}

/** Cache tag for one listing's public page; cleared whenever that listing changes. */
export function listingTag(host: string): string {
  return `listing:${host}`;
}

/**
 * Show a listing's change on its own page (and share images) at once. The rest
 * of the directory picks it up on its own schedule: within 30 minutes for
 * listings from the last two days, otherwise at the next daily read.
 *
 * `{ directory: true }` also clears the whole directory, for changes that must
 * show everywhere at once: Spotlights starting, ending or refunded (paid) and the
 * admin "Refresh a project page" button (removals). It's kept to those because
 * each clear re-reads every listing from Supabase, often several times at once
 * as pages re-render, and that was most of the egress (Dec 26: ~600-800 MB a
 * day while edits and claims each cleared it).
 */
export function refreshListing(host: string, opts: { directory?: boolean } = {}): void {
  revalidateTag(listingTag(host));
  if (opts.directory) revalidateTag(LISTED_TAG);
}

/**
 * One listing for its public page and share image, cached per host for a day
 * and cleared at once when that listing changes (listingTag, via
 * refreshListing). Its own tag, not LISTED_TAG: otherwise every verification
 * or edit of any project emptied the cache of all ~3,700 project pages, and
 * crawlers then re-read each full row from Supabase (egress).
 */
export const getPublicListing = cache(async (host: string): Promise<Listing | null> => {
  if (!isSupabaseConfigured()) return null;
  try {
    return await unstable_cache(
      async (): Promise<Listing> => {
        const listing = await getListingByHost(host);
        // Never cache "not found": a project listed a minute later must show at once.
        if (!listing) throw new Error("listing-not-found");
        return listing;
      },
      ["public-listing-v2", host],
      { revalidate: 86_400, tags: [listingTag(host)] },
    )();
  } catch {
    return getListingByHost(host);
  }
});

/** Host slugs for static params / sitemap. */
export async function getListedHosts(): Promise<string[]> {
  const sites = await getListedSites();
  return sites.map((s) => s.host);
}

/** Slugify a tool name for /alternatives-to/<slug> grouping. */
export function altToSlug(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** A tool that one or more listed projects declare themselves an alternative to. */
export interface AlternativeTarget {
  slug: string;
  name: string;
  count: number;
}

/**
 * Distinct "alternative to" targets across active listings, most-listed first.
 * Derived from the cached getListedSites() read (the directory is small), so no
 * extra query. Powers the /alternatives-to index + static params.
 */
export async function getAlternativeTargets(): Promise<AlternativeTarget[]> {
  const sites = await getListedSites();
  const map = new Map<string, { name: string; count: number }>();
  for (const s of sites) {
    if (!s.alternativeTo) continue;
    const slug = altToSlug(s.alternativeTo);
    if (!slug) continue;
    const cur = map.get(slug);
    if (cur) cur.count += 1;
    else map.set(slug, { name: s.alternativeTo.trim(), count: 1 });
  }
  return Array.from(map.entries())
    .map(([slug, v]) => ({ slug, name: v.name, count: v.count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export interface AlternativeGroup {
  slug: string;
  name: string;
  listings: Listing[];
}

/**
 * Every "alternative to" target with its listings, most-listed first. Powers the
 * /alternatives-to index, which shows the alternatives inline (not just a link
 * per target). Derived from the cached getListedSites() read — no extra query.
 */
export async function getAlternativeGroups(): Promise<AlternativeGroup[]> {
  const sites = await getListedSites();
  const map = new Map<string, AlternativeGroup>();
  for (const s of sites) {
    if (!s.alternativeTo) continue;
    const slug = altToSlug(s.alternativeTo);
    if (!slug) continue;
    const cur = map.get(slug);
    if (cur) cur.listings.push(s);
    else map.set(slug, { slug, name: s.alternativeTo.trim(), listings: [s] });
  }
  return Array.from(map.values()).sort(
    (a, b) => b.listings.length - a.listings.length || a.name.localeCompare(b.name),
  );
}

/** Listings that declare themselves an alternative to the given target slug. */
export async function getListingsForAlternative(
  slug: string,
): Promise<{ name: string; listings: Listing[] } | null> {
  const sites = await getListedSites();
  const matches = sites.filter((s) => s.alternativeTo && altToSlug(s.alternativeTo) === slug);
  if (matches.length === 0) return null;
  return { name: matches[0].alternativeTo!.trim(), listings: matches };
}

export type VerifyResult =
  | { ok: true; verified: true }
  | { ok: false; verified: false; error: string };

/**
 * Prove ownership by fetching the listed site and checking for a RealRank
 * badge/link (a link back to realrank.lol). This is the reciprocal-badge
 * verification directories use: only someone who controls the site can add the
 * embed, so finding it lets us flip the listing to owner_verified (dofollow).
 * Fetch is bounded (timeout, redirect + size caps) so a hostile page can't hang
 * or balloon the request.
 */
export async function verifyOwnership(host: string): Promise<VerifyResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, verified: false, error: "Verification isn't available in this environment yet." };
  }

  const listing = await getListingByHost(host);
  if (!listing) return { ok: false, verified: false, error: "That listing doesn't exist." };
  if (listing.ownerVerified) return { ok: true, verified: true };

  const check = await siteCarriesMarker(host);
  if (!check.ok) return { ok: false, verified: false, error: check.error };
  if (!check.found) {
    return {
      ok: false,
      verified: false,
      error: `We couldn't find a ${siteConfig.name} badge or link on ${host}. Add the embed, then try again.`,
    };
  }

  try {
    const supabase = createServiceClient();
    const { error } = await supabase
      .from("listed_sites")
      .update({ owner_verified: true, status: "owner_verified", verified_at: new Date().toISOString(), updated_at: new Date().toISOString() })
      .eq("host", host);
    if (error) throw error;
    refreshListing(host);
    return { ok: true, verified: true };
  } catch (err) {
    console.error("[listed] verify update failed:", err);
    return { ok: false, verified: false, error: "Found the badge, but couldn't save it. Please try again." };
  }
}

// ---------------------------------------------------------------------------
// Board → directory: a site already verified through Search Console
// ---------------------------------------------------------------------------

/** Status for listings whose ownership was proven by a Search Console connection. */
export const GSC_VERIFIED = "gsc_verified";

/** Is `host` an active site on the verified (Search Console) board? */
async function onVerifiedBoard(supabase: ReturnType<typeof createServiceClient>, host: string): Promise<boolean> {
  const { data, error } = await supabase.from("published_sites").select("site_url").eq("is_active", true);
  if (error) throw error;
  return (data ?? []).some((p) => hostname(p.site_url).toLowerCase() === host);
}

export type BoardListingResult = { ok: true; host: string } | { ok: false; error: string; code?: "name_taken" };

/**
 * Put a site the owner has already verified with Search Console into the open
 * directory — owner-verified from the start, so it can book a Spotlight. The
 * CALLER must have confirmed `userId` owns this published site (the dashboard
 * action checks published_sites.user_id); this function trusts that. An
 * existing listing for the host is upgraded rather than duplicated, and the
 * owner's board details only fill fields the listing doesn't have yet.
 */
export async function addBoardSiteToDirectory(input: {
  userId: string;
  siteUrl: string;
  displayName: string;
  description: string | null;
  category: string | null;
}): Promise<BoardListingResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: "The directory isn't available in this environment yet." };
  const host = normalizeHost(hostname(input.siteUrl));
  if (!host) return { ok: false, error: "That site's address couldn't be read." };
  const nowIso = new Date().toISOString();
  try {
    const supabase = createServiceClient();
    const { data: existing, error: readErr } = await supabase
      .from("listed_sites")
      .select("id, is_active, owner_verified, claimed_by, description, category, verified_at")
      .eq("host", host)
      .maybeSingle();
    if (readErr) throw readErr;

    if (existing) {
      // A listing removed by moderation stays removed — re-adding goes through support.
      if (!existing.is_active) {
        return { ok: false, error: "This site's listing was removed. Contact support if you think that's a mistake." };
      }
      const { error } = await supabase
        .from("listed_sites")
        .update({
          owner_verified: true,
          status: GSC_VERIFIED,
          verified_at: existing.verified_at ?? nowIso,
          claimed_by: existing.claimed_by ?? input.userId,
          description: existing.description ?? input.description,
          category: existing.category ?? (input.category && VALID_CATEGORIES.has(input.category) ? input.category : null),
          updated_at: nowIso,
        })
        .eq("id", existing.id);
      if (error) throw error;
    } else {
      const displayName = input.displayName.trim().slice(0, MAX.name) || host;
      const clash = await findNameClash(supabase, displayName, host);
      if (clash) {
        return {
          ok: false,
          error: `${nameTakenMessage(clash)} Rename your site under “Edit details”, then add it again.`,
          code: "name_taken",
        };
      }
      const { error } = await supabase.from("listed_sites").insert({
        host,
        site_url: listingUrl(host),
        display_name: displayName,
        description: input.description?.trim().slice(0, MAX.description) || null,
        category: input.category && VALID_CATEGORIES.has(input.category) ? input.category : null,
        platforms: [],
        owner_verified: true,
        status: GSC_VERIFIED,
        verified_at: nowIso,
        claimed_by: input.userId,
      });
      if (error) {
        if (isNameIndexViolation(error)) {
          return {
            ok: false,
            error: "That name was just taken by another listing. Rename your site under “Edit details”, then add it again.",
            code: "name_taken",
          };
        }
        if ((error as { code?: string }).code !== "23505") throw error; // lost a race → fine, row exists
      }
    }
    refreshListing(host);
    return { ok: true, host };
  } catch (err) {
    console.error("[listed] board → directory failed:", err);
    return { ok: false, error: "Couldn't add it to the directory. Please try again." };
  }
}

// ---------------------------------------------------------------------------
// Spotlight (paid, labelled directory placement) + periodic badge re-check
// ---------------------------------------------------------------------------

/** PostgREST / Postgres error for a column the database doesn't have yet. */
function isMissingColumn(err: { code?: string; message?: string }): boolean {
  return err.code === "PGRST204" || err.code === "42703" || /column .* does not exist|Could not find the .* column/i.test(err.message ?? "");
}

/**
 * Launch boosts running now (the ones the Monday emails feature), newest
 * first. Empty before the launch-boost migration or on any error.
 */
export async function getLiveBoosts(now = new Date()): Promise<{ host: string; name: string; tagline: string | null }[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const supabase = createServiceClient();
    const iso = now.toISOString();
    const { data, error } = await supabase
      .from("spotlight_payments")
      .select("host, starts_at")
      .eq("plan", "boost")
      .is("refunded_at", null)
      .lte("starts_at", iso)
      .gt("ends_at", iso)
      .order("starts_at", { ascending: false });
    if (error) throw error;
    const hosts = [...new Set((data ?? []).map((r) => r.host))];
    if (hosts.length === 0) return [];
    const { data: rows, error: lErr } = await supabase
      .from("listed_sites")
      .select("host, display_name, tagline")
      .in("host", hosts)
      .eq("is_active", true);
    if (lErr) throw lErr;
    const byHost = new Map((rows ?? []).map((r) => [r.host, r]));
    return hosts
      .map((h) => byHost.get(h))
      .filter((r): r is NonNullable<typeof r> => Boolean(r))
      .map((r) => ({ host: r.host, name: r.display_name, tagline: r.tagline }));
  } catch (err) {
    console.error("[listed] live boosts read failed:", err);
    return [];
  }
}

export type SpotlightActivation =
  | { ok: true; start: string; until: string; queued: boolean; alreadyApplied: boolean }
  /** permanent: retrying can never succeed (e.g. not owner-verified); otherwise transient. */
  | { ok: false; error: string; permanent: boolean };

const SPOT_DAY_MS = 86_400_000;

/**
 * Start (or extend) a listing's Spotlight after a payment.
 *
 *  - Idempotent per payment: the payment is recorded in spotlight_payments
 *    first (its id is the primary key), so a retried webhook changes nothing.
 *  - Any active listing (verification is earned separately; money never buys it).
 *  - The plan ("spotlight" or "boost") is recorded with the payment; the boost's
 *    extras (Monday email feature, X post) read it from there.
 *  - Never more than SPOTLIGHT.slots live at once: when every slot is taken the
 *    run is queued to start at the first free slot (earliestSpotlightStart), so
 *    the buyer still gets their full run. Buying again while a run is live or
 *    queued extends it from its end date.
 */
export async function activateSpotlight(
  host: string,
  paymentId: string | null,
  days: number,
  opts: { customerEmail?: string | null; plan?: SpotlightPlan; source?: string | null } = {},
): Promise<SpotlightActivation> {
  if (!isSupabaseConfigured()) return { ok: false, error: "Database not configured.", permanent: false };
  const payId = paymentId || `manual-${Date.now()}`;
  try {
    const supabase = createServiceClient();

    const { data: seen } = await supabase.from("spotlight_payments").select("*").eq("payment_id", payId).maybeSingle();
    if (seen) {
      return { ok: true, start: seen.starts_at, until: seen.ends_at, queued: Date.parse(seen.starts_at) > Date.now(), alreadyApplied: true };
    }

    const { data: row, error } = await supabase
      .from("listed_sites")
      .select("*")
      .eq("host", host)
      .eq("is_active", true)
      .maybeSingle();
    if (error) throw error;
    if (!row) return { ok: false, error: `No active listing for ${host}.`, permanent: true };

    const now = Date.now();
    const currentEnd = row.spotlight_until ? Date.parse(row.spotlight_until) : 0;
    let runStart: number; // when this payment's days begin
    let listingStart: string; // the listing's (possibly earlier) run start
    if (currentEnd > now) {
      // Live or queued already → extend contiguously from its end.
      runStart = currentEnd;
      listingStart = row.spotlight_started_at ?? new Date(currentEnd - SPOTLIGHT.days * SPOT_DAY_MS).toISOString();
    } else {
      const { data: others, error: oErr } = await supabase
        .from("listed_sites")
        .select("host, spotlight_started_at, spotlight_until")
        .eq("is_active", true)
        .gt("spotlight_until", new Date(now).toISOString())
        .neq("host", host);
      if (oErr) throw oErr;
      const runs = (others ?? []).map((o) => {
        const end = Date.parse(o.spotlight_until!);
        return { start: o.spotlight_started_at ? Date.parse(o.spotlight_started_at) : end - SPOTLIGHT.days * SPOT_DAY_MS, end };
      });
      runStart = earliestSpotlightStart(runs, now, days);
      listingStart = new Date(runStart).toISOString();
    }
    const until = new Date(runStart + days * SPOT_DAY_MS).toISOString();

    // Record the payment first: the primary key makes a concurrent retry lose here.
    const payment = {
      payment_id: payId,
      host,
      days,
      customer_email: opts.customerEmail ?? null,
      starts_at: new Date(runStart).toISOString(),
      ends_at: until,
    };
    let { error: insErr } = await supabase
      .from("spotlight_payments")
      .insert({ ...payment, plan: opts.plan ?? "spotlight", source: opts.source ?? null });
    if (insErr && isMissingColumn(insErr)) {
      // Before the attribution migration: record it with the plan, without the source.
      console.error("[listed] spotlight_payments.source missing — run supabase/migrations/20261207_revenue_attribution.sql");
      ({ error: insErr } = await supabase.from("spotlight_payments").insert({ ...payment, plan: opts.plan ?? "spotlight" }));
      if (insErr && isMissingColumn(insErr)) ({ error: insErr } = await supabase.from("spotlight_payments").insert(payment));
    }
    if (insErr) {
      if ((insErr as { code?: string }).code === "23505") {
        return { ok: true, start: listingStart, until, queued: runStart > now, alreadyApplied: true };
      }
      throw insErr;
    }

    const { error: updErr } = await supabase
      .from("listed_sites")
      .update({
        spotlight_started_at: listingStart,
        spotlight_until: until,
        spotlight_payment_id: payId,
        updated_at: new Date().toISOString(),
      })
      .eq("host", host);
    if (updErr) throw updErr;
    refreshListing(host, { directory: true });
    return { ok: true, start: listingStart, until, queued: Date.parse(listingStart) > now, alreadyApplied: false };
  } catch (err) {
    console.error("[listed] spotlight activation failed:", err);
    return { ok: false, error: "Couldn't activate the spotlight.", permanent: false };
  }
}

export type SpotlightRefund =
  | { matched: false }
  | { matched: true; host: string; alreadyRefunded: boolean; ended: boolean; until: string | null };

/**
 * A Spotlight payment was refunded: take back exactly the days it paid for.
 * If that leaves nothing (or only time already in the past), the run ends now —
 * or, if it hadn't started yet, the booking is cancelled outright.
 */
export async function refundSpotlightPayment(paymentId: string): Promise<SpotlightRefund> {
  if (!isSupabaseConfigured()) return { matched: false };
  const supabase = createServiceClient();
  const { data: pay, error } = await supabase.from("spotlight_payments").select("*").eq("payment_id", paymentId).maybeSingle();
  if (error) throw error;
  if (!pay) return { matched: false };
  if (pay.refunded_at) return { matched: true, host: pay.host, alreadyRefunded: true, ended: false, until: null };

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  await supabase.from("spotlight_payments").update({ refunded_at: nowIso }).eq("payment_id", paymentId);

  const { data: row } = await supabase
    .from("listed_sites")
    .select("spotlight_started_at, spotlight_until")
    .eq("host", pay.host)
    .maybeSingle();
  if (!row?.spotlight_until) return { matched: true, host: pay.host, alreadyRefunded: false, ended: true, until: null };

  const start = row.spotlight_started_at ? Date.parse(row.spotlight_started_at) : nowMs;
  const shortened = Date.parse(row.spotlight_until) - pay.days * SPOT_DAY_MS;
  let patch: { spotlight_started_at?: string | null; spotlight_until: string | null };
  let ended = false;
  if (shortened > Math.max(nowMs, start)) {
    patch = { spotlight_until: new Date(shortened).toISOString() };
  } else if (start > nowMs) {
    patch = { spotlight_started_at: null, spotlight_until: null }; // never started: cancel the booking
    ended = true;
  } else {
    patch = { spotlight_until: nowIso }; // ends now
    ended = true;
  }
  await supabase.from("listed_sites").update({ ...patch, updated_at: nowIso }).eq("host", pay.host);
  refreshListing(pay.host, { directory: true });
  return { matched: true, host: pay.host, alreadyRefunded: false, ended, until: patch.spotlight_until };
}

/** Owner-verified listings whose badge was checked longest ago (never-checked first). */
export async function getStaleVerifiedHosts(limit: number): Promise<string[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const supabase = createServiceClient();
    const { data, error } = await supabase
      .from("listed_sites")
      .select("host")
      .eq("is_active", true)
      .eq("owner_verified", true)
      .order("badge_checked_at", { ascending: true, nullsFirst: true })
      .limit(limit);
    if (error) throw error;
    return (data ?? []).map((r) => r.host);
  } catch (err) {
    console.error("[listed] stale verified read failed:", err);
    return [];
  }
}

export type BadgeRecheck = "kept" | "removed" | "unreachable" | "error";

/**
 * Re-check that an owner-verified listing still carries the RealRank badge, so
 * "verified" means verified now, not once. Fail-safe: only a page we actually
 * reached that no longer has the badge loses verification (and the followed
 * link that comes with it). An unreachable site keeps its status and is simply
 * retried on a later run.
 */
export async function recheckBadge(host: string): Promise<BadgeRecheck> {
  if (!isSupabaseConfigured()) return "error";
  const nowIso = new Date().toISOString();
  try {
    const supabase = createServiceClient();
    // Verified through Search Console: proof holds while the site is still
    // connected on the board. If it disconnects, fall back to the badge.
    const { data: row } = await supabase
      .from("listed_sites")
      .select("status")
      .eq("host", host)
      .maybeSingle();
    if (row?.status === GSC_VERIFIED) {
      if (await onVerifiedBoard(supabase, host)) {
        await supabase.from("listed_sites").update({ badge_checked_at: nowIso }).eq("host", host);
        return "kept";
      }
    }
    const check = await siteCarriesMarker(host);
    if (!check.ok) {
      await supabase.from("listed_sites").update({ badge_checked_at: nowIso }).eq("host", host);
      return "unreachable";
    }
    if (check.found) {
      // A badge also proves it — record that as the reason it's verified now.
      await supabase
        .from("listed_sites")
        .update({ badge_checked_at: nowIso, ...(row?.status === GSC_VERIFIED ? { status: "owner_verified" } : {}) })
        .eq("host", host);
      return "kept";
    }
    // Badge gone: the verified mark and followed link go with it. A paid
    // Spotlight doesn't depend on verification, so it keeps running.
    const { error } = await supabase
      .from("listed_sites")
      .update({
        owner_verified: false,
        status: "listed",
        verified_at: null,
        badge_checked_at: nowIso,
        updated_at: nowIso,
      })
      .eq("host", host);
    if (error) throw error;
    refreshListing(host);
    return "removed";
  } catch (err) {
    console.error("[listed] badge recheck failed:", err);
    return "error";
  }
}

// ---------------------------------------------------------------------------
// Owner claim + edit
//
// A logged-in user proves they control the domain by placing a one-time secret
// code (from requestListingClaim) on the site, then verifyListingClaim fetches
// the site and confirms it. On success the listing's claimed_by is set and that
// user — and only that user — can updateListing(). The public badge is NOT used
// here: it proves the site links to us, not that *this* user controls the site.
// ---------------------------------------------------------------------------

/** Bounded fetch of a host's homepage; true if the raw HTML contains `token`. */
async function siteContainsToken(
  host: string,
  token: string,
): Promise<{ ok: true; found: boolean } | { ok: false }> {
  const needle = token.toLowerCase();
  let reached = false;
  for (const url of badgeCandidates(host)) {
    try {
      const res = await fetch(url, {
        redirect: "follow",
        signal: AbortSignal.timeout(BADGE_FETCH_TIMEOUT_MS),
        headers: { "user-agent": `${siteConfig.name}Bot/1.0 (+${siteConfig.url})` },
      });
      if (!res.ok) continue;
      reached = true;
      const buf = await res.arrayBuffer();
      const html = new TextDecoder().decode(buf.slice(0, BADGE_MAX_BYTES)).toLowerCase();
      if (html.includes(needle)) return { ok: true, found: true };
    } catch {
      /* timeout / network — try the next candidate */
    }
  }
  return reached ? { ok: true, found: false } : { ok: false };
}

export interface ListingClaimInfo {
  /** The user who owns this listing, or null if unclaimed. */
  claimedBy: string | null;
  /** The user with a pending claim code out, if any. */
  pendingBy: string | null;
  /** The pending secret code (only meaningful alongside pendingBy). */
  code: string | null;
}

/** Ownership + pending-claim state for a host, for gating the edit page. */
export async function getListingClaimInfo(host: string): Promise<ListingClaimInfo | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const supabase = createServiceClient();
    const { data, error } = await supabase
      .from("listed_sites")
      .select("claimed_by, claim_requested_by, claim_code")
      .eq("host", host)
      .eq("is_active", true)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return {
      claimedBy: data.claimed_by ?? null,
      pendingBy: data.claim_requested_by ?? null,
      code: data.claim_code ?? null,
    };
  } catch (err) {
    console.error("[listed] claim info failed:", err);
    return null;
  }
}

export type ClaimRequestResult =
  | { ok: true; code: string; alreadyOwner?: boolean }
  | { ok: false; error: string };

/** Mint (or re-return) a one-time claim code for `userId` to place on the site. */
export async function requestListingClaim(host: string, userId: string): Promise<ClaimRequestResult> {
  if (!isSupabaseConfigured()) return { ok: false, error: "Claiming isn't available in this environment yet." };
  try {
    const supabase = createServiceClient();
    const { data: row, error } = await supabase
      .from("listed_sites")
      .select("claimed_by, claim_code, claim_requested_by")
      .eq("host", host)
      .eq("is_active", true)
      .maybeSingle();
    if (error) throw error;
    if (!row) return { ok: false, error: "That listing doesn't exist." };
    if (row.claimed_by === userId) return { ok: true, code: "", alreadyOwner: true };
    if (row.claimed_by) return { ok: false, error: "This listing has already been claimed by its owner." };

    // Reuse a code already issued to this same user; otherwise mint a new one.
    const code =
      row.claim_requested_by === userId && row.claim_code
        ? row.claim_code
        : `realrank-verify-${randomUUID().replace(/-/g, "").slice(0, 20)}`;

    const { error: upErr } = await supabase
      .from("listed_sites")
      .update({ claim_code: code, claim_requested_by: userId, claim_requested_at: new Date().toISOString() })
      .eq("host", host);
    if (upErr) throw upErr;
    return { ok: true, code };
  } catch (err) {
    console.error("[listed] claim request failed:", err);
    return { ok: false, error: "Couldn't start the claim. Please try again." };
  }
}

/** Confirm the user placed their claim code on the site, then set claimed_by. */
export async function verifyListingClaim(
  host: string,
  userId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isSupabaseConfigured()) return { ok: false, error: "Claiming isn't available in this environment yet." };
  try {
    const supabase = createServiceClient();
    const { data: row, error } = await supabase
      .from("listed_sites")
      .select("claimed_by, claim_code, claim_requested_by")
      .eq("host", host)
      .eq("is_active", true)
      .maybeSingle();
    if (error) throw error;
    if (!row) return { ok: false, error: "That listing doesn't exist." };
    if (row.claimed_by === userId) return { ok: true };
    if (row.claimed_by) return { ok: false, error: "This listing has already been claimed." };
    if (!row.claim_code || row.claim_requested_by !== userId) {
      return { ok: false, error: "Start the claim first to get your verification code." };
    }

    const check = await siteContainsToken(host, row.claim_code);
    if (!check.ok) return { ok: false, error: `We couldn't reach ${host} to check. Try again in a moment.` };
    if (!check.found) {
      return { ok: false, error: `We couldn't find your verification code on ${host}. Add it to your homepage, then try again.` };
    }

    const { error: upErr } = await supabase
      .from("listed_sites")
      .update({ claimed_by: userId, claim_code: null, claim_requested_by: null, claim_requested_at: null, updated_at: new Date().toISOString() })
      .eq("host", host);
    if (upErr) throw upErr;
    refreshListing(host);
    return { ok: true };
  } catch (err) {
    console.error("[listed] claim verify failed:", err);
    return { ok: false, error: "Couldn't verify the claim. Please try again." };
  }
}

export interface UpdateListingInput {
  displayName?: string;
  tagline?: string;
  description?: string;
  category?: string;
  alternativeTo?: string;
  pricing?: string;
  platforms?: string[];
  details?: string;
}

/** Edit a listing — only the user who has claimed it may. Validates every field. */
export async function updateListing(
  host: string,
  userId: string,
  input: UpdateListingInput,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isSupabaseConfigured()) return { ok: false, error: "Editing isn't available in this environment yet." };
  try {
    const supabase = createServiceClient();
    const { data: row, error } = await supabase
      .from("listed_sites")
      .select("claimed_by")
      .eq("host", host)
      .eq("is_active", true)
      .maybeSingle();
    if (error) throw error;
    if (!row) return { ok: false, error: "That listing doesn't exist." };
    if (!row.claimed_by || row.claimed_by !== userId) {
      return { ok: false, error: "You can only edit a listing you've claimed." };
    }

    const patch: Partial<ListedSite> = { updated_at: new Date().toISOString() };

    if (input.displayName !== undefined) {
      const name = input.displayName.trim().slice(0, MAX.name);
      if (name.length < 2 || nameKey(name).length < 2) return { ok: false, error: "Add a project name." };
      const clash = await findNameClash(supabase, name, host);
      if (clash) return { ok: false, error: nameTakenMessage(clash) };
      patch.display_name = name;
    }
    if (input.description !== undefined) {
      const desc = input.description.trim().slice(0, MAX.description);
      if (desc.length < DESC_MIN) {
        return { ok: false, error: `Description must be at least ${DESC_MIN} characters.` };
      }
      patch.description = desc;
    }
    if (input.tagline !== undefined) patch.tagline = input.tagline.trim().slice(0, MAX.tagline) || null;
    if (input.category !== undefined) {
      patch.category = input.category && VALID_CATEGORIES.has(input.category) ? input.category : null;
    }
    if (input.alternativeTo !== undefined) {
      patch.alternative_to = input.alternativeTo.trim().slice(0, MAX.alternativeTo) || null;
    }
    if (input.pricing !== undefined) {
      patch.pricing = input.pricing && VALID_PRICING.has(input.pricing) ? input.pricing : null;
    }
    if (input.platforms !== undefined) {
      patch.platforms = (Array.isArray(input.platforms) ? input.platforms : []).filter((p) => VALID_PLATFORMS.has(p)).slice(0, 8);
    }
    if (input.details !== undefined) patch.details = input.details.trim().slice(0, MAX.details) || null;

    // The content rule applies to edits too, so a listing can't turn into one later.
    if (restrictedContent({ host, displayName: patch.display_name, tagline: patch.tagline, description: patch.description })) {
      return { ok: false, error: RESTRICTED_MESSAGE };
    }

    const { error: upErr } = await supabase.from("listed_sites").update(patch).eq("host", host);
    if (upErr) {
      if (isNameIndexViolation(upErr)) return { ok: false, error: "That name was just taken by another listing. Pick a different name." };
      throw upErr;
    }
    // An owner edit resurfaces the listing in the directory's "Recently updated"
    // section. Written separately, so a database without the column (before
    // migration 20261209_listing_edited_at.sql) still saves the edit itself.
    const { error: editedErr } = await supabase.from("listed_sites").update({ edited_at: patch.updated_at }).eq("host", host);
    if (editedErr && !isMissingColumn(editedErr)) console.error("[listed] edited_at write failed:", editedErr);
    refreshListing(host);
    return { ok: true };
  } catch (err) {
    console.error("[listed] update failed:", err);
    return { ok: false, error: "Couldn't save your changes. Please try again." };
  }
}
