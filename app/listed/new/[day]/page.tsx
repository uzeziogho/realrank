import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ChevronRight, CalendarDays } from "lucide-react";
import { ListingCard } from "@/components/listing-card";
import { buttonVariants } from "@/components/ui/button";
import { getListedSites } from "@/lib/listed";
import { getOutboundClicks, getLeaderboardData } from "@/lib/data";
import { standingsByHost } from "@/lib/standings";
import { categories, categoryLabel, siteConfig } from "@/lib/config";
import { countByDay, dayLabel, isDay, longDay, utcDay } from "@/lib/listing-dates";
import { cn } from "@/lib/utils";

export const revalidate = 3600;

type Params = Promise<{ day: string }>;
type SearchParams = Promise<{ category?: string; verified?: string }>;

/** A day page needs this many projects to be worth indexing. */
const MIN_INDEXABLE = 3;

/**
 * Every project listed on one UTC day: a permanent page whose contents never
 * shift (unlike numbered pages of a growing list), so a listing always has a
 * stable home, links to it keep working, and Google can index "new projects
 * listed on <date>".
 */
async function dayData(day: string) {
  if (!isDay(day)) return null;
  const today = utcDay(new Date().toISOString());
  if (day > today) return null;
  const all = await getListedSites();
  const items = all.filter((l) => utcDay(l.createdAt) === day).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  if (items.length === 0) return null;
  // Neighbouring days that have listings, for prev/next.
  const days = countByDay(all).map((d) => d.day);
  const at = days.indexOf(day);
  return { items, newer: at > 0 ? days[at - 1] : null, older: at >= 0 && at < days.length - 1 ? days[at + 1] : null, today };
}

export async function generateMetadata({ params, searchParams }: { params: Params; searchParams: SearchParams }): Promise<Metadata> {
  const { day } = await params;
  const { category, verified } = await searchParams;
  const data = await dayData(day);
  if (!data) return { title: "Not found", robots: { index: false } };
  const n = data.items.length;
  return {
    title: `New projects listed on ${longDay(day)}`,
    description: `${n} ${n === 1 ? "project" : "projects"} listed in the ${siteConfig.name} directory on ${longDay(day)}: indie products, SaaS and AI tools, free to browse.`,
    alternates: { canonical: `/listed/new/${day}` },
    ...(category || verified || n < MIN_INDEXABLE ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function DayPage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { day } = await params;
  const { category: categoryRaw, verified: verifiedRaw } = await searchParams;
  const data = await dayData(day);
  if (!data) notFound();
  const [visits, board] = await Promise.all([getOutboundClicks(), getLeaderboardData("momentum").catch(() => null)]);
  const standings = standingsByHost(board?.organic);

  const counts = new Map<string, number>();
  for (const l of data.items) if (l.category) counts.set(l.category, (counts.get(l.category) ?? 0) + 1);
  const active = categoryRaw && counts.has(categoryRaw) ? categoryRaw : null;
  const verified = verifiedRaw === "1";
  const shown = data.items.filter((l) => (!active || l.category === active) && (!verified || l.ownerVerified));
  const verifiedCount = data.items.filter((l) => l.ownerVerified).length;

  const href = (d: string, opts: { category?: string | null; verified?: boolean } = { category: active, verified }) => {
    const sp = new URLSearchParams();
    if (opts.category) sp.set("category", opts.category);
    if (opts.verified) sp.set("verified", "1");
    const qs = sp.toString();
    return `/listed/new/${d}${qs ? `?${qs}` : ""}`;
  };
  const label = dayLabel(day);
  const prefix = label === "Today" || label === "Yesterday" ? `${label}: ` : "";

  return (
    <section className="container max-w-6xl py-8">
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <Link href="/listed" className="hover:text-foreground">
          Directory
        </Link>{" "}
        ›{" "}
        <Link href="/listed/new" className="hover:text-foreground">
          By day
        </Link>{" "}
        › <span className="text-foreground">{longDay(day)}</span>
      </nav>

      <header className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {prefix}New on {longDay(day)}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {data.items.length} {data.items.length === 1 ? "project" : "projects"} listed
            {verifiedCount > 0 && ` · ${verifiedCount} owner-verified`}
            {day === data.today && " · still filling up today"}
          </p>
        </div>
        <DayNav newer={data.newer ? href(data.newer) : null} older={data.older ? href(data.older) : null} />
      </header>

      {(counts.size > 1 || verifiedCount > 0) && (
        <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Filter this day">
          <Chip href={href(day, { category: null, verified })} on={!active}>
            All <span className="tabular-nums opacity-60">{data.items.length}</span>
          </Chip>
          {categories
            .filter((c) => counts.has(c.slug))
            .map((c) => (
              <Chip key={c.slug} href={href(day, { category: c.slug, verified })} on={active === c.slug}>
                {c.label} <span className="tabular-nums opacity-60">{counts.get(c.slug)}</span>
              </Chip>
            ))}
          {verifiedCount > 0 && (
            <Chip href={href(day, { category: active, verified: !verified })} on={verified}>
              Verified only
            </Chip>
          )}
        </div>
      )}

      {shown.length === 0 ? (
        <p className="mt-8 rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          Nothing {active ? `in ${categoryLabel(active)} ` : ""}
          {verified ? "verified " : ""}on this day.{" "}
          <Link href={href(day, { category: null, verified: false })} className="text-primary hover:underline">
            See all {data.items.length}
          </Link>
          .
        </p>
      ) : (
        <ul className="mt-6 grid gap-2.5 sm:gap-4 [grid-template-columns:repeat(auto-fill,minmax(230px,1fr))]">
          {shown.map((l, i) => (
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
      )}

      <div className="mt-10 flex flex-col items-start gap-3 rounded-xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm">
          <span className="font-medium">Built something?</span>{" "}
          <span className="text-muted-foreground">List it free and it&apos;s on today&apos;s page, in front of everyone browsing new projects.</span>
        </p>
        <Link href="/submit" className={buttonVariants({ size: "sm" })}>
          List your project — free
        </Link>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-border/60 pt-6">
        <DayNav newer={data.newer ? href(data.newer) : null} older={data.older ? href(data.older) : null} />
        <Link href="/listed/new" className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline">
          <CalendarDays className="size-4" /> Every day
        </Link>
      </div>
    </section>
  );
}

function DayNav({ newer, older }: { newer: string | null; older: string | null }) {
  const cls = "inline-flex items-center gap-1 rounded-md border border-border px-3 py-1.5 text-sm transition-colors hover:bg-accent";
  return (
    <nav aria-label="Other days" className="flex gap-2">
      {older ? (
        <Link href={older} className={cls} rel="prev">
          <ChevronLeft className="size-4" /> Earlier day
        </Link>
      ) : null}
      {newer ? (
        <Link href={newer} className={cls} rel="next">
          Later day <ChevronRight className="size-4" />
        </Link>
      ) : null}
    </nav>
  );
}

function Chip({ href, on, children }: { href: string; on: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={on ? "true" : undefined}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm transition-colors",
        on ? "border-primary bg-primary/10 font-medium text-foreground" : "border-border bg-card text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </Link>
  );
}
