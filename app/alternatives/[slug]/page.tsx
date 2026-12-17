import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, ShieldCheck, GitCompare } from "lucide-react";
import { VisitLink } from "@/components/visit-link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ConnectCTA } from "@/components/connect-cta";
import { SiteFavicon } from "@/components/site-favicon";
import { getSiteProfileBySlug, getAllSiteSlugs, siteSlug } from "@/lib/site";
import { getLeaderboardData } from "@/lib/data";
import { siteConfig, categoryLabel } from "@/lib/config";
import { cn, formatCompact, formatGrowth, hostname, siteHref } from "@/lib/utils";
import type { RankedSite } from "@/lib/types";
import { MIN_ALTERNATIVES } from "@/lib/indexing";
import { GetOnBoard } from "@/components/get-on-board";

/**
 * Ranked same-category peers, minus the site itself. An uncategorised site has
 * none: "every other site on the board" isn't a comparison (lib/indexing.ts
 * alternativeCounts mirrors this for the sitemap).
 */
async function getAlternatives(target: RankedSite): Promise<RankedSite[]> {
  if (!target.category) return [];
  const targetHost = hostname(target.siteUrl).toLowerCase();
  const data = await getLeaderboardData("momentum", {
    category: target.category,
  });
  return data.organic.filter((s) => !s.pending && hostname(s.siteUrl).toLowerCase() !== targetHost);
}

/** "3.2× the clicks", "41% of the clicks" — a peer's 28-day clicks against the target's. */
function relativeClicks(peer: number, target: number): string | null {
  if (target <= 0) return null;
  const r = peer / target;
  if (r >= 1.05) return `${r >= 10 ? Math.round(r) : r.toFixed(1)}× the clicks`;
  if (r > 0.95) return "about the same clicks";
  return `${Math.max(1, Math.round(r * 100))}% of the clicks`;
}

export const revalidate = 3600;

type Params = Promise<{ slug: string }>;

