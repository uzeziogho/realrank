import Link from "next/link";
import { TrackedLink } from "@/components/tracked-link";
import { ImpressionBeacon } from "@/components/impression-beacon";
import { BOARD_SPONSOR_CLICK, BOARD_SPONSOR_VIEW } from "@/lib/page-sponsor-terms";
import { SPONSOR } from "@/lib/sponsor";
import { ArrowUpRight, TrendingUp, TrendingDown, Minus, ChevronUp, ChevronDown, Sparkles, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Sparkline } from "@/components/sparkline";
import { SiteFavicon } from "@/components/site-favicon";
import { VisitLink } from "@/components/visit-link";
import { cn, formatCompact, formatGrowth, hostname, siteHref } from "@/lib/utils";
import { categoryLabel, type RankingView } from "@/lib/config";
import type { LeaderboardRow, RankedSite, SponsoredRow } from "@/lib/types";

export function Leaderboard({
  rows,
  view,
  foundingCutoff = null,
  mobileLimit,
  phoneInsert,
}: {
  rows: LeaderboardRow[];
  view: RankingView;
  /** Sites joined on/before this date show a Founder badge. */
  foundingCutoff?: string | null;
  /**
   * On phones, show only the first N rows (rows stack into tall cards there).
   * The rest stay in the HTML — crawlable, and visible from `sm` up.
   */
  mobileLimit?: number;
  /** Phones only: a block shown after the first `after` rows (e.g. the rank checker). */
  phoneInsert?: { after: number; node: React.ReactNode };
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      {/* Column header — hidden on mobile where rows stack.
          Ordered by importance: rank, identity, the ranking metric and its
          supporting clicks, then the trend. */}
      <div className="hidden grid-cols-[3.75rem_1fr_7rem_6.5rem_5rem] items-center gap-4 border-b border-border bg-muted/30 px-6 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground md:grid">
        <span>Rank</span>
        <span>Site</span>
        <span className="text-right">
          {view === "momentum" ? "Momentum" : "28-day clicks"}
        </span>
        <span className="text-right">
          {view === "momentum" ? "7-day clicks" : "Momentum"}
        </span>
        <span className="text-right">Trend</span>
      </div>

      <ol className="divide-y divide-border/70">
        {rows.map((row, i) => {
          const hideOnMobile = mobileLimit !== undefined && i >= mobileLimit;
          const item = row.kind === "organic" ? (
            <OrganicRowItem
              key={row.id}
              row={row}
              view={view}
              founding={foundingCutoff !== null && row.createdAt <= foundingCutoff}
              className={hideOnMobile ? "max-sm:hidden" : undefined}
            />
          ) : (
            <SponsoredRowItem key={row.id} row={row} className={hideOnMobile ? "max-sm:hidden" : undefined} />
          );
          if (!phoneInsert || i !== phoneInsert.after - 1 || i === rows.length - 1) return item;
          return [
            item,
            <li key="phone-insert" className="bg-muted/30 p-4 sm:hidden">
              {phoneInsert.node}
            </li>,
          ];
        })}
      </ol>
    </div>
  );
}

/** Medal tint for the podium; neutral for everyone else. Theme-aware. */
function rankChipClass(rank: number): string {
  if (rank === 1)
    return "bg-amber-400/15 text-amber-600 ring-1 ring-amber-400/40 dark:text-amber-300";
  if (rank === 2)
    return "bg-muted text-foreground ring-1 ring-border";
  if (rank === 3)
    return "bg-orange-500/12 text-orange-600 ring-1 ring-orange-500/30 dark:text-orange-300";
  return "";
}

