import Link from "next/link";
import { showcaseOnly } from "@/lib/showcase";
import { ArrowRight, Flame, Shuffle, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ListingCard } from "@/components/listing-card";
import { TrackedLink } from "@/components/tracked-link";
import type { Listing } from "@/lib/listed";
import { shiftDay, utcDay } from "@/lib/listing-dates";
import { trendingOrder } from "@/lib/trending";

/**
 * The homepage's project chapters, from the directory:
 * - "Trending this week": what visitors are opening and visiting right now
 *   (the same signal as the directory's default Trending sort).
 * - "New today": today's new projects (yesterday's just after midnight UTC),
 *   each linking on to that day's permanent page.
 * Compact rows on phones, cards on larger screens.
 */

const TRENDING = 6;
export const NEW_TODAY = 6;

/** Today's new projects (yesterday's just after midnight UTC), newest first. */
export function newTodayItems(listings: Listing[]): { day: string; today: boolean; items: Listing[] } {
  const today = utcDay(new Date().toISOString());
  const newest = [...listings].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  const items = showcaseOnly(newest).filter((l) => utcDay(l.createdAt) === today);
  if (items.length > 0) return { day: today, today: true, items };
  const yesterday = shiftDay(today, -1);
  return { day: yesterday, today: false, items: showcaseOnly(newest).filter((l) => utcDay(l.createdAt) === yesterday) };
}

export function TrendingProjects({
  listings,
  total,
  visits,
  weekVisits,
  weekViews,
  exclude,
}: {
  listings: Listing[];
  total: number;
  visits: Map<string, number>;
  weekVisits: Map<string, number>;
  weekViews: Map<string, number>;
  /** Projects already shown in "New today", so the two sections never repeat each other. */
  exclude?: Set<string>;
}) {
  if (listings.length === 0) return null;
  const top = trendingOrder(
    showcaseOnly(exclude ? listings.filter((l) => !exclude.has(l.host)) : listings),
    weekVisits,
    weekViews,
  ).slice(0, TRENDING);
  return (
    <section id="projects" aria-labelledby="trending-h" className="scroll-mt-20 border-b border-border/60">
      <div className="container py-12">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
          <div>
            <h2 id="trending-h" className="inline-flex items-center gap-2 text-2xl font-semibold tracking-tight">
              <Flame className="size-5 text-primary" /> Trending this week
            </h2>
            <p className="mt-1 max-w-xl text-sm text-muted-foreground">
              The projects people are opening and visiting most, from {total.toLocaleString("en-US")} in the directory.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline">
              <Link href="/listed">
                Explore all projects <ArrowRight className="size-4" />
              </Link>
            </Button>
            <TrackedLink
              event="random_project_click"
              label="home"
              href="/random-project"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md border border-input bg-background px-4 text-sm font-medium transition-colors hover:bg-accent"
            >
              <Shuffle className="size-4" /> Random project
            </TrackedLink>
          </div>
        </div>
        <ul className="grid gap-2.5 sm:gap-4 [grid-template-columns:repeat(auto-fill,minmax(230px,1fr))]">
          {top.map((l, i) => (
            <ListingCard key={l.host} listing={l} visits={visits.get(l.host) ?? 0} compact priority={i < 3} />
          ))}
        </ul>
      </div>
    </section>
  );
}

export function NewToday({ listings, visits }: { listings: Listing[]; visits: Map<string, number> }) {
  const { day, today, items } = newTodayItems(listings);
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="new-today-h" className="border-t border-border/60 bg-muted/20">
      <div className="container py-12">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
          <div>
            <h2 id="new-today-h" className="inline-flex items-center gap-2 text-2xl font-semibold tracking-tight">
              <Sparkles className="size-5 text-primary" /> New {today ? "today" : "yesterday"}
              <span className="text-base font-normal tabular-nums text-muted-foreground">{items.length}</span>
            </h2>
            <p className="mt-1 max-w-xl text-sm text-muted-foreground">
              Freshly listed in the directory: open and free to join, not ranked. Yours could be here today.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline">
              <Link href={`/listed/new/${day}`}>
                See all {items.length} <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button asChild>
              <Link href="/submit">List your project — free</Link>
            </Button>
          </div>
        </div>
        <ul className="grid gap-2.5 sm:gap-4 [grid-template-columns:repeat(auto-fill,minmax(230px,1fr))]">
          {items.slice(0, NEW_TODAY).map((l) => (
            <ListingCard key={l.host} listing={l} visits={visits.get(l.host) ?? 0} compact />
          ))}
        </ul>
      </div>
    </section>
  );
}