export async function generateStaticParams() {
  const slugs = await getAllSiteSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const profile = await getSiteProfileBySlug(slug);
  if (!profile) return { title: "Alternatives" };
  const name = profile.site.displayName;
  const label = profile.site.category ? categoryLabel(profile.site.category) : "";
  const peers = await getAlternatives(profile.site);
  const shown = Math.min(peers.length, 12);
  const title = `${name} alternatives: ${shown} ${label ? label + " " : ""}${shown === 1 ? "site" : "sites"} compared by verified traffic`;
  // With fewer than MIN_ALTERNATIVES peers it isn't a real comparison — render
  // it, but keep it out of the index (the sitemap uses the same bar).
  const thin = peers.length < MIN_ALTERNATIVES;
  return {
    title,
    description: `${shown} ${label ? label + " " : ""}${shown === 1 ? "site" : "sites"} on ${siteConfig.name} compared with ${name} on verified Google Search Console clicks and growth: real organic traffic, not estimates.`,
    alternates: {
      canonical: `/alternatives/${siteSlug(profile.site.siteUrl)}`,
    },
    openGraph: {
      title,
      url: `${siteConfig.url}/alternatives/${siteSlug(profile.site.siteUrl)}`,
    },
    ...(thin ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function AlternativesPage({ params }: { params: Params }) {
  const { slug } = await params;
  const profile = await getSiteProfileBySlug(slug);
  if (!profile) notFound();

  const target = profile.site;
  const targetHost = hostname(target.siteUrl).toLowerCase();
  const label = target.category ? categoryLabel(target.category) : null;

  // Peers = same-category ranked sites, minus the target itself.
  const alternatives = (await getAlternatives(target)).slice(0, 12);
  const targetClicks = target.pending ? 0 : target.clicks28d;
  const bigger = alternatives.filter((s) => s.clicks28d > targetClicks).length;
  const growingFaster = alternatives.filter((s) => s.growthRate > target.growthRate).length;

  return (
    <div className="container max-w-3xl py-12">
      <Breadcrumbs
        items={[
          { name: "Home", href: "/" },
          { name: "Leaderboard", href: "/leaderboard" },
          { name: target.displayName, href: `/site/${targetHost}` },
          { name: "Alternatives" },
        ]}
      />

      <h1 className="mt-4 text-balance text-4xl font-bold tracking-tight">
        {target.displayName} alternatives, compared by verified traffic
      </h1>
      <p className="mt-3 max-w-2xl text-lg text-muted-foreground">
        {label ? `${label} sites` : "Sites"} that connected Google Search Console, set side by side with{" "}
        {target.displayName}: <strong className="text-foreground">real</strong> organic clicks and growth, not
        third-party estimates. Updated daily.
      </p>

      {alternatives.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-border bg-card/50 p-10 text-center text-sm text-muted-foreground">
          {label
            ? `No other verified ${label} sites to compare with yet.`
            : `${target.displayName} has no category yet, so there's nothing like-for-like to compare it with.`}{" "}
          <Link href="/login" className="text-primary hover:underline">
            Connect yours to be the first.
          </Link>
        </div>
      ) : (
        <>
          {targetClicks > 0 && (
            <p className="mt-6 text-sm text-muted-foreground">
              Of the {alternatives.length} {label ? label + " " : ""}sites below,{" "}
              <strong className="text-foreground">{bigger}</strong> got more Google clicks than {target.displayName} in
              the last 28 days and <strong className="text-foreground">{growingFaster}</strong> are growing faster.
            </p>
          )}
          <ol className="mt-6 space-y-3">
            <AlternativeRow site={target} targetHost={targetHost} targetClicks={targetClicks} reference />
            {alternatives.map((s, i) => (
              <AlternativeRow key={s.id} rank={i + 1} site={s} targetHost={targetHost} targetClicks={targetClicks} />
            ))}
          </ol>
          <p className="mt-3 text-xs text-muted-foreground">
            Order: verified momentum (last 7 days of clicks against the prior 21). Same category on {siteConfig.name},
            not necessarily a feature-for-feature match.
          </p>
        </>
      )}

      {/* Methodology + FAQ — unique, indexable content per target site */}
      <section className="mt-12 space-y-4">
        <h2 className="text-xl font-semibold tracking-tight">How this comparison works</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          These are the other {label ? label + " " : ""}sites on {siteConfig.name} that connected Google
          Search Console. They share a category with {target.displayName}; they aren&apos;t necessarily direct
          competitors, so check what each one does before you switch. They&apos;re ordered by{" "}
          <strong className="text-foreground">verified organic momentum</strong>: real Google Search Console clicks over
          the last 7 days measured against the prior 21, refreshed daily. Nothing here is a third-party estimate from a
          tool like SimilarWeb or Ahrefs, and no site can pay to move up. If a site appears above {target.displayName},
          it is because its measured, growing organic traffic earned the spot. You can read how the underlying score is
          built on the{" "}
          <Link href="/momentum-score" className="text-primary hover:underline">
            momentum calculator
          </Link>
          , or see why verified clicks beat estimates in{" "}
          <Link href="/is-my-traffic-real" className="text-primary hover:underline">
            is my traffic real
          </Link>
          .
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-border bg-card p-5">
            <h3 className="text-sm font-semibold">Why compare on traffic instead of features?</h3>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Feature lists are easy to write and impossible to verify. Organic traffic is the market voting with
              clicks, and Search Console makes that number checkable. A{" "}
              {label ? label + " tool" : "product"} that is genuinely winning attention will show it here.
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-5">
            <h3 className="text-sm font-semibold">How is a {target.displayName} alternative added?</h3>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Any site can{" "}
              <Link href="/login" className="text-primary hover:underline">
                connect Search Console
              </Link>{" "}
              (read-only) and publish its verified clicks. Once live, it is ranked against {target.displayName} and
              every other {label ? label + " " : ""}
              site automatically.
            </p>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          Prefer the full picture? See the{" "}
          <Link href="/leaderboard" className="text-primary hover:underline">
            complete verified leaderboard
          </Link>
          , this week&apos;s{" "}
          <Link href="/movers" className="text-primary hover:underline">
            biggest movers
          </Link>
          , or the{" "}
          <Link href="/underdogs" className="text-primary hover:underline">
            underdogs punching above their domain rating
          </Link>
          .
        </p>
      </section>

      {/* Conversion band */}
      <div className="mt-12 flex flex-col items-center gap-3 rounded-2xl border border-border bg-card p-8 text-center">
        <ShieldCheck className="size-6 text-primary" />
        <h2 className="text-xl font-semibold tracking-tight">
          Building a {label ? label + " tool" : "product"}? Prove it&apos;s growing.
        </h2>
        <p className="max-w-md text-sm text-muted-foreground">
          Connect Google Search Console and let verified momentum, not marketing budgets, decide where you rank against{" "}
          {target.displayName} and the rest.
        </p>
        <ConnectCTA label="Claim my verified spot" source="alternatives" className="mt-1" />
      </div>

      <GetOnBoard
        source="alternatives"
        title="Building an alternative?"
        body="Get it in front of people comparing tools: list it free, or connect Search Console for a verified rank on this page."
        className="mt-12"
      />
    </div>
  );
}

function AlternativeRow({
  rank,
  site,
  targetHost,
  targetClicks,
  reference = false,
}: {
  rank?: number;
  site: RankedSite;
  targetHost: string;
  targetClicks: number;
  /** The site being compared against, shown first for scale. */
  reference?: boolean;
}) {
  const host = hostname(site.siteUrl).toLowerCase();
  const positive = site.growthRate > 0.005;
  const negative = site.growthRate < -0.005;
  const pair = [targetHost, host].sort().join("-vs-");
  const relative = reference || site.pending ? null : relativeClicks(site.clicks28d, targetClicks);
  return (
    <li
      className={cn(
        "flex items-center gap-4 rounded-xl border px-4 py-3",
        reference ? "border-primary/40 bg-primary/5" : "border-border bg-card",
      )}
    >
      <span className="w-6 shrink-0 text-center text-lg font-semibold tabular-nums text-muted-foreground">
        {reference ? "·" : rank}
      </span>
      <SiteFavicon url={site.siteUrl} name={site.displayName} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <Link href={`/site/${host}`} className="truncate font-semibold hover:underline">
            {site.displayName}
          </Link>
          <VisitLink
            href={siteHref(site.siteUrl)}
            host={hostname(site.siteUrl)}
            rel="noopener nofollow"
            surface="alternatives"
            aria-label={`Visit ${site.displayName}`}
            className="shrink-0 text-muted-foreground"
          >
            <ArrowUpRight className="size-3.5" />
          </VisitLink>
        </div>
        <p className="truncate text-xs text-muted-foreground">
          {reference ? "The site you're comparing" : (relative ?? hostname(site.siteUrl))}
        </p>
      </div>
      <div className="text-right">
        <div className="text-sm font-semibold tabular-nums">{site.pending ? "–" : formatCompact(site.clicks28d)}</div>
        <div className="text-xs text-muted-foreground">28d clicks</div>
      </div>
      <span
        className={cn(
          "w-16 shrink-0 text-right text-sm font-medium tabular-nums",
          positive && "text-success",
          negative && "text-danger",
          !positive && !negative && "text-muted-foreground",
        )}
      >
        {site.pending ? "–" : formatGrowth(site.growthRate)}
      </span>
      {reference ? (
        <span className="hidden w-[46px] shrink-0 sm:block" />
      ) : (
        <Link
          href={`/compare/${pair}`}
          className="hidden shrink-0 items-center gap-1 rounded-md border border-border px-2 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
        >
          <GitCompare className="size-3" /> vs
        </Link>
      )}
    </li>
  );
}