function OrganicRowItem({
  row,
  view,
  founding = false,
  className,
}: {
  row: RankedSite;
  view: RankingView;
  founding?: boolean;
  className?: string;
}) {
  const primary =
    view === "momentum" ? formatCompact(row.clicks7d) : formatCompact(row.clicks28d);
  const primaryLabel = view === "momentum" ? "7d clicks" : "28d clicks";

  // Pending = no clicks in the current window. A site that has 28-day traffic but
  // none this week is "quiet this week"; one with no clicks at all is awaiting its
  // first data. Either way it's shown, not hidden, with a muted state and no rank.
  const pending = row.pending;
  // A brand-new site has never recorded a verified click; a site with 28-day
  // traffic but none this week is just quiet this week. Only the former gets the
  // encouraging "New / warming up" treatment so connecting never feels like a
  // dead end.
  const isNew = pending && row.clicks28d === 0;
  const pendingLabel =
    view === "momentum" && row.clicks28d > 0 ? "No clicks this week" : "No clicks yet";
  const podium = !pending && row.rank <= 3;

  return (
    <li
      className={cn(
        "group relative grid grid-cols-[3rem_1fr] items-center gap-4 px-4 py-4 transition-colors hover:bg-accent/40 md:grid-cols-[3.75rem_1fr_7rem_6.5rem_5rem] md:px-6 md:py-4",
        pending && "bg-muted/20",
        className,
      )}
    >
      {/* Podium accent bar on the left edge */}
      {podium && (
        <span
          aria-hidden
          className={cn(
            "absolute inset-y-0 left-0 w-0.5",
            row.rank === 1 && "bg-amber-400/70",
            row.rank === 2 && "bg-muted-foreground/40",
            row.rank === 3 && "bg-orange-500/60",
          )}
        />
      )}

      {/* The row-wide hover highlight promises the whole row is clickable, so
          this overlay makes good on it — without it, every click outside the
          site name lands on nothing (Clarity logged these as dead clicks).
          Hidden from the a11y tree and the tab order: the site-name link below
          is the real, focusable one, and the controls that sit above this
          overlay are raised with `relative z-10`. */}
      <Link
        href={`/site/${hostname(row.siteUrl).toLowerCase()}`}
        aria-hidden
        tabIndex={-1}
        className="absolute inset-0 z-0"
      />

      {/* Rank + movement */}
      <div className="flex flex-col items-center gap-1">
        {pending ? (
          isNew ? (
            <span
              className="text-xs font-semibold uppercase tracking-wide text-primary"
              title="Verified and connected — your first momentum ranking lands within about 7 days"
            >
              New
            </span>
          ) : (
            <span
              className="text-lg font-semibold text-muted-foreground/50"
              title="No clicks in this window yet"
            >
              —
            </span>
          )
        ) : (
          <>
            <span
              className={cn(
                "flex size-9 items-center justify-center rounded-xl tabular-nums font-bold",
                podium
                  ? `text-lg ${rankChipClass(row.rank)}`
                  : "text-base text-muted-foreground",
              )}
            >
              {row.rank}
            </span>
            <RankDelta delta={row.rankDelta} />
          </>
        )}
      </div>

      {/* Site identity */}
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {/* Favicon + name + visit link stay together and truncate as a unit,
              so the badges below can't crush the name down to one letter. */}
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border/70 bg-background">
              <SiteFavicon url={row.siteUrl} name={row.displayName} />
            </span>
            <Link
              href={`/site/${hostname(row.siteUrl).toLowerCase()}`}
              className="relative z-10 truncate text-base font-semibold text-foreground hover:underline"
            >
              {row.displayName}
            </Link>
            {/* A visible Visit button on every row (it used to be a hover-only
                arrow, so the board barely sent anyone out). Straight at the
                destination, no /visit redirect hop: the hop got flagged as a
                302 + spam by SEO crawlers; VisitLink's beacons count the click. */}
            <VisitLink
              href={siteHref(row.siteUrl)}
              host={hostname(row.siteUrl).toLowerCase()}
              rel="noopener nofollow"
              surface="leaderboard"
              aria-label={`Visit ${row.displayName}`}
              className="relative z-10 inline-flex shrink-0 items-center gap-0.5 rounded-md border border-input bg-background px-1.5 py-0.5 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-accent"
            >
              Visit <ArrowUpRight className="size-3" />
            </VisitLink>
          </div>
          {pending && (
            <span
              title="This site has connected but has no verified clicks in this window yet."
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground"
            >
              <Clock className="size-3" /> {pendingLabel}
            </span>
          )}
          {founding && (
            <span
              title="Founding member — one of the first sites on RealRank"
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary"
            >
              <Sparkles className="size-3" /> Founder
            </span>
          )}
          {row.category && (
            <Badge variant="outline" className="hidden shrink-0 sm:inline-flex">
              {categoryLabel(row.category)}
            </Badge>
          )}
        </div>
        <p className="mt-0.5 truncate text-sm text-muted-foreground">
          <span className="text-muted-foreground/70">{hostname(row.siteUrl)}</span>
          {row.description ? <span className="mx-1.5">·</span> : null}
          {row.description}
        </p>
        {/* Mobile metrics */}
        <div className="mt-2.5 flex items-center gap-3 md:hidden">
          {pending ? (
            <span className="text-sm text-muted-foreground">
              {isNew ? "Verified · first ranking in ~7 days" : pendingLabel}
            </span>
          ) : (
            <>
              <GrowthPill ratio={row.growthRate} />
              <span className="text-sm tabular-nums text-muted-foreground">
                {primary} <span className="text-xs">{primaryLabel}</span>
              </span>
              <Sparkline data={row.spark} width={56} height={18} className="ml-auto" />
            </>
          )}
        </div>
      </div>

      {/* Primary metric column (desktop) — the metric the board is ranked by */}
      <div className="hidden flex-col items-end md:flex">
        {pending ? (
          isNew ? (
            <span
              className="text-xs font-medium text-primary"
              title="Your first momentum ranking lands within about 7 days"
            >
              ~7 days
            </span>
          ) : (
            <span className="text-sm text-muted-foreground/50 tabular-nums">—</span>
          )
        ) : view === "momentum" ? (
          <>
            <span className="text-xl font-bold tabular-nums text-foreground">
              {row.momentumScore.toFixed(0)}
            </span>
            <GrowthPill ratio={row.growthRate} />
          </>
        ) : (
          <span className="text-xl font-bold tabular-nums text-foreground">
            {formatCompact(row.clicks28d)}
          </span>
        )}
      </div>

      {/* Secondary metric column (desktop) */}
      <div className="hidden flex-col items-end md:flex">
        {pending ? (
          <span className="text-sm text-muted-foreground/50 tabular-nums">—</span>
        ) : view === "momentum" ? (
          <span className="text-lg font-semibold tabular-nums text-muted-foreground">
            {formatCompact(row.clicks7d)}
          </span>
        ) : (
          <>
            <span className="text-xl font-bold tabular-nums text-foreground">
              {row.momentumScore.toFixed(0)}
            </span>
            <GrowthPill ratio={row.growthRate} />
          </>
        )}
      </div>

      {/* Trend sparkline (desktop) */}
      <div className="hidden items-center justify-end md:flex">
        {pending ? (
          <span className="text-sm text-muted-foreground/50">—</span>
        ) : (
          <Sparkline data={row.spark} />
        )}
      </div>
    </li>
  );
}

