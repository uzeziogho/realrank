import Link from "next/link";
import { BadgeCheck, ArrowUpRight, MousePointerClick, TrendingUp } from "lucide-react";
import { SitePreview } from "@/components/site-preview";
import { isNewListing } from "@/lib/listing-dates";
import { SiteFavicon } from "@/components/site-favicon";
import { VisitLink, type OutboundSurface } from "@/components/visit-link";
import { categoryLabel, VISITS_FLOOR } from "@/lib/config";
import { formatCompact, cn } from "@/lib/utils";
import type { Listing } from "@/lib/listed";
import { formatGrowth, type Standing } from "@/lib/standings";
import { ImpressionBeacon } from "@/components/impression-beacon";

/**
 * A single directory listing ($0 tier). A browse-and-click card: a preview
 * image (the site's og:image), then name, tagline and a prominent "Visit"
 * button that goes straight to the site so a visitor is one click from the
 * product. The whole card also links to the listing's own profile. Deliberately
 * NOT a ranked row — no rank number, no momentum score. Shared by the /listed
 * directory, the homepage's "Trending this week" and "New today", launches and alternatives.
 * Outbound links are nofollow until the owner proves ownership (the badge).
 *
 * `visits` is the all-time click-throughs this listing sent to the site — the
 * one piece of value a free listing can prove — shown only at or above
 * VISITS_FLOOR; below that the number says nothing.
 *
 * `standing`, for a listing also verified on the momentum board, adds a
 * "#12 · +38%" chip linking to its verified profile. `compact` turns the card
 * into a short row on phones (no preview image) so a long list scrolls fast.
 */
export function ListingCard({
  listing,
  visits,
  priority = false,
  sponsored = false,
  standing = null,
  compact = false,
  surface = "listing_card",
  className,
}: {
  standing?: Standing | null;
  /** Short row layout below the sm breakpoint (directory lists). */
  compact?: boolean;
  /** Where the card sits, for outbound-click reporting (e.g. "related" on a listing page). */
  surface?: OutboundSurface;
  listing: Listing;
  /** Extra classes on the card's <li> (e.g. hide extra cards on phones). */
  className?: string;
  visits?: number;
  /** First cards on a page: eager, high-priority preview (likely the mobile LCP). */
  priority?: boolean;
  /**
   * Paid Spotlight placement: labelled "Sponsored" on the card and the outbound
   * link carries rel="sponsored" — money buys visibility, never a followed link.
   */
  sponsored?: boolean;
}) {
  const showVisits = typeof visits === "number" && visits >= VISITS_FLOOR;
  return (
    <li
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-primary/40",
        className,
      )}
    >
      {/* The whole card links to the profile; the real links sit above on z-10,
          and the focusable name link is the keyboard target. A paid Spotlight
          card opens the site itself (counted, rel="sponsored"): the buyer paid
          for visitors, so a tap anywhere on the card should send one. */}
      {sponsored ? (
        <>
          <VisitLink
            href={listing.siteUrl}
            host={listing.host}
            rel="noopener sponsored"
            surface="spotlight"
            aria-hidden
            tabIndex={-1}
            className="absolute inset-0 z-0"
          >
            <span className="sr-only">Visit {listing.displayName}</span>
          </VisitLink>
          <ImpressionBeacon event="spotlight_view" label={listing.host} />
        </>
      ) : (
        <Link href={`/listed/${listing.host}`} aria-hidden tabIndex={-1} className="absolute inset-0 z-0" />
      )}

      {/* Decorative: taps on the image fall through to the card link. */}
      <SitePreview
        siteUrl={listing.siteUrl}
        host={listing.host}
        name={listing.displayName}
        className={cn("pointer-events-none aspect-[16/9] border-b border-border", compact && "hidden sm:block")}
        priority={priority}
      />
      {sponsored ? (
        <span
          className={cn(
            "absolute left-2 top-2 z-10 rounded-full bg-background/90 px-2 py-0.5 text-[11px] font-medium text-muted-foreground shadow-sm backdrop-blur",
            compact && "hidden sm:inline",
          )}
        >
          Sponsored
        </span>
      ) : (
        isNewListing(listing.createdAt) && (
          <span
            className={cn(
              "absolute left-2 top-2 z-10 rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground shadow-sm",
              compact && "hidden sm:inline",
            )}
          >
            New
          </span>
        )
      )}

      <div className={cn("flex flex-1 flex-col gap-2 p-4", compact && "gap-1.5 p-3 sm:gap-2 sm:p-4")}>
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border/70 bg-background">
            <SiteFavicon url={listing.siteUrl} name={listing.displayName} size={30} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <Link
                href={`/listed/${listing.host}`}
                className="relative z-10 truncate font-semibold hover:underline"
              >
                {listing.displayName}
              </Link>
              {listing.ownerVerified && (
                <BadgeCheck className="size-4 shrink-0 text-primary" aria-label="Owner-verified" />
              )}
              {compact && (sponsored || isNewListing(listing.createdAt)) && (
                <span
                  className={cn(
                    "shrink-0 rounded-full px-1.5 py-px text-[10px] font-semibold sm:hidden",
                    sponsored ? "border border-border text-muted-foreground" : "bg-primary text-primary-foreground",
                  )}
                >
                  {sponsored ? "Sponsored" : "New"}
                </span>
              )}
            </div>
            <span className="block truncate text-xs text-muted-foreground/70">{listing.host}</span>
          </div>
          {standing && (
            <Link
              href={`/site/${listing.host}`}
              title={`#${standing.rank} on the verified leaderboard, ${formatGrowth(standing.growthRate)} growth this week`}
              className="relative z-10 inline-flex shrink-0 items-center gap-1 rounded-full border border-primary/40 bg-primary/[0.06] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-primary hover:bg-primary/10"
            >
              <TrendingUp className="size-3" />#{standing.rank} · {formatGrowth(standing.growthRate)}
            </Link>
          )}
        </div>

        {listing.tagline && (
          <p className={cn("line-clamp-2 text-sm text-muted-foreground", compact && "line-clamp-1 sm:line-clamp-2")}>
            {listing.tagline}
          </p>
        )}

        <div className="mt-auto flex items-center gap-2 pt-1 text-xs text-muted-foreground">
          {listing.category && (
            <Link
              href={`/listed?category=${listing.category}`}
              className="relative z-10 shrink-0 rounded-full border border-border px-2 py-0.5 hover:text-foreground"
            >
              {categoryLabel(listing.category)}
            </Link>
          )}
          {showVisits && (
            <span
              title={`${visits} visits sent to ${listing.host} from RealRank`}
              className="inline-flex shrink-0 items-center gap-1 tabular-nums"
            >
              <MousePointerClick className="size-3" /> {formatCompact(visits)} visits
            </span>
          )}
          <VisitLink
            href={listing.siteUrl}
            host={listing.host}
            surface={sponsored ? "spotlight" : surface}
            rel={sponsored ? "noopener sponsored" : listing.ownerVerified ? "noopener" : "noopener nofollow"}
            className="relative z-10 ml-auto inline-flex shrink-0 items-center gap-1 rounded-md border border-input px-2.5 py-1 font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-accent"
            aria-label={`Visit ${listing.displayName}`}
          >
            Visit <ArrowUpRight className="size-3.5" />
          </VisitLink>
        </div>
      </div>
    </li>
  );
}
