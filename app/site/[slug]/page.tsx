import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, TrendingUp, BarChart3, ArrowUpRight, Sparkles } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { buttonVariants } from "@/components/ui/button";
import { VisitLink } from "@/components/visit-link";
import { StickyVisit } from "@/components/sticky-visit";
import { Badge } from "@/components/ui/badge";
import { BadgeEmbed } from "@/components/badge-embed";
import { ShareRank } from "@/components/share-rank";
import { MomentumTimeline } from "@/components/momentum-timeline";
import { SiteFavicon } from "@/components/site-favicon";
import { getSiteProfileBySlug, siteSlug } from "@/lib/site";
import { SoftwareApplicationJsonLd } from "@/components/json-ld";
import { siteConfig, categoryLabel, VISITS_FLOOR } from "@/lib/config";
import { VisitsChain } from "@/components/visits-chain";
import { getOutboundClicks } from "@/lib/data";
import { cn, formatCompact, formatGrowth, hostname, siteHref, timeAgo } from "@/lib/utils";
import { GetOnBoard } from "@/components/get-on-board";

export const revalidate = 3600;

// Render on first visit, then serve from cache (hourly refresh). Without this,
// a dynamic [slug] route renders on every request.
export async function generateStaticParams() {
  return [];
}

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const profile = await getSiteProfileBySlug(slug);
  if (!profile) return { title: "Site not found" };

  const { site } = profile;
  const title = `${site.displayName} — #${site.rank} on ${siteConfig.name}`;
  const description = `${site.displayName} ranks #${site.rank} of ${profile.totalSites} by organic momentum (${formatGrowth(site.growthRate)}) on ${siteConfig.name}.`;
  return {
    title,
    description,
    alternates: { canonical: `/site/${siteSlug(site.siteUrl)}` },
    openGraph: { title, description, url: `${siteConfig.url}/site/${siteSlug(site.siteUrl)}` },
  };
}

