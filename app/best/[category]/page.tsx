import type { Metadata } from "next";
import { readyFirst } from "@/lib/showcase";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Plus, BadgeCheck, ArrowRight, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ListingCard } from "@/components/listing-card";
import { SpotlightLane } from "@/components/spotlight-lane";
import { activeSpotlights, spotlightAvailability } from "@/lib/spotlight";
import { getListedSites } from "@/lib/listed";
import { getOutboundClicks, getListingViews } from "@/lib/data";
import { trendingOrder } from "@/lib/trending";
import { categories, categoryLabel, siteConfig } from "@/lib/config";
import { isIndexableRoundup } from "@/lib/indexing";

export const revalidate = 3600;

type Params = Promise<{ category: string }>;

// A category page needs enough filled-in listings to be worth indexing
// (lib/indexing.ts, shared with the sitemap); below that it's noindex (still
// crawled), flipping to indexable on its own as the category fills.

const VALID = new Set<string>(categories.map((c) => c.slug));

/**
 * Projects shown on the page: the ones people are opening and visiting most
 * this week (the directory's Trending signal). A category holds hundreds, so
 * the rest are a click away in the directory instead of one endless page.
 */
const SHOWN = 48;

export async function generateStaticParams() {
  return categories.map((c) => ({ category: c.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { category } = await params;
  if (!VALID.has(category)) return { title: "Not found", robots: { index: false, follow: false } };
  const label = categoryLabel(category);
  const listed = (await getListedSites()).filter((l) => l.category === category);
  const thin = !isIndexableRoundup(listed);
  // No "best": the order is what people visit, which is evidence of interest,
  // not a judgement of quality.
  const title = `${label} tools & indie projects people are visiting (2026)`;
  return {
    title,
    description: `${listed.length} ${label} tools and indie projects listed on ${siteConfig.name}, ordered by how many people opened and visited each one this week. Listed free, never a paid ranking.`,
    alternates: { canonical: `/best/${category}` },
    keywords: [`${label} tools`, `free ${label} tools`, `indie ${label}`, `${label} directory`, `new ${label} tools`],
    openGraph: { title, url: `${siteConfig.url}/best/${category}` },
    ...(thin ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function BestCategoryPage({ params }: { params: Params }) {
  const { category } = await params;
  if (!VALID.has(category)) notFound();
  const label = categoryLabel(category);

  const [all, visits, weekVisits, weekViews] = await Promise.all([
    getListedSites(),
    getOutboundClicks(),
    getOutboundClicks(7),
    getListingViews(7),
  ]);
  const listed = all.filter((l) => l.category === category);
  const shown = readyFirst(trendingOrder(listed, weekVisits, weekViews)).slice(0, SHOWN);
  const verifiedCount = listed.filter((l) => l.ownerVerified).length;
  const laneSpotlights = activeSpotlights(all).filter((l) => l.category === category);
  const { slotsLeft } = spotlightAvailability(all);

  const faq = [
    {
      q: `How are these ${label} tools ordered?`,
      a: `By what people did on ${siteConfig.name} this week: visits sent to each site count three times as much as views of its listing. Fully filled-in listings come first. It's a measure of interest, not a quality score, and placement can't be bought (sponsored spots are labelled and sit apart).`,
    },
    {
      q: "Are these verified?",
      a: `A ${label} project with a checkmark is owner-verified — the owner proved they control the site. Any project can also connect Google Search Console to earn a verified, ranked spot on the momentum board.`,
    },
    {
      q: `How do I get my ${label} tool listed?`,
      a: "List it free in under a minute — no account needed. Add a description, pick the category, and you get a permanent link.",
    },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${label} tools & indie projects people are visiting`,
    numberOfItems: listed.length,
    itemListElement: shown.map((l, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: `${siteConfig.url}/listed/${l.host}`,
      name: l.displayName,
    })),
  };

  return (
    <div className="container max-w-4xl py-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <div className="max-w-3xl">
        <h1 className="text-balance text-4xl font-bold tracking-tight">
          {label} tools &amp; indie projects people are visiting
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          {label} projects listed on {siteConfig.name}, ordered by what people actually opened and visited this
          week. No paid placements and no third-party estimates: projects are listed free and earn a{" "}
          <BadgeCheck className="inline-block size-4 align-[-0.2em] text-primary" /> by proving ownership,
          then a ranked spot by connecting Google Search Console.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 font-medium">
            {listed.length} {listed.length === 1 ? "project" : "projects"}
          </span>
          {verifiedCount > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 font-medium text-primary">
              <BadgeCheck className="size-3.5" /> {verifiedCount} verified
            </span>
          )}
          <Link href={`/best/fastest-growing/${category}`} className="text-primary hover:underline">
            See the fastest-growing {label} sites →
          </Link>
        </div>
      </div>

      {listed.length > 0 && (
        <SpotlightLane
          surface="category"
          spotlights={laneSpotlights}
          visits={visits}
          slotsLeft={slotsLeft}
          className="mt-10 rounded-xl border border-border/60 bg-muted/20 p-4"
        />
      )}

      {listed.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-border bg-card/50 p-12 text-center">
          <p className="text-lg font-medium">No {label} projects listed yet</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Be the first — list your {label} tool free and grab a permanent link.
          </p>
          <Button asChild className="mt-5">
            <Link href="/submit"><Plus className="size-4" /> List your project — free</Link>
          </Button>
        </div>
      ) : (
        <>
          <h2 className="mt-10 text-sm font-semibold">
            {listed.length > shown.length ? `The ${shown.length} ${label} projects people are looking at most this week` : `All ${listed.length} ${label} projects`}
          </h2>
          <ul className="mt-3 grid gap-2.5 sm:gap-4 [grid-template-columns:repeat(auto-fill,minmax(230px,1fr))]">
            {shown.map((l, i) => (
              <ListingCard key={l.host} listing={l} visits={visits.get(l.host) ?? 0} priority={i < 3} compact />
            ))}
          </ul>
          {listed.length > shown.length && (
            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-3 text-sm">
              <Button asChild variant="outline">
                <Link href={`/listed?category=${category}`}>
                  Browse all {listed.length.toLocaleString("en-US")} {label} projects <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Link href={`/listed?category=${category}&sort=new`} className="inline-flex items-center gap-1.5 text-primary hover:underline">
                <CalendarDays className="size-4" /> Newest {label} projects, by day
              </Link>
            </div>
          )}
        </>
      )}

      <section className="mt-12 max-w-3xl">
        <h2 className="text-2xl font-semibold tracking-tight">FAQ</h2>
        <dl className="mt-4 space-y-6">
          {faq.map((f) => (
            <div key={f.q}>
              <dt className="font-medium text-foreground">{f.q}</dt>
              <dd className="mt-1 text-sm text-muted-foreground">{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
        <Button asChild size="lg">
          <Link href="/submit"><Plus className="size-4" /> List your {label} tool — free</Link>
        </Button>
        <Link href={`/category/${category}`} className="text-sm font-medium text-primary hover:underline">
          See the verified {label} momentum board →
        </Link>
      </div>
    </div>
  );
}
