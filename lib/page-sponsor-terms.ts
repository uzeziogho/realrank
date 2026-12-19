/**
 * Page sponsors: one labelled "Sponsored" row on a single page, sold by hand
 * for a fixed period (no subscription). Shared by the server (storage,
 * reporting) and the client row, so nothing here touches the database.
 */

/** Pages that can carry a page sponsor, and where on the page it sits. */
export const SPONSOR_PAGES = {
  submit: { name: "List your project", path: "/submit", where: "the confirmation screen after someone lists a project" },
  listed: { name: "Directory", path: "/listed", where: "the directory, below the Spotlight lane" },
} as const;

export type SponsorPage = keyof typeof SPONSOR_PAGES;

export function isSponsorPage(v: string): v is SponsorPage {
  return Object.prototype.hasOwnProperty.call(SPONSOR_PAGES, v);
}

/** site_events names; the label is the page sponsor's id. Bots are dropped by /api/event. */
export const PAGE_SPONSOR_VIEW = "page_sponsor_view";
export const PAGE_SPONSOR_CLICK = "page_sponsor_click";

/** The leaderboard's sponsored row (label: the sponsored_slots id). */
export const BOARD_SPONSOR_VIEW = "board_sponsor_view";
export const BOARD_SPONSOR_CLICK = "board_sponsor_click";
/** A click out to the site from a Spotlight card (label: host). Views are spotlight_view. */
export const SPOTLIGHT_VISIT = "spotlight_visit";

/** A placement given away to measure a spot before selling it: its note starts with this. */
export const FREE_TEST_NOTE = "Free test";
export function isFreeTest(note: string | null | undefined): boolean {
  return !!note && note.toLowerCase().startsWith(FREE_TEST_NOTE.toLowerCase());
}

/** What the row needs to render. */
export interface PageSponsorAd {
  id: string;
  name: string;
  url: string;
  pitch: string | null;
  /** ISO; the row hides itself outside this window even if a cached page still carries it. */
  startsAt: string;
  endsAt: string;
}

export function isAdLive(ad: Pick<PageSponsorAd, "startsAt" | "endsAt">, now = Date.now()): boolean {
  return Date.parse(ad.startsAt) <= now && now < Date.parse(ad.endsAt);
}
