import type { Metadata } from "next";
import { showcaseOnly, showcaseReady } from "@/lib/showcase";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BadgeCheck, ArrowUpRight, ShieldCheck, Sparkles, TrendingUp } from "lucide-react";
import { CheckoutNotice } from "@/components/checkout-notice";
import { Button, buttonVariants } from "@/components/ui/button";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { SiteFavicon } from "@/components/site-favicon";
import { SoftwareApplicationJsonLd } from "@/components/json-ld";
import { VisitLink } from "@/components/visit-link";
import { StickyVisit } from "@/components/sticky-visit";
import { VisitsChain } from "@/components/visits-chain";
import { VerifyListing } from "@/components/verify-listing";
import { ShareListing } from "@/components/share-listing";
import { TrendingChip } from "@/components/trending-chip";
import { trendingRankFor, weekLabel } from "@/lib/weekly-trending";
import { TrackedLink } from "@/components/tracked-link";
import { SpotlightLane } from "@/components/spotlight-lane";
import { siteSlug } from "@/lib/site";
import { SPOTLIGHT, LAUNCH_BOOST, activeSpotlights, recommendedPlan, isSpotlighted, isSpotlightQueued, spotlightAvailability, spotlightCheckoutUrl, shortDate } from "@/lib/spotlight";
import { ListingCard } from "@/components/listing-card";
import { getPublicListing, getListedSites, normalizeHost, altToSlug } from "@/lib/listed";
import { isIndexableListing } from "@/lib/indexing";
import { getOutboundClicks, getLeaderboardData } from "@/lib/data";
import { SitePreview } from "@/components/site-preview";
import { ImpressionBeacon } from "@/components/impression-beacon";
import { standingsByHost, formatGrowth } from "@/lib/standings";
import { dailyShuffle } from "@/lib/rotate";
import { utcDay } from "@/lib/listing-dates";
import { formatCompact } from "@/lib/utils";
import { categoryLabel, siteConfig, VISITS_FLOOR, PRICING_LABELS, PLATFORM_LABELS } from "@/lib/config";

export const revalidate = 21600;

// Render each listing on its first visit, then serve it from cache: at once
// after the listing changes (its tag), otherwise every 6 hours, which is how
// late the Spotlight lane and visit counts can be. It was 5 minutes, and ~4,400
// pages re-rendering on every crawl were the biggest Vercel cost (ISR writes).
// Without this, a dynamic [host] route renders on every request.
export async function generateStaticParams() {
  return [];
}

type Params = Promise<{ host: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { host: raw } = await params;
  const host = normalizeHost(raw) ?? raw.toLowerCase();
  const listing = await getPublicListing(host);
  if (!listing) return { title: "Listing not found", robots: { index: false, follow: false } };

  return {
    title: `${listing.displayName} — listed on ${siteConfig.name}`,
    description: listing.tagline ?? listing.description ?? `${listing.displayName} is listed on ${siteConfig.name}.`,
    alternates: { canonical: `/listed/${host}` },
    // Verified pages and filled-in pages index (lib/indexing.ts, the same rule
    // as the sitemap). The rest stay out of search but let Google follow their
    // links on to related projects and categories.
    robots: isIndexableListing(listing) ? undefined : { index: false, follow: true },
  };
}

