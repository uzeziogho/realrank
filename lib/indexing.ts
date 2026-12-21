import type { RankedSite } from "@/lib/types";
import { hostname } from "@/lib/utils";
import { showcaseOnly, showcaseReady, type ShowcaseFields } from "@/lib/showcase";

/**
 * Indexability rules for templated pages, shared by each page's metadata and by
 * the sitemap so the two can never disagree: a page that noindexes itself must
 * never be submitted, and a submitted page must never noindex itself.
 *
 * Only sites with real data count — "pending" rows (no clicks in the window)
 * render on boards but add nothing a searcher would want.
 */

/** A category board (/category/<slug>) needs this many ranked sites to be indexable. */
export const MIN_RANKED_FOR_CATEGORY = 3;

/** A "<site> alternatives" comparison page needs this many ranked same-category peers to be indexable. */
export const MIN_ALTERNATIVES = 3;

/**
 * A directory "<tool> alternatives" page (/alternatives-to/<tool>) needs this
 * many filled-in listings (lib/showcase.ts) to be indexable: fewer isn't a
 * comparison, and empty listings don't help anyone choosing.
 */
export const MIN_DIRECTORY_ALTERNATIVES = 3;

/** Whether a directory alternatives page clears the bar (page metadata and sitemap). */
export function isIndexableDirectoryAlternative(listings: ShowcaseFields[]): boolean {
  return showcaseOnly(listings).length >= MIN_DIRECTORY_ALTERNATIVES;
}

/**
 * A directory category page (/best/<category>) needs this many filled-in
 * listings to be indexable: a handful of names isn't a page worth ranking.
 */
export const MIN_ROUNDUP_READY = 6;

/** Whether a directory category page clears the bar (page metadata and sitemap). */
export function isIndexableRoundup(listings: ShowcaseFields[]): boolean {
  return showcaseOnly(listings).length >= MIN_ROUNDUP_READY;
}

/**
 * Which project pages (/listed/<host>) Google may index. Owner-verified pages
 * always may. Other pages open up in steps, so Google never meets thousands of
 * thin pages at once. Move to the next step only after "Crawled – currently not
 * indexed" in Search Console stays flat for 2–4 weeks; go back a step (or to 0)
 * if it climbs. Counts from Dec 21, 2026 (4,367 listings, 255 verified):
 *   0 — verified only (the rule until Dec 21, 2026)
 *   1 — plus pricing AND platforms filled in (~500 pages)
 *   2 — plus pricing OR platforms filled in (~1,050)
 *   3 — any listing that clears the description bar (~1,550)
 * Every step also needs the homepage bar (real name, a pitch), a category and a
 * description of MIN_INDEX_DESCRIPTION+ characters that isn't cut off.
 */
export const LISTING_INDEX_STEP: 0 | 1 | 2 | 3 = 1;

/** About two full sentences; the form's own minimum is 100. */
export const MIN_INDEX_DESCRIPTION = 200;

export interface IndexableListingFields extends ShowcaseFields {
  description: string | null;
  category: string | null;
  pricing: string | null;
  platforms: string[];
  ownerVerified: boolean;
}

/**
 * A description that fills the 400-character box and stops mid-sentence was
 * pasted and cut by the form. Ends in . ! ? ) or a closing quote otherwise.
 */
export function descriptionCutOff(description: string | null): boolean {
  const d = description?.trim() ?? "";
  return d.length >= 395 && !/[.!?)"'”’]$/.test(d);
}

/** Whether a project page clears the bar (page metadata and sitemap). */
export function isIndexableListing(l: IndexableListingFields, step: number = LISTING_INDEX_STEP): boolean {
  if (l.ownerVerified) return true;
  if (step <= 0) return false;
  if (!showcaseReady(l)) return false;
  if (!l.category?.trim()) return false;
  const desc = l.description?.trim() ?? "";
  if (desc.length < MIN_INDEX_DESCRIPTION || descriptionCutOff(desc)) return false;
  const hasPricing = !!l.pricing?.trim();
  const hasPlatforms = (l.platforms ?? []).length > 0;
  if (step === 1) return hasPricing && hasPlatforms;
  if (step === 2) return hasPricing || hasPlatforms;
  return true;
}

/** How many same-category compare pairs the sitemap seeds. */
export const MAX_COMPARE_PAIRS = 40;

const slugOf = (s: RankedSite) => hostname(s.siteUrl).toLowerCase();

/** Sites with real data (not pending). */
export function rankedOnly(sites: RankedSite[]): RankedSite[] {
  return sites.filter((s) => !s.pending);
}

/** Ranked-site count per category. */
export function rankedCountsByCategory(sites: RankedSite[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const s of rankedOnly(sites)) if (s.category) counts.set(s.category, (counts.get(s.category) ?? 0) + 1);
  return counts;
}

/**
 * How many alternatives the /alternatives/<slug> page would list for each site:
 * ranked same-category peers, excluding the site itself. Mirrors the page's own
 * peer query. An uncategorised site has none: "every other site on the board"
 * isn't a comparison anyone searched for.
 */
export function alternativeCounts(board: RankedSite[]): Map<string, number> {
  const byCategory = rankedCountsByCategory(board);
  const out = new Map<string, number>();
  for (const s of board) {
    const pool = s.category ? (byCategory.get(s.category) ?? 0) : 0;
    out.set(slugOf(s), Math.max(0, pool - (s.pending || !s.category ? 0 : 1)));
  }
  return out;
}

/** One canonical slug per pair, whichever order it was requested in. */
export function canonicalPair(a: string, b: string): string {
  const [x, y] = [a.toLowerCase(), b.toLowerCase()].sort();
  return `${x}-vs-${y}`;
}

/**
 * A head-to-head page is worth indexing only when it's a real comparison: both
 * sites have data and compete in the same category. Anything else (an arbitrary
 * pair, or a site with no clicks) renders for visitors but stays out of the index.
 */
export function isIndexablePair(
  a: { category: string | null; pending: boolean },
  b: { category: string | null; pending: boolean },
): boolean {
  return !a.pending && !b.pending && a.category !== null && a.category === b.category;
}

/** Same-category neighbours on the momentum board — pairs people actually compare. */
export function seedComparePairs(board: RankedSite[], max = MAX_COMPARE_PAIRS): string[] {
  const byCategory = new Map<string, RankedSite[]>();
  for (const s of rankedOnly(board)) {
    if (!s.category) continue;
    const list = byCategory.get(s.category) ?? [];
    list.push(s);
    byCategory.set(s.category, list);
  }
  const pairs = new Set<string>();
  // Round-robin across categories so one big category can't take every slot.
  const lists = [...byCategory.values()];
  for (let i = 0; pairs.size < max; i++) {
    let added = false;
    for (const list of lists) {
      if (i + 1 >= list.length) continue;
      pairs.add(canonicalPair(slugOf(list[i]), slugOf(list[i + 1])));
      added = true;
      if (pairs.size >= max) break;
    }
    if (!added) break;
  }
  return [...pairs];
}
