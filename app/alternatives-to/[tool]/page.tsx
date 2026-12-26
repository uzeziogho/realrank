import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, BadgeCheck, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { SiteFavicon } from "@/components/site-favicon";
import { VisitLink } from "@/components/visit-link";
import { getAlternativeTargets, getListingsForAlternative, type Listing } from "@/lib/listed";
import { getOutboundClicks } from "@/lib/data";
import { PLATFORM_LABELS, PRICING_LABELS, VISITS_FLOOR, siteConfig } from "@/lib/config";
import { readyFirst } from "@/lib/showcase";
import { isIndexableDirectoryAlternative } from "@/lib/indexing";
import { formatCompact, siteHref } from "@/lib/utils";

/**
 * "<tool> alternatives" from the open directory: projects whose makers said
 * what they're an alternative to. Laid out as a comparison from what we
 * actually know (pitch, pricing, platforms, visits RealRank sent, when it was
 * listed), never as a "best" list: nothing here is ranked by quality. Indexable
 * only with enough filled-in listings (lib/indexing.ts, shared with the sitemap).
 */

// Revalidate alongside the listings cache; allow new targets to render
// on-demand as listings add them (no full rebuild needed).
export const revalidate = 3600;
export const dynamicParams = true;

/** Visits window shown in the table. */
const VISIT_DAYS = 30;

type Params = Promise<{ tool: string }>;