export default async function ListingProfilePage({ params }: { params: Params }) {
  const { host: raw } = await params;
  const host = normalizeHost(raw) ?? raw.toLowerCase();
  const listing = await getPublicListing(host);
  if (!listing) notFound();

  // What this listing has actually done for the site: all-time outbound clicks
  // RealRank sent it, shown as the attribution chain (only above VISITS_FLOOR).
  // The same read + the directory feed the "more to explore" rail, so a visitor
  // who lands on one profile has somewhere to go next instead of a dead end.
  const [visitsMap, allListings, board, trending] = await Promise.all([
    getOutboundClicks(),
    getListedSites(),
    getLeaderboardData("momentum").catch(() => null),
    trendingRankFor(listing.host).catch(() => null),
  ]);
  // Also verified on the ranked board (Search Console)? Then show its rank and growth.
  const boardStandings = standingsByHost(board?.organic);
  const standing = boardStandings.get(listing.host) ?? null;

  // Spotlight state for the owner panel (paid, labelled; never affects rank).
  const spotlightLive = isSpotlighted(listing);
  const spotlightQueued = isSpotlightQueued(listing);
  // Booking never dead-ends: with every slot taken it queues for the first free one.
  const { slotsLeft, nextOpens } = spotlightAvailability(allListings);
  const laneSpotlights = activeSpotlights(allListings).filter((l) => l.host !== listing.host);
  const laneMover = board?.organic.find((s) => !s.pending && siteSlug(s.siteUrl) !== listing.host) ?? null;
  const canBook = !spotlightLive && !spotlightQueued;
  const checkout = canBook ? spotlightCheckoutUrl(listing.host) : null;
  const boostCheckout = canBook ? spotlightCheckoutUrl(listing.host, "boost") : null;
  const rec = recommendedPlan(listing.createdAt);
  const visits = visitsMap.get(listing.host) ?? 0;
  // Rails and Next show only well-filled listings (lib/showcase.ts).
  const ready = showcaseOnly(allListings);
  const sameCategory = listing.category
    ? ready.filter((l) => l.host !== listing.host && l.category === listing.category)
    : [];
  // Always a full rail of 6: same category first, topped up from the rest.
  // Both pools rotate once a day (the same for everyone that day, so the page
  // stays cacheable), so older listings get their turn instead of the rail
  // always showing the newest few.
  const related = [
    ...dailyShuffle(sameCategory, `related:${listing.host}`),
    ...dailyShuffle(
      ready.filter((l) => l.host !== listing.host && l.category !== listing.category),
      `related-rest:${listing.host}`,
    ),
  ].slice(0, 6);
  // "Next project": the listing after this one in today's order of its category
  // (the whole directory when it has none), wrapping at the end. Following Next
  // walks the visitor through every project in the category, old ones included.
  const loop = dailyShuffle(
    listing.category ? ready.filter((l) => l.category === listing.category) : ready,
    `next:${listing.category ?? "all"}`,
  );
  // A listing below the bar isn't in the loop itself: its Next is the loop's first.
  const at = loop.findIndex((l) => l.host === listing.host);
  const nextListing = at >= 0 ? (loop.length > 1 ? loop[(at + 1) % loop.length] : null) : (loop[0] ?? null);
  const altSlug = listing.alternativeTo ? altToSlug(listing.alternativeTo) : "";
  const listedOn = new Date(listing.createdAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
  const facts: { label: string; value: React.ReactNode }[] = [];
  if (listing.category)
    facts.push({
      label: "Category",
      value: (
        <Link href={`/listed?category=${listing.category}`} className="hover:underline">
          {categoryLabel(listing.category)}
        </Link>
      ),
    });
  if (listing.pricing) facts.push({ label: "Pricing", value: PRICING_LABELS[listing.pricing] ?? listing.pricing });
  if (listing.platforms.length > 0)
    facts.push({ label: "Platforms", value: listing.platforms.map((p) => PLATFORM_LABELS[p] ?? p).join(", ") });
  if (listing.alternativeTo)
    facts.push({
      label: "Alternative to",
      value: altSlug ? (
        <Link href={`/alternatives-to/${altSlug}`} className="hover:underline">
          {listing.alternativeTo}
        </Link>
      ) : (
        listing.alternativeTo
      ),
    });
  // Links to the permanent page of everything listed that day.
  facts.push({
    label: "Listed",
    value: (
      <Link href={`/listed/new/${utcDay(listing.createdAt)}`} className="hover:text-primary hover:underline">
        {listedOn}
      </Link>
    ),
  });
  if (visits >= VISITS_FLOOR) facts.push({ label: "Visits sent", value: formatCompact(visits) });
  return (
    <div className="container max-w-3xl py-12">
      {/* Views of this listing page: reported to Spotlight buyers alongside the visits sent. */}
      <ImpressionBeacon event="listing_view" label={listing.host} onMount />
      <SoftwareApplicationJsonLd
        name={listing.displayName}
        description={listing.description}
        siteUrl={listing.siteUrl}
        profileUrl={`${siteConfig.url}/listed/${listing.host}`}
        category={listing.category}
        pricing={listing.pricing}
        platforms={listing.platforms}
      />
      <Breadcrumbs
        items={[
          { name: "Home", href: "/" },
          { name: "Directory", href: "/listed" },
          { name: listing.displayName },
        ]}
      />

      {/* Returned from checkout (?spotlight=success): read in the browser so this
          page stays cacheable. Activation is asynchronous (the payment
          webhook), so this confirms the payment rather than the slot. */}
      <Suspense fallback={null}>
        <CheckoutNotice
          displayName={listing.displayName}
          live={spotlightLive}
          queued={spotlightQueued}
          until={listing.spotlightUntil}
          startsAt={listing.spotlightStartedAt}
          days={SPOTLIGHT.days}
          supportEmail={siteConfig.email.support}
        />
      </Suspense>

      <div className="mt-6 flex items-start gap-4">
        <SiteFavicon url={listing.siteUrl} name={listing.displayName} size={52} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate text-2xl font-bold tracking-tight">{listing.displayName}</h1>
            {listing.ownerVerified ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                <BadgeCheck className="size-3.5" /> Verified owner
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full border border-border px-2 py-0.5 text-xs font-medium text-muted-foreground">
                Unverified
              </span>
            )}
          </div>
          <p className="mt-0.5 text-sm text-muted-foreground">{listing.host}</p>
        </div>
      </div>

      {listing.tagline && <p className="mt-5 text-lg">{listing.tagline}</p>}

      <div id="visit-top" className="mt-5 flex flex-wrap items-center gap-3">
        <VisitLink
          href={listing.siteUrl}
          host={listing.host}
          rel={listing.ownerVerified ? "noopener" : "noopener nofollow"}
          className={buttonVariants()}
          surface="listing_profile"
        >
          Visit {listing.host} <ArrowUpRight className="size-4" />
        </VisitLink>
        {standing && (
          <Link
            href={`/site/${listing.host}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/[0.06] px-3 py-1 text-sm font-medium text-primary hover:bg-primary/10"
          >
            <TrendingUp className="size-3.5" /> #{standing.rank} on the leaderboard · {formatGrowth(standing.growthRate)}
          </Link>
        )}
        {trending && (
          <TrendingChip
            rank={trending.rank}
            name={listing.displayName}
            url={`${siteConfig.url}/listed/${listing.host}`}
            week={weekLabel(trending.from, trending.to)}
          />
        )}
      </div>

      {/* The product first: a large preview of the site (its own og:image). */}
      <VisitLink href={listing.siteUrl} host={listing.host} rel={listing.ownerVerified ? "noopener" : "noopener nofollow"} className="mt-6 block" aria-label={`Visit ${listing.displayName}`} surface="listing_profile">
        <SitePreview
          siteUrl={listing.siteUrl}
          host={listing.host}
          name={listing.displayName}
          priority
          className="aspect-[16/9] rounded-xl border border-border transition-colors hover:border-primary/40"
        />
      </VisitLink>

      {listing.description && <p className="mt-6 text-muted-foreground">{listing.description}</p>}

      {/* At a glance: the facts a visitor compares tools on. */}
      <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 rounded-xl border border-border bg-card p-5 sm:grid-cols-3">
        {facts.map((f) => (
          <div key={f.label} className="min-w-0">
            <dt className="text-xs uppercase tracking-wider text-muted-foreground">{f.label}</dt>
            <dd className="mt-1 truncate text-sm font-medium">{f.value}</dd>
          </div>
        ))}
      </dl>

      {listing.details && (
        <p className="mt-6 whitespace-pre-line text-sm text-muted-foreground">{listing.details}</p>
      )}

      {/* The traffic this listing has delivered, as an attribution chain:
          directory → listing → visits sent. Only above VISITS_FLOOR. */}
      {visits >= VISITS_FLOOR && (
        <div className="mt-6">
          <VisitsChain siteUrl={listing.siteUrl} host={listing.host} visits={visits} />
        </div>
      )}

      {/* Where it stands: its verified rank, or one neutral line on how a rank is earned. */}
      {standing ? (
        <div className="mt-6 flex flex-col gap-3 rounded-xl border border-primary/30 bg-primary/[0.04] p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2 text-sm">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
            <span>
              <span className="font-medium">
                #{standing.rank} on the verified leaderboard, {formatGrowth(standing.growthRate)} this week.
              </span>{" "}
              <span className="text-muted-foreground">Its organic clicks come straight from Google Search Console.</span>
            </span>
          </p>
          <Button asChild size="sm" variant="outline" className="shrink-0">
            <Link href={`/site/${listing.host}`}>See its verified rank</Link>
          </Button>
        </div>
      ) : (
        <p className="mt-6 flex items-start gap-2 text-sm text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-4 shrink-0" />
          <span>
            Listed in the directory. Ranks on RealRank come only from verified Google Search Console clicks, and{" "}
            {listing.displayName} hasn&apos;t connected yet.{" "}
            <Link href="/login" className="font-medium text-primary hover:underline">
              Owner? Get a verified rank, free
            </Link>
          </span>
        </p>
      )}

      {/* Spotlight lane: paid projects (labelled, a tap opens the site) and the
          week's fastest-growing verified site (earned). Here because project
          pages are where most visits to projects start; never this project itself. */}
      <SpotlightLane
        surface="listing"
        spotlights={laneSpotlights}
        mover={laneMover}
        visits={visitsMap}
        slotsLeft={slotsLeft}
        eagerImages={false}
        compact
        className="mt-8 rounded-xl border border-border/60 bg-muted/20 p-4"
      />

      {/* Owner strip: slim, below the product. Claim, share and Spotlight. */}
      <div data-sticky-hide className="mt-8 rounded-xl border border-border bg-card/60 text-sm">
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p>
            <span className="font-medium">Own {listing.host}?</span>{" "}
            <span className="text-muted-foreground">
              {!showcaseReady(listing) && (
                <span className="font-medium text-foreground">
                  Add a one-line pitch (and a project name, not just the domain) to appear on the homepage, in New
                  today and in Trending.{" "}
                </span>
              )}
              Claim it to edit the description, pricing and details. Need help?{" "}
              <a
                href={`mailto:${siteConfig.email.support}?subject=${encodeURIComponent(`Listing: ${listing.host}`)}`}
                className="text-primary hover:underline"
              >
                Contact support
              </a>
              .
            </span>
          </p>
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center">
            <Button asChild size="sm" variant="outline">
              <Link href={`/listed/${listing.host}/edit`} rel="nofollow">Claim &amp; edit</Link>
            </Button>
            <ShareListing url={`${siteConfig.url}/listed/${listing.host}`} name={listing.displayName} />
          </div>
        </div>

        {/* Spotlight: money buys labelled visibility, never a rank. */}
        <div id="spotlight" className="flex scroll-mt-24 flex-col gap-3 border-t border-border/60 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-muted-foreground">
            <Sparkles className="mr-1 inline size-3.5 align-[-2px] text-primary" />
            <span className="font-medium text-foreground">Spotlight. </span>
            {spotlightLive ? (
              <>
                Live until <span className="font-medium text-foreground">{shortDate(listing.spotlightUntil!)}</span>. The
                owner sees the clicks it sent on the{" "}
                <Link href={`/listed/${listing.host}/edit`} className="text-primary hover:underline">
                  edit page
                </Link>
                .
              </>
            ) : spotlightQueued ? (
              <>
                Booked. Your {SPOTLIGHT.days} days start{" "}
                <span className="font-medium text-foreground">{shortDate(listing.spotlightStartedAt!)}</span>, when a slot
                frees up.
              </>
            ) : (
              <>
                {SPOTLIGHT.price} for {SPOTLIGHT.days} days at the top of the directory, its category and the homepage.
                Launching? The {LAUNCH_BOOST.price} Launch boost adds our Monday emails and a post on X. Labelled
                &ldquo;Sponsored&rdquo;, never affects rank.{" "}
                <Link href="/pricing#compare" className="text-primary hover:underline">
                  Compare
                </Link>
                .{" "}
                {nextOpens
                  ? `All ${SPOTLIGHT.slots} slots are taken; book now and it starts ${shortDate(nextOpens)}.`
                  : `${slotsLeft} of ${SPOTLIGHT.slots} slots open.`}
              </>
            )}
          </p>
          {canBook && (
            checkout || boostCheckout ? (
              <div className="flex shrink-0 flex-wrap gap-2">
                {checkout && (
                  <Button asChild size="sm" variant={rec === "spotlight" ? "default" : "outline"}>
                    <TrackedLink event="spotlight_checkout_click" label={listing.host} href={checkout}>
                      Spotlight {SPOTLIGHT.price}
                    </TrackedLink>
                  </Button>
                )}
                {boostCheckout && (
                  <Button asChild size="sm" variant={rec === "boost" ? "default" : "outline"}>
                    <TrackedLink event="boost_checkout_click" label={listing.host} href={boostCheckout}>
                      Launch boost {LAUNCH_BOOST.price}
                    </TrackedLink>
                  </Button>
                )}
              </div>
            ) : (
              <Button asChild size="sm" variant="outline" className="shrink-0">
                <TrackedLink
                  event="spotlight_contact_click"
                  label={listing.host}
                  href={`mailto:${siteConfig.email.sponsors}?subject=${encodeURIComponent(`Spotlight: ${listing.host}`)}`}
                >
                  Request a Spotlight
                </TrackedLink>
              </Button>
            )
          )}
        </div>
      </div>

      {/* Verifying means adding the badge to your own site, which means leaving
          the submit page and shipping a change, so the panel has to be here
          too, or an owner who comes back can never finish. The host is in the
          URL and the badge check is server-side, so nothing is granted here. */}
      {!listing.ownerVerified && (
        <div id="verify" data-sticky-hide className="mt-6 scroll-mt-24">
          <VerifyListing host={listing.host} />
        </div>
      )}

      {/* Keep the visitor browsing: a full rail of related listings (same
          category first, then the rest of the directory). */}
      {related.length > 0 && (
        <section className="mt-12">
          <div className="mb-4 flex items-end justify-between gap-3">
            <h2 className="text-lg font-semibold tracking-tight">
              More {sameCategory.length > 0 && listing.category ? `in ${categoryLabel(listing.category)}` : "to explore"}
            </h2>
            <Link
              href={listing.category ? `/listed?category=${listing.category}` : "/listed"}
              className="shrink-0 text-sm font-medium text-primary hover:underline"
            >
              Browse all →
            </Link>
          </div>
          <ul className="grid gap-2.5 sm:gap-4 [grid-template-columns:repeat(auto-fill,minmax(230px,1fr))]">
            {related.map((l) => (
              <ListingCard key={l.host} listing={l} visits={visitsMap.get(l.host) ?? 0} standing={boardStandings.get(l.host)} surface="related" compact />
            ))}
          </ul>
        </section>
      )}

      {/* Room for the sticky Visit bar, so it never covers the last row. */}
      <div aria-hidden className="h-16" />
      <StickyVisit
        sentinelId="visit-top"
        href={listing.siteUrl}
        host={listing.host}
        rel={listing.ownerVerified ? "noopener" : "noopener nofollow"}
        name={listing.displayName}
        next={nextListing ? { href: `/listed/${nextListing.host}`, name: nextListing.displayName } : null}
      />
    </div>
  );
}