function SponsoredRowItem({ row, className }: { row: SponsoredRow; className?: string }) {
  if (row.placeholder) return <OpenSlotRow className={className} />;
  return (
    <li className={cn("grid grid-cols-[3rem_1fr] items-center gap-4 bg-amber-500/[0.06] px-4 py-4 md:grid-cols-[3.75rem_1fr_7rem_6.5rem_5rem] md:px-6", className)}>
      <div className="flex items-center justify-center">
        <span className="rounded-md border border-amber-500/30 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-500/80">
          Ad
        </span>
      </div>
      <ImpressionBeacon event={BOARD_SPONSOR_VIEW} label={row.id} />
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <TrackedLink
            event={BOARD_SPONSOR_CLICK}
            label={row.id}
            href={row.siteUrl}
            target="_blank"
            rel="noopener nofollow sponsored"
            className="truncate text-base font-semibold text-foreground hover:underline"
          >
            {row.displayName}
          </TrackedLink>
          <Badge variant="sponsored" className="shrink-0">
            Sponsored
          </Badge>
        </div>
        <p className="truncate text-sm text-muted-foreground">{row.description}</p>
      </div>
      <div className="col-span-2 md:col-span-3 md:col-start-3 md:flex md:items-center md:justify-end">
        <TrackedLink
          event={BOARD_SPONSOR_CLICK}
          label={row.id}
          href={row.siteUrl}
          target="_blank"
          rel="noopener nofollow sponsored"
          className="mt-2 inline-flex items-center gap-1 rounded-md border border-amber-500/30 px-3 py-1.5 text-sm font-medium text-amber-400 hover:bg-amber-500/10 md:mt-0"
        >
          {row.ctaLabel ?? "Learn more"}
          <ArrowUpRight className="size-3.5" />
        </TrackedLink>
      </div>
    </li>
  );
}

