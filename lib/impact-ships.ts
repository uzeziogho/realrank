/**
 * What shipped, when, and which goal it was meant to move. The Impact view
 * (/dashboard/impact) marks these dates on each goal's chart and compares the
 * 14 days before each one with the 14 days after.
 *
 * Add a line here whenever a change ships that should move a number. Infra
 * work (upgrades, speed, caching) stays out: it isn't meant to move a goal.
 */

export type ImpactGoal = "money" | "listings" | "visits" | "search" | "email" | "discovery";

export interface Ship {
  /** UTC day it went live (YYYY-MM-DD). */
  date: string;
  goal: ImpactGoal;
  title: string;
}

export const SHIPS: Ship[] = [
  // ── Make money ────────────────────────────────────────────────────────
  { date: "2026-11-10", goal: "money", title: "Spotlight as a labelled paid placement; Sponsor tier" },
  { date: "2026-11-12", goal: "money", title: "Spotlight booking page; one-click join and book" },
  { date: "2026-11-14", goal: "money", title: "Paid placements run themselves (Dodo events, buyer emails)" },
  { date: "2026-11-19", goal: "money", title: "Revenue and conversion shown where decisions happen" },
  { date: "2026-12-04", goal: "money", title: "Spotlight open to every listing; $49 Launch boost; offer after listing" },
  { date: "2026-12-06", goal: "money", title: "Spotlight reach numbers, direct clicks, free re-run; support links" },
  { date: "2026-12-18", goal: "money", title: "Page sponsors: labelled row on the listing confirmation and directory, sold by hand" },

  // ── Get more listings ─────────────────────────────────────────────────
  { date: "2026-11-09", goal: "listings", title: "Conversion batch: ref links, submit form, sharing" },
  { date: "2026-11-14", goal: "listings", title: "Site-wide pass: mobile layout, working journeys, one voice" },
  { date: "2026-11-15", goal: "listings", title: "Homepage hero: founding pill and stats" },
  { date: "2026-11-18", goal: "listings", title: "Rank preview from a Search Console export; first minute after connecting" },
  { date: "2026-11-19", goal: "listings", title: "Directory: true Newest order, Added filter, New badge" },
  { date: "2026-12-04", goal: "listings", title: "Listing pages lead with the product; homepage trimmed to key numbers" },

  { date: "2026-12-14", goal: "listings", title: "Site-wide story pass: one set of buttons, List your project at the end of directory and day pages" },
  { date: "2026-12-16", goal: "listings", title: "Share card after listing: post in the maker's voice plus Copy post" },
  { date: "2026-12-16", goal: "visits", title: "Monday trending post on X, /listed/trending page, #N trending chip with Share for makers" },
  { date: "2026-12-17", goal: "listings", title: "Category required to list (watch for fewer listings)" },
  { date: "2026-12-22", goal: "listings", title: "Claim and edit with Google sign-in only (no Search Console warning); pricing and platforms up front on submit" },
  { date: "2026-12-17", goal: "discovery", title: "Category required to list, so new projects reach category pages" },
  { date: "2026-12-17", goal: "visits", title: "Quality bar for prominent spots; adult and gambling sites refused" },

  // ── Send visitors on to projects ──────────────────────────────────────
  { date: "2026-11-16", goal: "visits", title: "Directory paginated (24 per page)" },
  { date: "2026-12-04", goal: "visits", title: "Followed link from verified site profiles; compact phone rows" },
  { date: "2026-12-09", goal: "visits", title: "Visible Visit buttons, visits-sent proof, random rising site" },
  { date: "2026-12-09", goal: "visits", title: "Trending sort, rotating rail, Recently updated, Random project" },
  { date: "2026-12-12", goal: "visits", title: "Projects block on blog posts; sticky Visit bar with Next project" },
  { date: "2026-12-14", goal: "visits", title: "Directory: Trending by default, New today strip, Newest by day, Load more, day archive" },

  // ── Help visitors see more projects (pages opened, different projects) ─
  { date: "2026-12-09", goal: "discovery", title: "Trending sort, rotating rail, Recently updated, Random project" },
  { date: "2026-12-12", goal: "discovery", title: "Projects block on blog posts; Next project button" },
  { date: "2026-12-14", goal: "discovery", title: "Directory: Trending by default, New today strip, Newest by day, day archive" },
  { date: "2026-12-14", goal: "discovery", title: "Homepage leads with discovery (Explore projects, Trending this week); Directory top-level in the nav" },
  { date: "2026-12-18", goal: "discovery", title: "After listing: links to the category page, top 10, fastest-growing and launches" },
  { date: "2026-12-26", goal: "discovery", title: "Four new categories: Games, Design & Creative, Productivity, Marketing & SEO" },
  { date: "2026-12-19", goal: "visits", title: "Spotlight lane on every project page" },
  { date: "2026-12-22", goal: "visits", title: "Phones: leaderboard board-first, folding footer, project count said once" },

  // ── Search and AI-answer traffic to realrank.lol ──────────────────────
  { date: "2026-11-10", goal: "search", title: "Fastest-growing hub; self-canonicals; thin-page guards" },
  { date: "2026-11-18", goal: "search", title: "Monthly fastest-growing snapshots" },
  { date: "2026-11-22", goal: "search", title: "AEO pass: clearer story, comparisons, due-diligence guide" },
  { date: "2026-11-23", goal: "search", title: "Product Hunt alternatives corrected and expanded" },
  { date: "2026-12-01", goal: "search", title: "Domain Rating 11 → 34" },
  { date: "2026-12-11", goal: "search", title: "SaaS organic-traffic post rewritten; traffic-channels and rank-tracking posts" },
  { date: "2026-12-17", goal: "search", title: "Evidence-based programmatic pages: category×month snapshots, real alternatives comparisons, no unsupported best/top" },
  { date: "2026-12-21", goal: "search", title: "Filled-in project pages indexable (step 1, ~500 pages), noindex pages now followed" },
  { date: "2026-12-22", goal: "search", title: "Ten page titles and descriptions tidied; friendly 404 with search" },

  // ── Email ─────────────────────────────────────────────────────────────
  { date: "2026-11-19", goal: "email", title: "Comeback emails: weekly report, rank alerts, listing visits" },
  { date: "2026-11-27", goal: "email", title: "Visits back from emails tracked; peer benchmark in the weekly" },
  { date: "2026-12-05", goal: "email", title: "One-time listing check-in email" },
  { date: "2026-12-08", goal: "email", title: "Bounce/complaint suppression, email controls, daily cap" },
];
