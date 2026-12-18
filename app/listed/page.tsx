import type { Metadata } from "next";
import { readyFirst, showcaseOnly } from "@/lib/showcase";
import Link from "next/link";
import { WeeklyActivity, joinedThisWeek } from "@/components/weekly-activity";
import { BadgeCheck, ShieldCheck, Shuffle, RefreshCw, Sparkles, CalendarDays } from "lucide-react";
import { TrackedLink } from "@/components/tracked-link";
import { dailyShuffle } from "@/lib/rotate";
import { trendingOrder } from "@/lib/trending";
import { Button } from "@/components/ui/button";
import { ListingCard } from "@/components/listing-card";
import { standingsByHost } from "@/lib/standings";
import { BoardViews } from "@/components/board-views";
import { DirectorySidebar } from "@/components/directory-sidebar";
import { SpotlightLane } from "@/components/spotlight-lane";
import { PageSponsorRow } from "@/components/page-sponsor-row";
import { getPageSponsors } from "@/lib/page-sponsors";
import { getListedSites, getRecentlyEdited } from "@/lib/listed";
import { getOutboundClicks, getLeaderboardData, getListingViews } from "@/lib/data";
import { activeSpotlights, spotlightAvailability } from "@/lib/spotlight";
import { categories, categoryLabel, siteConfig, DIRECTORY_PAGE_SIZE } from "@/lib/config";
import { ADDED_FILTERS, addedCounts, addedWithin, dayLabel, groupByDay, parseAdded, shiftDay, utcDay } from "@/lib/listing-dates";

type SearchParams = Promise<{ category?: string; sort?: string; q?: string; verified?: string; page?: string; added?: string; days?: string }>;

