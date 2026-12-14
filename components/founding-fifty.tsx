import Link from "next/link";
import { Award, ArrowRight, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CopyLink } from "@/components/copy-link";
import { SiteFavicon } from "@/components/site-favicon";
import { siteSlug } from "@/lib/site";
import { categoryLabel } from "@/lib/config";
import { cn, formatCompact, formatGrowth, hostname } from "@/lib/utils";
import type { FoundingMember } from "@/lib/data";

/**
 * The founding members as a showcase: founder number (#1 = first to join),
 * live verified rank, growth and this week's clicks, each linking to the
 * site's profile. Live numbers, so it stays worth visiting (and sharing).
 */
export function FoundingMembersGrid({ members }: { members: FoundingMember[] }) {
  return (
    <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {members.map(({ number, row }) => {
        const slug = siteSlug(row.siteUrl);
        const up = row.growthRate >= 0;
        return (
          <li key={row.id}>
            <Link
              href={`/site/${slug}`}
              className="flex h-full flex-col gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/40"
            >
              <div className="flex items-center gap-3">
                <SiteFavicon url={row.siteUrl} name={row.displayName} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{row.displayName}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {hostname(row.siteUrl)}
                    {row.category && ` · ${categoryLabel(row.category)}`}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold tabular-nums text-primary">
                  Founder #{number}
                </span>
              </div>
              <div className="mt-auto flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm">
                {row.pending ? (
                  <span className="text-muted-foreground">Warming up</span>
                ) : (
                  <>
                    <span className="font-semibold tabular-nums">#{row.rank} on the board</span>
                    <span className={cn("tabular-nums", up ? "text-success" : "text-danger")}>{formatGrowth(row.growthRate)}</span>
                    <span className="text-xs tabular-nums text-muted-foreground">{formatCompact(row.clicks7d)} clicks this week</span>
                  </>
                )}
              </div>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

/** /founding once every spot is taken: a hall of fame for the founding members, not a recruitment page. */
export function FoundingFifty({ members, total, shareUrl }: { members: FoundingMember[]; total: number; shareUrl: string }) {
  const live = members.filter((m) => !m.row.pending);
  const clicks = live.reduce((n, m) => n + m.row.clicks7d, 0);
  const rising = live.filter((m) => m.row.growthRate > 0).length;
  const shareText = `Meet the Founding ${total} on RealRank: the first ${total} sites to prove their traffic with real, verified Google clicks. 👇`;
  const xIntent = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`;

  return (
    <>
      <section className="hero-glow border-b border-border/60">
        <div className="container flex flex-col items-center py-16 text-center sm:py-20">
          <span className="mb-4 inline-flex items-center gap-2 rounded-full bg-primary/10 px-3.5 py-1.5 text-sm font-medium text-primary">
            <Award className="size-4" /> Founding program · complete
          </span>
          <h1 className="max-w-2xl text-balance text-4xl font-bold tracking-tight sm:text-5xl">The Founding {total}</h1>
          <p className="mt-4 max-w-xl text-balance text-lg text-muted-foreground">
            The first {total} sites to prove their traffic with Google Search Console. Every number below is real organic
            clicks, read from Google, and the Founder badge is theirs for good.
          </p>
          {live.length > 0 && (
            <p className="mt-4 text-sm text-muted-foreground">
              <span className="font-semibold tabular-nums text-foreground">{formatCompact(clicks)}</span> verified clicks
              this week ·{" "}
              <span className="font-semibold tabular-nums text-foreground">{rising}</span> of {live.length} growing
            </p>
          )}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <a
              href={xIntent}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              <Share2 className="size-4" /> Share on X
            </a>
            <CopyLink url={shareUrl} label="Copy link" />
          </div>
        </div>
      </section>

      <section className="container max-w-6xl py-12">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold tracking-tight">In the order they joined</h2>
          <Link href="/leaderboard" className="text-sm text-primary hover:underline">
            See the full leaderboard →
          </Link>
        </div>
        <FoundingMembersGrid members={members} />

        <div className="mt-12 flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-card/50 p-8 text-center">
          <h2 className="text-lg font-semibold tracking-tight">The board is still open</h2>
          <p className="max-w-md text-sm text-muted-foreground">
            Founder spots are taken, but every verified site gets a rank, a public profile and a badge. Connect Search
            Console (read-only, free) and climb past them.
          </p>
          <div className="mt-1 flex flex-wrap items-center justify-center gap-3">
            <Button asChild>
              <Link href="/login">
                Get a verified rank <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Link href="/submit" className="text-sm text-primary hover:underline">
              Or list your project free
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