export default async function SiteProfilePage({ params }: { params: Params }) {
  const { slug } = await params;
  const profile = await getSiteProfileBySlug(slug);
  if (!profile) notFound();

  const { site, volumeRank, totalSites, lastUpdated, history, usingDummyData, rival, founding } = profile;
  const slugValue = siteSlug(site.siteUrl);
  // Visits RealRank has sent this site (all time), shown once it's worth showing:
  // the reason owners share their badge, and proof for visitors that people click through.
  const host = hostname(site.siteUrl).toLowerCase();
  const visitsSent = (await getOutboundClicks().catch(() => new Map<string, number>())).get(host) ?? 0;

  // "Why it's rising", in plain numbers: this week's organic clicks against the
  // weekly average of the 3 weeks before (the same comparison momentum uses).
  const priorWeekly = Math.round(Math.max(0, site.clicks28d - site.clicks7d) / 3);
  const whyLine =
    site.clicks7d > 0 && priorWeekly > 0 && Math.abs(site.growthRate) >= 0.01
      ? `${site.growthRate >= 0 ? "Rising" : "Cooling"}: ${formatCompact(site.clicks7d)} organic clicks this week vs a ${formatCompact(priorWeekly)}/week average over the 3 weeks before (${formatGrowth(site.growthRate)}).`
      : null;
  const profileUrl = `${siteConfig.url}/site/${slugValue}`;
  const badgeUrl = `${siteConfig.url}/api/badge/${slugValue}.svg`;
  const embedUrl = `${siteConfig.url}/api/embed/${slugValue}`;

  // Verified-flavored share copy — the ranking as proof, not hype. Include the
  // week's climb when this site is a mover.
  const climbLine =
    site.rankDelta && site.rankDelta > 0 ? ` (up ${site.rankDelta} spots this week)` : "";
  const shareText = `📈 ${site.displayName} is #${site.rank} of ${profile.totalSites} on ${siteConfig.name} by verified organic momentum${climbLine} — ${formatGrowth(site.growthRate)} growth, straight from Google Search Console (not estimates).`;
  const shareCaption = `${shareText}\n\n${profileUrl}`;
  const xUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(profileUrl)}`;
  const liUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(profileUrl)}`;
  const cardImageUrl = `/site/${slugValue}/opengraph-image`;

  return (
    <div className="container max-w-3xl py-12">
      <SoftwareApplicationJsonLd
        name={site.displayName}
        description={site.description}
        siteUrl={site.siteUrl}
        profileUrl={`${siteConfig.url}/site/${slugValue}`}
        category={site.category}
      />
      <Breadcrumbs
        items={[
          { name: "Home", href: "/" },
          { name: "Leaderboard", href: "/leaderboard" },
          { name: site.displayName },
        ]}
      />

      {/* Header */}
      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <SiteFavicon url={site.siteUrl} name={site.displayName} size={28} />
            <h1 className="text-3xl font-bold tracking-tight">{site.displayName}</h1>
            {founding && (
              <span
                title="Founding member — one of the first sites on RealRank"
                className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary"
              >
                <Sparkles className="size-3.5" /> Founder
              </span>
            )}
            {site.category && <Badge variant="outline">{categoryLabel(site.category)}</Badge>}
          </div>
          <p className="mt-1 text-muted-foreground">{hostname(site.siteUrl)}</p>
          {site.description && <p className="mt-2 text-sm text-muted-foreground">{site.description}</p>}
          {whyLine && (
            <p className={cn("mt-2 text-sm font-medium", site.growthRate >= 0 ? "text-success" : "text-danger")}>{whyLine}</p>
          )}
        </div>
        {/* Followed on purpose: every profile here is a site whose owner proved it
            with Search Console, so the link is earned, never bought. Tracked and
            tagged ?ref=realrank.lol like every other outbound link, so the visit
            counts toward "visits sent" and shows up in the owner's analytics. */}
        <span id="visit-top" className="shrink-0">
          <VisitLink
            href={siteHref(site.siteUrl)}
            host={hostname(site.siteUrl).toLowerCase()}
            rel="noopener"
            surface="site_profile"
            className={buttonVariants()}
          >
            Visit site <ExternalLink className="size-4" />
          </VisitLink>
        </span>
      </div>

      {/* Rank cards */}
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <RankCard
          icon={<TrendingUp className="size-4" />}
          label="Momentum rank"
          rank={site.rank}
          total={totalSites}
          sub={`${formatGrowth(site.growthRate)} clicks, 7 days vs the 3 weeks before`}
          subTone={site.growthRate >= 0 ? "up" : "down"}
        />
        <RankCard
          icon={<BarChart3 className="size-4" />}
          label="Volume rank"
          rank={volumeRank}
          total={totalSites}
          sub={`${formatCompact(site.clicks28d)} clicks / 28d`}
        />
      </div>

      {/* The traffic RealRank has sent this site, as the attribution chain
          (only above VISITS_FLOOR, where the number means something). */}
      {visitsSent >= VISITS_FLOOR && (
        <div className="mt-4">
          <VisitsChain siteUrl={site.siteUrl} host={host} visits={visitsSent} variant="board" />
        </div>
      )}

      {/* Head-to-head compare CTA */}
      {rival && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-5 py-3 text-sm">
          <span className="text-muted-foreground">
            How does {site.displayName} stack up against{" "}
            <span className="text-foreground">{rival.displayName}</span> (#{rival.rank})?
          </span>
          <span className="inline-flex items-center gap-3">
            <Link
              href={`/compare/${slugValue}-vs-${rival.slug}`}
              className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
            >
              Compare <ArrowUpRight className="size-3.5" />
            </Link>
            <Link
              href={`/alternatives/${slugValue}`}
              className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
            >
              Alternatives <ArrowUpRight className="size-3.5" />
            </Link>
          </span>
        </div>
      )}

      {/* Metrics */}
      <div className="mt-4 grid grid-cols-2 gap-4 rounded-xl border border-border bg-card p-6 sm:grid-cols-3">
        <Metric label="7-day clicks" value={formatCompact(site.clicks7d)} />
        <Metric label="28-day clicks" value={formatCompact(site.clicks28d)} />
        <Metric label="Momentum score" value={site.momentumScore.toFixed(0)} />
      </div>

      {/* Momentum timeline */}
      <section className="mt-8">
        <MomentumTimeline history={history} preview={usingDummyData} />
      </section>

      {/* Share your rank — turn the ranking into a post */}
      <section id="share" data-sticky-hide className="mt-8 scroll-mt-20">
        <h2 className="text-lg font-semibold">Share your rank</h2>
        <p className="mb-4 mt-1 text-sm text-muted-foreground">
          Your verified card, ready to post — attach the image, or paste the caption.
        </p>
        <ShareRank
          cardImageUrl={cardImageUrl}
          fileName={`${slugValue}-realrank.png`}
          caption={shareCaption}
          xUrl={xUrl}
          linkedInUrl={liUrl}
        />
      </section>

      {/* Badge / widget embed (an owner action: the Visit bar steps aside here). */}
      <section data-sticky-hide className="mt-8">
        <h2 className="text-lg font-semibold">Embed your rank</h2>
        <p className="mb-4 mt-1 text-sm text-muted-foreground">
          Show your rank on your own site — a static badge or a live widget. Both link back here
          and update automatically.
        </p>
        <BadgeEmbed profileUrl={profileUrl} badgeUrl={badgeUrl} embedUrl={embedUrl} />
      </section>

      <p className="mt-10 text-center text-xs text-muted-foreground">
        Updated {lastUpdated ? timeAgo(lastUpdated) : "—"}.
      </p>

      <div data-sticky-hide>
        <GetOnBoard source="site_profile" primary="rank" title="Rank your own site like this" body="Connect Search Console for a verified rank and a profile like this one — free and read-only. Or list your project in the directory in a minute." className="mt-12" />
      </div>

      {/* Room for the sticky Visit bar, so it never covers the last block. */}
      <div aria-hidden className="h-16" />
      <StickyVisit
        sentinelId="visit-top"
        href={siteHref(site.siteUrl)}
        host={hostname(site.siteUrl).toLowerCase()}
        rel="noopener"
        name={site.displayName}
      />
    </div>
  );
}

function RankCard({
  icon,
  label,
  rank,
  total,
  sub,
  subTone,
}: {
  icon: React.ReactNode;
  label: string;
  rank: number;
  total: number;
  sub: string;
  subTone?: "up" | "down";
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
        {icon}
        {label}
      </p>
      <p className="mt-2 text-4xl font-bold tabular-nums">
        #{rank} <span className="text-base font-normal text-muted-foreground">of {total}</span>
      </p>
      <p
        className={`mt-1 text-sm ${
          subTone === "up" ? "text-success" : subTone === "down" ? "text-danger" : "text-muted-foreground"
        }`}
      >
        {sub}
      </p>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-2xl font-bold tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