/** An unsold sponsor position: labelled, quiet, and one click from buying it. */
function OpenSlotRow({ className }: { className?: string }) {
  return (
    <li
      className={cn(
        "grid grid-cols-[3rem_1fr] items-center gap-4 border-y border-dashed border-amber-500/30 bg-amber-500/[0.03] px-4 py-3.5 md:grid-cols-[3.75rem_1fr_auto] md:px-6",
        className,
      )}
    >
      <div className="flex items-center justify-center">
        <span className="rounded-md border border-dashed border-amber-500/40 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-500/80">
          Ad
        </span>
      </div>
      <div className="min-w-0">
        <p className="font-semibold text-foreground">Your site here</p>
        <p className="text-sm text-muted-foreground">
          This sponsored row is open — seen by everyone checking the board. {SPONSOR.price}/{SPONSOR.cadence}, labelled,
          never changes rankings.
        </p>
      </div>
      <div className="col-span-2 md:col-span-1">
        <TrackedLink
          href="/sponsor"
          event="sponsor_click"
          label="board_open_slot"
          className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 px-3 py-1.5 text-sm font-medium text-amber-600 hover:bg-amber-500/10 dark:text-amber-400"
        >
          Sponsor this slot
          <ArrowUpRight className="size-3.5" />
        </TrackedLink>
      </div>
    </li>
  );
}

function RankDelta({ delta }: { delta: number | null }) {
  if (delta === null) {
    return (
      <span className="text-[10px] font-semibold uppercase tracking-wide text-primary">
        New
      </span>
    );
  }
  if (delta === 0) {
    return <span className="text-[10px] text-muted-foreground">—</span>;
  }
  const up = delta > 0;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 text-[10px] font-medium tabular-nums",
        up ? "text-success" : "text-danger",
      )}
      title={`${up ? "Up" : "Down"} ${Math.abs(delta)} since last refresh`}
    >
      {up ? <ChevronUp className="size-3" /> : <ChevronDown className="size-3" />}
      {Math.abs(delta)}
    </span>
  );
}

function GrowthPill({ ratio }: { ratio: number }) {
  const positive = ratio > 0.005;
  const negative = ratio < -0.005;
  const Icon = positive ? TrendingUp : negative ? TrendingDown : Minus;
  const why = `${formatGrowth(ratio)} organic clicks: last 7 days vs the 3 weeks before (daily average)`;
  return (
    <span
      title={why}
      aria-label={why}
      className={cn(
        "inline-flex items-center gap-1 text-sm font-medium tabular-nums",
        positive && "text-success",
        negative && "text-danger",
        !positive && !negative && "text-muted-foreground",
      )}
    >
      <Icon className="size-3.5" />
      {formatGrowth(ratio)}
    </span>
  );
}