/** Cards per "Load more" step — 8 rows of 3 on desktop, short enough to scan on a phone. */
const PAGE_SIZE = DIRECTORY_PAGE_SIZE;
/** "Load more" stops here; past it, search, a category or the day archive find the rest. */
const MAX_STEPS = 10;
/** Newest view: days shown at first, added per "Load more days", and the most it goes to. */
const DAYS_STEP = 7;
const MAX_DAYS = 56;
/** Newest view: cards per day before "See all from that day". */
const PER_DAY = 12;
/** "New today" strip: cards shown. */
const NEW_TODAY = 6;

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const { category, verified, page: pageRaw, added, sort, days } = await searchParams;
  const label = category ? categoryLabel(category) : null;
  const base = label ? `${label} projects — the ${siteConfig.name} directory` : "The directory — projects people are looking at";
  // "Load more" (?page=), "Load more days" (?days=) and other sorts are states of
  // one page, not pages of their own. Listings are crawled through the stable
  // per-day archive (/listed/new/<day>) instead of shifting page numbers.
  const moreState = (Number.parseInt(pageRaw ?? "1", 10) || 1) > 1 || Boolean(days) || Boolean(sort);
  return {
    title: base,
    description: `Every project listed on ${siteConfig.name}, the ones people are looking at first, and new ones every day. Open and free to join; connect Search Console to earn a verified, ranked spot on the momentum board.`,
    alternates: { canonical: "/listed" },
    // Filtered views (category or verified-only) are thin/duplicative of the
    // canonical directory and the indexable /best/<category> roundups — keep
    // them crawlable but out of the index. The "Added" filter changes daily.
    ...(category || verified || parseAdded(added) || moreState ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function ListedPage({ searchParams }: { searchParams: SearchParams }) {
  const { category: activeRaw, sort: sortRaw, q: qRaw, verified: verifiedRaw, page: pageRaw, added: addedRaw, days: daysRaw } = await searchParams;
  // Visit counts ride along with the directory read (one query for every host)
  // and also drive the "Most visited" sort.
  const [all, visits, weekVisits, board, weekViews, edited, sponsorAds] = await Promise.all([
    getListedSites(),
    getOutboundClicks(),
    getOutboundClicks(7),
    getLeaderboardData("momentum").catch(() => null),
    // Listing-page views this week: with visits sent, the "Trending" signal.
    getListingViews(7),
    // Owner edits in the last week: the "Recently updated" section.
    getRecentlyEdited(7),
    getPageSponsors("listed"),
  ]);

  // Count per category (only categories that actually have listings show up).
  const counts = new Map<string, number>();
  for (const l of all) if (l.category) counts.set(l.category, (counts.get(l.category) ?? 0) + 1);
  const sidebarCategories = categories
    .filter((c) => counts.has(c.slug))
    .map((c) => ({ slug: c.slug, label: c.label, count: counts.get(c.slug) ?? 0 }));

  const active = activeRaw && counts.has(activeRaw) ? activeRaw : null;
  // Trending by default: the projects people are actually looking at and
  // clicking this week, whatever their age. With a couple of hundred new
  // listings a day, Newest-first gave each one only hours at the top; new
  // projects get their day in the "New today" strip and the per-day archive.
  const defaultSort = "trending";
  const sort = sortRaw === "visited" || sortRaw === "az" || sortRaw === "new" || sortRaw === "trending" ? sortRaw : defaultSort;
  const q = (qRaw ?? "").trim().toLowerCase();
  const verified = verifiedRaw === "1";
  const added = parseAdded(addedRaw);
  const now = Date.now();
  const verifiedCount = all.filter((l) => l.ownerVerified).length;

  // Spotlight lane: paid (labelled) + earned (this week's fastest-growing
  // verified site). Category views show only that category's spotlights; the
  // earned mover shows on the unfiltered directory.
  const { slotsLeft } = spotlightAvailability(all);
  const laneSpotlights = activeSpotlights(all).filter((l) => !active || l.category === active);
  const mover = board?.organic.find((s) => !s.pending) ?? null;
  // Listings also verified on the board get a "#12 · +38%" chip.
  const standings = standingsByHost(board?.organic);

  // Search → category → verified → added → sort. getListedSites() comes
  // verified-first; every sort here re-orders, and "Newest" is purely by date.
  let listings = all;
  if (q) {
    listings = listings.filter((l) =>
      `${l.displayName} ${l.host} ${l.tagline ?? ""} ${l.alternativeTo ?? ""}`
        .toLowerCase()
        .includes(q),
    );
  }
  if (active) listings = listings.filter((l) => l.category === active);
  if (verified) listings = listings.filter((l) => l.ownerVerified);
  if (added) listings = listings.filter((l) => addedWithin(l.createdAt, added, now));
  if (sort === "new") {
    listings = [...listings].sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0));
  } else if (sort === "visited") {
    listings = [...listings].sort((a, b) => (visits.get(b.host) ?? 0) - (visits.get(a.host) ?? 0));
  } else if (sort === "az") {
    listings = [...listings].sort((a, b) => a.displayName.localeCompare(b.displayName));
  } else if (sort === "trending") {
    // This week's attention (lib/trending.ts): visits sent count 3× listing views.
    // Well-filled listings lead; the rest still follow (lib/showcase.ts).
    listings = readyFirst(trendingOrder(listings, weekVisits, weekViews));
  }

  // Recently updated: owners who edited their listing this week resurface here
  // for free (rewarding listings kept current). New listings are left out:
  // they're already at the top of Newest. One row of three, picked by a daily
  // shuffle of the week's edits, so editing again and again doesn't hold the spot.
  const recentlyUpdated = dailyShuffle(
    showcaseOnly(all).filter(
      (l) =>
        edited.has(l.host) &&
        now - Date.parse(l.createdAt) > 7 * 86_400_000 &&
        (!active || l.category === active) &&
        (!verified || l.ownerVerified),
    ),
    `recently-updated:${active ?? "all"}`,
  ).slice(0, 3);

  // "Load more": ?page=N shows the first N steps (N × PAGE_SIZE cards), up to MAX_STEPS.
  const steps = Math.max(1, Math.ceil(listings.length / PAGE_SIZE));
  const page = Math.min(steps, MAX_STEPS, Math.max(1, Number.parseInt(pageRaw ?? "1", 10) || 1));
  const pageListings = listings.slice(0, page * PAGE_SIZE);
  const canLoadMore = listings.length > pageListings.length && page < MAX_STEPS;
  const hitLoadCap = listings.length > pageListings.length && page >= MAX_STEPS;
  // Newest view: whole days, newest first; ?days= extends the window.
  const daysShown = Math.min(MAX_DAYS, Math.max(DAYS_STEP, Number.parseInt(daysRaw ?? "", 10) || DAYS_STEP));
  const dayGroups = sort === "new" ? groupByDay(listings) : [];
  const shownDays = dayGroups.slice(0, daysShown);
  const hrefWith = (extra: { page?: number; days?: number }) => {
    const sp = new URLSearchParams();
    if (active) sp.set("category", active);
    if (sort !== defaultSort) sp.set("sort", sort);
    if (qRaw?.trim()) sp.set("q", qRaw.trim());
    if (verified) sp.set("verified", "1");
    if (added) sp.set("added", added);
    if (extra.page && extra.page > 1) sp.set("page", String(extra.page));
    if (extra.days && extra.days > DAYS_STEP) sp.set("days", String(extra.days));
    const qs = sp.toString();
    return qs ? `/listed?${qs}` : "/listed";
  };
  // The per-day archive, carrying the category and verified filters along.
  const dayHref = (day: string) => {
    const sp = new URLSearchParams();
    if (active) sp.set("category", active);
    if (verified) sp.set("verified", "1");
    const qs = sp.toString();
    return `/listed/new/${day}${qs ? `?${qs}` : ""}`;
  };

  // "New today": today's listings (yesterday's just after midnight UTC), so every
  // new project gets its day at the top whatever the sort.
  const today = utcDay(new Date(now).toISOString());
  const scoped = showcaseOnly(all).filter((l) => (!active || l.category === active) && (!verified || l.ownerVerified));
  const newestScoped = [...scoped].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  let freshDay = today;
  let fresh = newestScoped.filter((l) => utcDay(l.createdAt) === today);
  if (fresh.length === 0) {
    freshDay = shiftDay(today, -1);
    fresh = newestScoped.filter((l) => utcDay(l.createdAt) === freshDay);
  }
  const showFresh = sort !== "new" && !q && !added && page === 1 && fresh.length > 0;
  // Projects already in the strip aren't repeated in the list below it (with
  // little activity yet, Trending falls back to newest-first).
  const inStrip = new Set(showFresh ? fresh.slice(0, NEW_TODAY).map((l) => l.host) : []);

  const title = active ? `${categoryLabel(active)} projects` : "The directory";
  const joined = joinedThisWeek(all);
  const visitsThisWeek = [...weekVisits.values()].reduce((n, v) => n + v, 0);

  return (
    <section className="container py-8">
      <BoardViews className="mb-7" />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
        <DirectorySidebar
          categories={sidebarCategories}
          total={all.length}
          active={active}
          sort={sort}
          defaultSort={defaultSort}
          q={qRaw ?? ""}
          verified={verified}
          added={added}
          addedCounts={addedCounts(all, now)}
        />

        <main className="flex min-w-0 flex-col gap-5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
            <div className="flex items-baseline gap-3">
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
              <span className="text-sm text-muted-foreground">
                {listings.length} {listings.length === 1 ? "project" : "projects"}
                {verified && " · verified"}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
              {/* Any live listing, old or new: a fun way in for the projects far down the list. */}
              <TrackedLink
                event="random_project_click"
                label={active ?? "all"}
                href={active ? `/random-project?category=${active}` : "/random-project"}
                className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
              >
                <Shuffle className="size-3.5" /> Random project
              </TrackedLink>
              <Link href="/alternatives-to" className="text-primary hover:underline">
                Alternatives to popular tools →
              </Link>
            </div>
          </div>

          {!active && !q && !added && page === 1 && (
            <WeeklyActivity
              joined={joined.count}
              latestName={joined.latest?.displayName ?? null}
              latestAt={joined.latest?.createdAt ?? null}
              noun="the directory"
              unit="projects"
              visits={visitsThisWeek}
              cta={{ label: "List your project — free", href: "/submit", event: "list_click", source: "directory_activity" }}
            />
          )}

          {/* Written for the visitor: what's here and how it's ordered. The rules
              for makers (verification, nofollow) sit in the note at the bottom. */}
          <p className="max-w-2xl text-sm text-muted-foreground">
            Indie products, SaaS and AI tools from makers everywhere. The ones people are opening and visiting this
            week come first, and new projects arrive every day. A{" "}
            <BadgeCheck className="inline-block size-4 align-[-0.2em] text-primary" /> means the owner proved the
            site is theirs.
          </p>

          {!q && all.length > 0 && (
            <SpotlightLane
              surface={active ? "category" : "directory"}
              spotlights={laneSpotlights}
              mover={!active && !verified ? mover : null}
              visits={visits}
              slotsLeft={slotsLeft}
              className="rounded-xl border border-border/60 bg-muted/20 p-4"
            />
          )}

          {/* A page sponsor (sold by hand, lib/page-sponsors.ts): the unfiltered first page only. */}
          {!active && !q && !added && !verified && page === 1 && <PageSponsorRow ads={sponsorAds} />}

          {showFresh && (
            <section aria-labelledby="new-today" className="flex flex-col gap-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h2 id="new-today" className="inline-flex items-center gap-1.5 text-sm font-semibold">
                  <Sparkles className="size-4 text-primary" /> New {freshDay === today ? "today" : "yesterday"}
                  <span className="font-normal tabular-nums text-muted-foreground">{fresh.length}</span>
                </h2>
                <Link href={dayHref(freshDay)} className="text-sm text-primary hover:underline">
                  {fresh.length > NEW_TODAY ? `See all ${fresh.length} →` : "Browse by day →"}
                </Link>
              </div>
              <ul className="grid gap-2.5 sm:gap-4 [grid-template-columns:repeat(auto-fill,minmax(230px,1fr))]">
                {fresh.slice(0, NEW_TODAY).map((l) => (
                  <ListingCard key={l.host} listing={l} visits={visits.get(l.host) ?? 0} standing={standings.get(l.host)} compact />
                ))}
              </ul>
            </section>
          )}

          {!q && !added && page === 1 && recentlyUpdated.length > 0 && (
            <section aria-labelledby="recently-updated" className="flex flex-col gap-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h2 id="recently-updated" className="inline-flex items-center gap-1.5 text-sm font-semibold">
                  <RefreshCw className="size-4 text-primary" /> Recently updated
                </h2>
                <p className="text-xs text-muted-foreground">Owners who keep their listing current show here for a week, free.</p>
              </div>
              <ul className="grid gap-2.5 sm:gap-4 [grid-template-columns:repeat(auto-fill,minmax(230px,1fr))]">
                {recentlyUpdated.map((l) => (
                  <ListingCard
                    key={l.host}
                    listing={l}
                    visits={visits.get(l.host) ?? 0}
                    standing={standings.get(l.host)}
                    compact
                    surface="listing_card"
                  />
                ))}
              </ul>
            </section>
          )}

          {all.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-card/50 p-12 text-center">
              <p className="text-lg font-medium">Be the first to list a project</p>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                The directory is brand new. List your project free and grab a permanent link — no account needed.
              </p>
              <Button asChild className="mt-5">
                <Link href="/submit">List your project — free</Link>
              </Button>
            </div>
          ) : listings.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-card/50 p-10 text-center">
              <p className="font-medium">
                {q
                  ? `No projects match “${qRaw}”`
                  : added
                    ? `Nothing listed in the ${ADDED_FILTERS.find((f) => f.key === added)!.label.toLowerCase()}${active ? ` in ${categoryLabel(active)}` : ""}`
                  : verified
                    ? `No verified projects${active ? ` in ${categoryLabel(active)}` : ""} yet`
                    : `No projects in ${active ? categoryLabel(active) : "this category"} yet`}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                <Link href="/listed" className="text-primary hover:underline">See all projects</Link>{" "}
                or <Link href="/submit" className="text-primary hover:underline">list yours free</Link>.
              </p>
            </div>
          ) : (
            <>
              {sort === "new" ? (
                // Newest: one section per day, newest first. Each day shows its
                // first PER_DAY projects and links to the full day in the archive.
                <div className="flex flex-col gap-7">
                  {shownDays.map((g, gi) => {
                    const items = q ? g.items : g.items.slice(0, PER_DAY);
                    return (
                      <section key={g.day} aria-labelledby={`day-${gi}`}>
                        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                          <h2
                            id={`day-${gi}`}
                            className="flex items-baseline gap-2 font-mono text-xs uppercase tracking-wider text-muted-foreground"
                          >
                            {dayLabel(g.day, now)}
                            <span className="tabular-nums text-muted-foreground/60">{g.items.length}</span>
                          </h2>
                          {items.length < g.items.length && (
                            <Link href={dayHref(g.day)} className="text-sm text-primary hover:underline">
                              See all {g.items.length} →
                            </Link>
                          )}
                        </div>
                        <ul className="grid gap-2.5 sm:gap-4 [grid-template-columns:repeat(auto-fill,minmax(230px,1fr))]">
                          {items.map((l, i) => (
                            <ListingCard
                              key={l.host}
                              listing={l}
                              visits={visits.get(l.host) ?? 0}
                              standing={standings.get(l.host)}
                              compact
                              priority={gi === 0 && i < 3}
                            />
                          ))}
                        </ul>
                      </section>
                    );
                  })}
                  <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm">
                    {dayGroups.length > shownDays.length && daysShown < MAX_DAYS && (
                      <Button asChild variant="outline">
                        <Link href={hrefWith({ days: daysShown + DAYS_STEP })} scroll={false}>
                          Load more days
                        </Link>
                      </Button>
                    )}
                    <Link href="/listed/new" className="inline-flex items-center gap-1.5 text-primary hover:underline">
                      <CalendarDays className="size-4" /> Every day since the directory opened
                    </Link>
                  </div>
                </div>
              ) : (
                <>
                  {/* Names the list, so it reads apart from the "New today" strip above it. */}
                  <h2 className="-mb-2 text-sm font-semibold">
                    {q
                      ? `Projects matching “${qRaw?.trim()}”`
                      : sort === "visited"
                        ? "Most visited"
                        : sort === "az"
                          ? "A–Z"
                          : "Trending this week"}
                    {sort === "trending" && !q && (
                      <span className="ml-2 font-normal text-muted-foreground">most opened and visited in the last 7 days</span>
                    )}
                  </h2>
                  <ul className="grid gap-2.5 sm:gap-4 [grid-template-columns:repeat(auto-fill,minmax(230px,1fr))]">
                    {pageListings.filter((l) => !inStrip.has(l.host)).map((l, i) => (
                      <ListingCard
                        key={l.host}
                        listing={l}
                        visits={visits.get(l.host) ?? 0}
                        standing={standings.get(l.host)}
                        compact
                        priority={i < 3}
                      />
                    ))}
                  </ul>
                  <div className="flex flex-col items-center gap-2 text-sm">
                    <p className="text-xs text-muted-foreground">
                      Showing {pageListings.length} of {listings.length}
                    </p>
                    {canLoadMore && (
                      <Button asChild variant="outline">
                        {/* A real link (crawlable, works without JS); keeps the scroll position. */}
                        <Link href={hrefWith({ page: page + 1 })} scroll={false}>
                          Load more
                        </Link>
                      </Button>
                    )}
                    {hitLoadCap && (
                      <p className="max-w-md text-center text-muted-foreground">
                        That&apos;s the first {pageListings.length}. Search, pick a category, or{" "}
                        <Link href="/listed/new" className="text-primary hover:underline">
                          browse by day
                        </Link>{" "}
                        to find the rest.
                      </p>
                    )}
                    {!canLoadMore && !hitLoadCap && (
                      <Link href="/listed/new" className="inline-flex items-center gap-1.5 text-primary hover:underline">
                        <CalendarDays className="size-4" /> Browse by day
                      </Link>
                    )}
                  </div>
                </>
              )}
            </>
          )}

          {sidebarCategories.length > 0 && (
            <nav className="mt-6 border-t border-border/60 pt-7" aria-label="Category roundups">
              <h2 className="text-sm font-semibold text-foreground">Browse by category</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Every listed project in each category, ordered by what people visit.
              </p>
              <ul className="mt-4 flex flex-wrap gap-2">
                {sidebarCategories.map((c) => (
                  <li key={c.slug}>
                    <Link
                      href={`/best/${c.slug}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-sm text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
                    >
                      {c.label}
                      <span className="tabular-nums text-muted-foreground/60">{c.count}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}

          {/* Phones: the sidebar's "Built something?" card isn't on screen, so the
              page ends with the maker's next step instead. */}
          <div className="flex flex-col items-start gap-3 rounded-xl border border-border bg-card p-5 lg:hidden">
            <p className="font-medium">Built something?</p>
            <p className="text-sm text-muted-foreground">
              List it free in a minute and it&apos;s in front of everyone browsing here, starting with &ldquo;New
              today&rdquo;.
            </p>
            <Button asChild>
              <Link href="/submit">List your project — free</Link>
            </Button>
          </div>

          <p className="mt-2 text-xs text-muted-foreground">
            <ShieldCheck className="mr-1.5 inline-block size-3.5 align-[-0.15em]" />
            Open to everyone, free to join. Listings are unverified until their owner adds a badge or connects Search
            Console; unverified links are nofollow.{" "}
            {verifiedCount > 0 && <>{verifiedCount.toLocaleString("en-US")} owner-verified so far. </>}
            Ranks come only from the{" "}
            <Link href="/leaderboard" className="text-primary hover:underline">
              verified leaderboard
            </Link>
            .
          </p>
        </main>
      </div>
    </section>
  );
}