export async function generateStaticParams() {
  const targets = await getAlternativeTargets();
  return targets.map((t) => ({ tool: t.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { tool } = await params;
  const group = await getListingsForAlternative(tool);
  if (!group) return { title: "Alternatives", robots: { index: false, follow: true } };
  const n = group.listings.length;
  const title = `${group.name} alternatives: ${n} indie ${n === 1 ? "project" : "projects"} compared`;
  return {
    title,
    description: `${n} independent ${n === 1 ? "project" : "projects"} listed on ${siteConfig.name} as ${n === 1 ? "an alternative" : "alternatives"} to ${group.name}, side by side: what each does, pricing, platforms and how many visitors went to each from ${siteConfig.name}.`,
    alternates: { canonical: `/alternatives-to/${tool}` },
    openGraph: { title, url: `${siteConfig.url}/alternatives-to/${tool}` },
    ...(isIndexableDirectoryAlternative(group.listings) ? {} : { robots: { index: false, follow: true } }),
  };
}

function listedMonth(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
}

function pricingOf(l: Listing): string {
  return l.pricing ? (PRICING_LABELS[l.pricing] ?? l.pricing) : "–";
}

function platformsOf(l: Listing): string {
  return l.platforms.length ? l.platforms.map((p) => PLATFORM_LABELS[p] ?? p).join(", ") : "–";
}

/** Below the floor a visit count says nothing, so it isn't shown. */
function visitsOf(n: number): string {
  return n >= VISITS_FLOOR ? formatCompact(n) : `<${VISITS_FLOOR}`;
}

export default async function AlternativesToPage({ params }: { params: Params }) {
  const { tool } = await params;
  const [group, outbound] = await Promise.all([getListingsForAlternative(tool), getOutboundClicks(VISIT_DAYS)]);
  if (!group) notFound();

  const { name } = group;
  const visits = (l: Listing) => outbound.get(l.host) ?? 0;
  // Filled-in listings first; within each, most visited, then newest.
  const listings = readyFirst(
    [...group.listings].sort(
      (a, b) => visits(b) - visits(a) || Date.parse(b.createdAt) - Date.parse(a.createdAt),
    ),
  );
  const free = listings.filter((l) => l.pricing === "free" || l.pricing === "open_source").length;
  const openSource = listings.filter((l) => l.pricing === "open_source").length;

  return (
    <div className="container max-w-4xl py-12">
      <Breadcrumbs
        items={[
          { name: "Home", href: "/" },
          { name: "Directory", href: "/listed" },
          { name: "Alternatives to", href: "/alternatives-to" },
          { name },
        ]}
      />

      <h1 className="mt-4 text-balance text-4xl font-bold tracking-tight">{name} alternatives, compared</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted-foreground">
        {listings.length} independent {listings.length === 1 ? "project" : "projects"} whose makers listed{" "}
        {listings.length === 1 ? "it" : "them"} on {siteConfig.name} as {listings.length === 1 ? "an alternative" : "alternatives"}{" "}
        to {name}
        {free > 0 ? (
          <>
            : {free} free{openSource > 0 ? ` (${openSource} open source)` : ""}
          </>
        ) : null}
        . Side by side, with what we can actually measure.
      </p>

      {/* Phones: one card per project. */}
      <ul className="mt-8 space-y-3 sm:hidden">
        {listings.map((l) => (
          <li key={l.host} className="rounded-xl border border-border bg-card p-4">
            <ProjectCell listing={l} />
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
              <Fact label="Pricing" value={pricingOf(l)} />
              <Fact label="Platforms" value={platformsOf(l)} />
              <Fact label={`Visits from ${siteConfig.name}, ${VISIT_DAYS}d`} value={visitsOf(visits(l))} />
              <Fact label="Listed" value={listedMonth(l.createdAt)} />
            </dl>
          </li>
        ))}
      </ul>

      {/* Wider screens: a comparison table. */}
      <div className="mt-8 hidden overflow-hidden rounded-xl border border-border sm:block">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-2.5 font-medium">Project</th>
              <th className="px-3 py-2.5 font-medium">Pricing</th>
              <th className="px-3 py-2.5 font-medium">Platforms</th>
              <th className="px-3 py-2.5 text-right font-medium">
                Visits sent
                <span className="block font-normal">last {VISIT_DAYS} days</span>
              </th>
              <th className="px-4 py-2.5 text-right font-medium">Listed</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {listings.map((l) => (
              <tr key={l.host} className="bg-card align-top">
                <td className="px-4 py-3">
                  <ProjectCell listing={l} />
                </td>
                <td className="px-3 py-3 text-muted-foreground">{pricingOf(l)}</td>
                <td className="px-3 py-3 text-muted-foreground">{platformsOf(l)}</td>
                <td className="px-3 py-3 text-right tabular-nums">{visitsOf(visits(l))}</td>
                <td className="whitespace-nowrap px-4 py-3 text-right text-muted-foreground">
                  {listedMonth(l.createdAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Honest framing: this is the directory tier, distinct from the verified board. */}
      <section className="mt-12 space-y-4">
        <h2 className="text-xl font-semibold tracking-tight">How this comparison works</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Each project was listed on {siteConfig.name} by its maker, who said it&apos;s an alternative to {name}.
          Pitch, pricing and platforms are what the maker told us. <strong className="text-foreground">Visits sent</strong>{" "}
          is measured: how many people clicked through to each site from {siteConfig.name} in the last {VISIT_DAYS} days.
          Fully filled-in listings come first, then the order is by visits. It isn&apos;t a quality ranking and nobody can
          pay to move up. <BadgeCheck className="inline size-3.5 text-primary" /> means the owner proved the site is
          theirs.
        </p>
        <p className="text-sm leading-relaxed text-muted-foreground">
          For sites ranked by <strong className="text-foreground">verified</strong> Google Search Console clicks, see
          the{" "}
          <Link href="/leaderboard" className="text-primary hover:underline">
            leaderboard
          </Link>{" "}
          or{" "}
          <Link href="/alternatives-to" className="text-primary hover:underline">
            alternatives to other tools
          </Link>
          .
        </p>
      </section>

      {/* Conversion band */}
      <div className="mt-10 flex flex-col items-center gap-3 rounded-2xl border border-border bg-card p-8 text-center">
        <h2 className="text-xl font-semibold tracking-tight">Built a {name} alternative?</h2>
        <p className="max-w-md text-sm text-muted-foreground">
          List it free and say it&apos;s an alternative to {name}: it shows up in this comparison. Connect Search
          Console later for a verified rank.
        </p>
        <Button asChild className="mt-1">
          <Link href="/submit">
            <Plus className="size-4" /> List your project free
          </Link>
        </Button>
      </div>
    </div>
  );
}

function ProjectCell({ listing: l }: { listing: Listing }) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <SiteFavicon url={l.siteUrl} name={l.displayName} />
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <Link href={`/listed/${l.host}`} className="truncate font-semibold hover:underline">
            {l.displayName}
          </Link>
          {l.ownerVerified && <BadgeCheck className="size-3.5 shrink-0 text-primary" aria-label="Owner verified" />}
          <VisitLink
            href={siteHref(l.siteUrl)}
            host={l.host}
            rel={l.ownerVerified ? "noopener" : "noopener nofollow"}
            surface="alternatives"
            aria-label={`Visit ${l.displayName}`}
            className="shrink-0 text-muted-foreground hover:text-foreground"
          >
            <ArrowUpRight className="size-3.5" />
          </VisitLink>
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground">{l.tagline?.trim() || l.host}</p>
      </div>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 font-medium">{value}</dd>
    </div>
  );
}
