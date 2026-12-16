import type { Metadata } from "next";
import Link from "next/link";
import { Flame } from "lucide-react";
import { BoardViews } from "@/components/board-views";
import { ListingCard } from "@/components/listing-card";
import { buttonVariants } from "@/components/ui/button";
import { getOutboundClicks, getLeaderboardData } from "@/lib/data";
import { standingsByHost } from "@/lib/standings";
import { getTrendingWeek, weekLabel } from "@/lib/weekly-trending";
import { siteConfig } from "@/lib/config";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const week = await getTrendingWeek();
  return {
    title: `Trending projects last week (${weekLabel(week.from, week.to)})`,
    description: `The ${week.items.length || 10} projects people clicked through to most in the ${siteConfig.name} directory last week, ranked by real visits and page views, not votes.`,
    alternates: { canonical: "/listed/trending" },
  };
}

/**
 * Last week's top 10 in the directory (Monday–Sunday, UTC), fixed for the
 * week. The link the Monday post on X points to, and what the "#3 trending"
 * chip on a project's page refers to.
 */
export default async function TrendingWeekPage() {
  const [week, visits, board] = await Promise.all([
    getTrendingWeek(),
    getOutboundClicks(),
    getLeaderboardData("momentum").catch(() => null),
  ]);
  const standings = standingsByHost(board?.organic);
  const label = weekLabel(week.from, week.to);

  return (
    <section className="container max-w-5xl py-8">
      <BoardViews set="directory" className="mb-6" />
      <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight sm:text-3xl">
        <Flame className="size-6 text-primary" aria-hidden /> Trending last week
      </h1>
      <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
        {label}: the {week.items.length > 0 ? week.items.length : 10} projects people clicked through to most in the
        directory, by real visits sent and views of each project&apos;s page. Not votes, not payments. A new list every
        Monday.
      </p>

      {week.items.length === 0 ? (
        <p className="mt-8 rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          Nothing to rank for last week yet.{" "}
          <Link href="/listed" className="text-primary hover:underline">
            See what&apos;s trending now
          </Link>
          .
        </p>
      ) : (
        <ol className="mt-8 grid gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
          {week.items.map(({ rank, listing }) => (
            <li key={listing.host} className="flex min-w-0 flex-col gap-1.5">
              <span className="font-mono text-sm font-semibold tabular-nums text-muted-foreground">
                <span className={rank <= 3 ? "text-primary" : undefined}>#{rank}</span>
              </span>
              <ul className="min-w-0">
                <ListingCard
                  listing={listing}
                  visits={visits.get(listing.host) ?? 0}
                  standing={standings.get(listing.host)}
                  compact
                  priority={rank <= 3}
                  surface="trending_week"
                />
              </ul>
            </li>
          ))}
        </ol>
      )}

      <div className="mt-10 rounded-xl border border-dashed border-primary/40 bg-primary/[0.05] p-5 text-center">
        <p className="font-medium">Built something?</p>
        <p className="mt-1 text-sm text-muted-foreground">
          List it free. Projects people visit rise up Trending, and the top 10 is posted every Monday.
        </p>
        <Link href="/submit" className={buttonVariants({ className: "mt-3" })}>
          List your project — free
        </Link>
      </div>
    </section>
  );
}
