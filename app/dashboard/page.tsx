import type { Metadata } from "next";
import { DashFrame } from "@/components/admin/admin-shell";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ShieldCheck,
  ArrowRight,
  Check,
  TrendingUp,
  Trophy,
  MousePointerClick,
  Globe,
  ArrowUpRight,
  Archive,
  ChevronDown,
  Send,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AddSiteForm } from "@/components/dashboard/add-site-form";
import { SiteManager } from "@/components/dashboard/site-manager";
import { GscProperties } from "@/components/dashboard/gsc-properties";
import { DashboardTabs } from "@/components/dashboard/dashboard-tabs";
import { StatTile } from "@/components/dash/stat-tile";
import { BadgeEmbed } from "@/components/badge-embed";
import { siteSlug } from "@/lib/site";
import { SiteFavicon } from "@/components/site-favicon";
import { Sparkline } from "@/components/sparkline";
import { listUserProperties } from "@/lib/gsc-server";
import { getLeaderboardData, attachSparklines, getOutboundClicks } from "@/lib/data";
import { getListedSites } from "@/lib/listed";
import { isAdminEmail } from "@/lib/admin";
import { getNotifications, getSetupCheck } from "@/lib/admin-log";
import { AdminBell, AdminPanel } from "@/components/dashboard/admin-panel";
import { getGrowthSummary } from "@/lib/growth";
import { WeeklyInsights } from "@/components/dashboard/weekly-insights";
import { StorySummary } from "@/components/dashboard/story-summary";
import { getStory } from "@/lib/impact";
import type { DirectoryStatus } from "@/components/dashboard/site-manager";
import { siteConfig } from "@/lib/config";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { getOptionalUser, isOwner } from "@/lib/auth";
import { formatCompact, formatGrowth, hostname, siteHref } from "@/lib/utils";
import type { PublishedSite } from "@/lib/supabase/types";
import type { RankedSite } from "@/lib/types";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false, follow: false },
};

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ directory?: string }>;
}) {
  // Not configured yet (e.g. local dev without keys): show a setup notice.
  if (!isSupabaseConfigured()) {
    return <SetupNotice />;
  }

  const user = await getOptionalUser();
  if (!user) redirect("/login");

  const supabase = await createClient();
  const [{ data: sites }, { data: connection }] = await Promise.all([
    supabase
      .from("published_sites")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("connected_accounts")
      .select("google_email")
      .eq("user_id", user.id)
      .eq("provider", "google")
      .maybeSingle(),
  ]);

  const mySites = (sites ?? []) as PublishedSite[];

  // Directory status of each board site (by host), for the "add to directory &
  // unlock Spotlight" row. One cached read of the directory.
  const listed = await getListedSites();
  const directory: Record<string, DirectoryStatus> = {};
  for (const l of listed) directory[l.host] = { ownerVerified: l.ownerVerified, spotlightUntil: l.spotlightUntil };
  const { directory: directoryResult } = await searchParams;
  const directoryNotice =
    directoryResult === "error"
      ? "Couldn't add that site to the directory. Please try again — or email support if it keeps happening."
      : directoryResult === "notfound"
        ? "That site isn't one of yours."
        : directoryResult === "name_taken"
          ? "Another project on RealRank already uses this site's name. Rename it under “Edit details”, then add it to the directory again."
          : null;
  const googleConnected = Boolean(connection?.google_email);
  const liveSites = mySites.filter((s) => s.is_active);
  const liveCount = liveSites.length;

  // When Google is connected, list verified properties and mark which are live.
  const activeUrls = new Set(liveSites.map((s) => s.site_url));
  const properties = googleConnected
    ? (await listUserProperties(user.id)).map((siteUrl) => ({
        siteUrl,
        published: activeUrls.has(siteUrl),
      }))
    : [];

  // Pull the live board once and match this user's active sites to their ranked
  // rows so the overview can show real rank / momentum / trend, not raw fields.
  const board = liveCount > 0 ? await getLeaderboardData("momentum") : null;
  const byHost = new Map(
    (board?.organic ?? []).map((r) => [hostname(r.siteUrl).toLowerCase(), r]),
  );
  const matched = liveSites
    .map((s) => byHost.get(hostname(s.site_url).toLowerCase()))
    .filter((r): r is RankedSite => Boolean(r));
  // attachSparklines is typed for the general row union; `matched` is all
  // organic (no sponsored rows), so the result is safely RankedSite[].
  const myRows =
    matched.length > 0 ? ((await attachSparklines(matched)) as RankedSite[]) : [];

  // KPIs.
  const ranked = myRows.filter((r) => !r.pending);
  const bestRank = ranked.length ? Math.min(...ranked.map((r) => r.rank)) : null;
  const clicks7d = liveSites.reduce((sum, s) => sum + s.clicks_7d, 0);
  const clicks28d = liveSites.reduce((sum, s) => sum + s.clicks_28d, 0);

  // Visits RealRank sent to these sites (people who clicked through from the
  // board, profiles, directory or blog; one per person per site per day).
  // Shown to the owner whatever the size, unlike the public profile, which
  // waits for VISITS_FLOOR.
  const empty = new Map<string, number>();
  const [visitsAll, visits30, visits7] =
    liveCount > 0 ? await Promise.all([getOutboundClicks(), getOutboundClicks(30), getOutboundClicks(7)]) : [empty, empty, empty];
  const hostOf = (url: string) => hostname(url).toLowerCase();
  const sentAll = liveSites.reduce((sum, s) => sum + (visitsAll.get(hostOf(s.site_url)) ?? 0), 0);
  const sent30 = liveSites.reduce((sum, s) => sum + (visits30.get(hostOf(s.site_url)) ?? 0), 0);

  // Admin-only: the bell + notifications card (and the way into /admin/placements).
  const admin = isAdminEmail(user.email);
  const [adminNotes, adminSetup, adminGrowth] = admin
    ? await Promise.all([getNotifications(10), getSetupCheck(), getGrowthSummary()])
    : [null, null, null];
  // The owner's Overview opens with the last 7 days as one story (details in Analytics).
  const story = isOwner(user.email) ? await getStory() : null;

  return (
    <DashFrame admin={admin} unread={adminNotes?.unread ?? 0}>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Signed in as <span className="text-foreground">{user.email}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          {adminNotes && <AdminBell unread={adminNotes.unread} />}
          <Button asChild variant="outline" size="sm">
            <Link href="/">
              View public board
              <ArrowUpRight className="size-4" />
            </Link>
          </Button>
        </div>
      </header>

      {adminNotes && adminSetup && (
        <AdminPanel
          items={adminNotes.items}
          unread={adminNotes.unread}
          available={adminNotes.available}
          setupProblems={adminSetup.filter((s) => !s.ok).length}
          growth={adminGrowth}
        />
      )}

      {story && (
        <div className="mt-6">
          <StorySummary story={story} compact />
        </div>
      )}

      {!admin && <DashboardTabs owner={isOwner(user.email)} />}

      {/* Archive validation prompt — connected users are the highest-intent audience. */}
      {!admin && (
      <Link
        href="/archive"
        className="mt-6 flex items-center gap-3 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm transition-colors hover:border-primary/40"
      >
        <Archive className="size-4 shrink-0 text-primary" />
        <span className="flex-1">
          <span className="font-medium text-foreground">Search Console deletes data after 16 months.</span>{" "}
          <span className="text-muted-foreground">Keep yours forever with RealRank Archive — founding access open.</span>
        </span>
        <ArrowRight className="size-4 shrink-0 text-primary" />
      </Link>
      )}

      {liveCount > 0 ? (
        <>
          {/* KPI row */}
          <section className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            <StatTile
              color="green"
              label="Live sites"
              value={String(liveCount)}
              sub={mySites.length > liveCount ? `${mySites.length} total` : "on the board"}
              icon={<Globe className="size-4" />}
            />
            <StatTile
              color="violet"
              label="Best rank"
              value={bestRank ? `#${bestRank}` : "—"}
              sub={bestRank ? "by momentum" : "warming up"}
              icon={<Trophy className="size-4" />}
            />
            <StatTile
              color="blue"
              label="Clicks (7d)"
              value={formatCompact(clicks7d)}
              sub="verified, last 7 days"
              icon={<MousePointerClick className="size-4" />}
            />
            <StatTile
              color="amber"
              label="Clicks (28d)"
              value={formatCompact(clicks28d)}
              sub="verified, last 28 days"
              icon={<TrendingUp className="size-4" />}
            />
            <StatTile
              color="cyan"
              label="Visits sent (30d)"
              value={formatCompact(sent30)}
              sub={sentAll > sent30 ? `by RealRank · ${formatCompact(sentAll)} all time` : "by RealRank"}
              icon={<Send className="size-4" />}
              className="col-span-2 sm:col-span-1"
            />
          </section>

          {/* This week: peer comparison + the biggest Search Console opportunity. */}
          <WeeklyInsights
            userId={user.id}
            rows={myRows}
            board={board?.organic ?? []}
            propertyFor={Object.fromEntries(
              myRows.flatMap((r) => {
                const s = liveSites.find((x) => hostname(x.site_url).toLowerCase() === hostname(r.siteUrl).toLowerCase());
                return s ? [[r.id, s.site_url]] : [];
              }),
            )}
          />

          {/* Your sites overview */}
          <section id="sites" className="mt-10 scroll-mt-24">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Your sites</h2>
              <span className="text-xs text-muted-foreground">
                Refreshes every {siteConfig.refreshCadenceHours} hours
              </span>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {myRows.map((row) => (
                <SiteOverviewCard
                  key={row.id}
                  row={row}
                  sent={{
                    all: visitsAll.get(hostOf(row.siteUrl)) ?? 0,
                    week: visits7.get(hostOf(row.siteUrl)) ?? 0,
                  }}
                />
              ))}
            </div>
          </section>

          {/* Badge flywheel: prompt every live site to embed its verified badge. */}
          <BadgeShowcase sites={liveSites} collapsed={admin} />
        </>
      ) : (
        <Onboarding googleConnected={googleConnected} />
      )}

      {/* Setup: connect, verified properties, add a site. Folded away once
          Google is connected and a site is live: it's done, and it's long. */}
      <details className="group mt-12" open={!(googleConnected && liveCount > 0)}>
        <summary className="flex cursor-pointer list-none items-center gap-2 [&::-webkit-details-marker]:hidden">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Setup</h2>
          {googleConnected && liveCount > 0 && (
            <span className="text-xs text-muted-foreground">· Search Console connected, add another site</span>
          )}
          <ChevronDown className="ml-auto size-4 text-muted-foreground transition-transform group-open:rotate-180" />
        </summary>

        {/* Connect Google Search Console */}
        <div className="mt-4 rounded-xl border border-border bg-card p-6">
          <div className="flex items-start gap-4">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
              <ShieldCheck className="size-5" />
            </div>
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-semibold">Google Search Console</h3>
                {googleConnected ? (
                  <Badge variant="success">Connected</Badge>
                ) : (
                  <Badge variant="outline">Read-only</Badge>
                )}
              </div>
              {googleConnected ? (
                <p className="mt-1 text-sm text-muted-foreground">
                  Connected as{" "}
                  <span className="text-foreground">{connection!.google_email}</span>.
                  Verified clicks refresh automatically every{" "}
                  {siteConfig.refreshCadenceHours} hours.
                </p>
              ) : (
                <>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Connect to verify real organic clicks automatically. We request
                    only <code className="text-foreground">webmasters.readonly</code>.
                  </p>
                  <div className="mt-4">
                    <Button asChild>
                      <a href="/api/auth/google/start">
                        Connect with Google
                        <ArrowRight className="size-4" />
                      </a>
                    </Button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Verified Search Console properties */}
        {googleConnected && (
          <div className="mt-6">
            <h3 className="mb-1 text-base font-semibold">Your verified properties</h3>
            <p className="mb-4 text-sm text-muted-foreground">
              Publish a property to fetch its real organic clicks and rank it on the
              leaderboard.
            </p>
            <GscProperties properties={properties} />
          </div>
        )}

        {/* Add a site manually */}
        <div className="mt-6">
          <h3 className="mb-1 text-base font-semibold">
            {googleConnected ? "Or add a site manually" : "Publish a site"}
          </h3>
          <p className="mb-4 text-sm text-muted-foreground">
            Add a site to the public leaderboard. Connect Search Console to verify its
            clicks — until then, seed values are used.
          </p>
          <div className="rounded-xl border border-border bg-card p-6">
            <AddSiteForm />
          </div>
        </div>
      </details>

      {/* Manage */}
      {mySites.length > 0 && (
        <section id="directory" className="mt-12 scroll-mt-24">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Manage sites
          </h2>
          {directoryNotice && (
            <p role="alert" className="mb-4 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
              {directoryNotice}
            </p>
          )}
          <SiteManager sites={mySites} directory={directory} />
        </section>
      )}

      {/* Advanced tools — kept out of the main tabs so the dashboard stays focused
          on getting ranked; reachable here when they're relevant. */}
      <section className="mt-12 border-t border-border/60 pt-6">
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Advanced
        </h2>
        <Link
          href="/dashboard/channels"
          className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
        >
          Channels — track which marketing drives paying customers →
        </Link>
      </section>

      {/* Owner only: analytics and impact live on their own pages now. */}
      {isOwner(user.email) && !admin && (
        <p className="mt-8 text-sm">
          <Link href="/dashboard/analytics" className="text-primary hover:underline">Analytics</Link>
          <span className="text-muted-foreground"> · </span>
          <Link href="/dashboard/impact" className="text-primary hover:underline">Impact</Link>
        </p>
      )}
    </DashFrame>
  );
}

function SiteOverviewCard({ row, sent }: { row: RankedSite; sent: { all: number; week: number } }) {
  const host = hostname(row.siteUrl).toLowerCase();
  const delta = row.rankDelta;
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
      <div className="flex items-center gap-3">
        <SiteFavicon url={row.siteUrl} name={row.displayName} />
        <div className="min-w-0">
          <Link href={`/site/${host}`} className="block truncate font-semibold hover:underline">
            {row.displayName}
          </Link>
          <span className="text-xs text-muted-foreground">{host}</span>
        </div>
        <div className="ml-auto text-right">
          {row.pending ? (
            <span className="text-xs font-semibold uppercase tracking-wide text-primary">
              New
            </span>
          ) : (
            <div className="flex items-baseline justify-end gap-1.5">
              <span className="text-xl font-bold tabular-nums">#{row.rank}</span>
              {delta != null && delta !== 0 && (
                <span
                  className={
                    delta > 0
                      ? "text-xs font-medium text-success"
                      : "text-xs font-medium text-danger"
                  }
                >
                  {delta > 0 ? `▲${delta}` : `▼${Math.abs(delta)}`}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-end justify-between gap-3">
        <div className="flex gap-5">
          <Metric label="Momentum" value={row.pending ? "—" : row.momentumScore.toFixed(0)} />
          <Metric label="7d clicks" value={formatCompact(row.clicks7d)} />
          <Metric
            label="Growth"
            value={row.pending ? "—" : formatGrowth(row.growthRate)}
          />
        </div>
        {!row.pending && row.spark.length >= 3 && (
          <Sparkline data={row.spark} width={92} height={30} />
        )}
      </div>

      {/* What RealRank sent this site: people who clicked through to it from the
          board, its profile, the directory or the blog. */}
      <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
        <Send className="mt-0.5 size-3.5 shrink-0 text-primary" />
        {sent.all > 0 ? (
          <span>
            <span className="font-medium text-foreground">
              RealRank sent you {sent.all.toLocaleString("en-US")} {sent.all === 1 ? "visit" : "visits"}
            </span>
            {sent.week > 0 && <> · {sent.week.toLocaleString("en-US")} this week</>}. Look for{" "}
            <code className="whitespace-nowrap text-foreground">?ref=realrank.lol</code> in your analytics.
          </span>
        ) : (
          <span>
            No visits sent yet. They come from people clicking through from your profile and the leaderboard; a
            higher rank and an embedded badge bring more.
          </span>
        )}
      </p>

      <div className="flex items-center gap-4 border-t border-border/60 pt-3 text-xs">
        <Link
          href={`/dashboard/leaks?site=${encodeURIComponent(row.siteUrl)}`}
          className="font-medium text-primary hover:underline"
        >
          Find leaks →
        </Link>
        <a
          href={siteHref(row.siteUrl)}
          target="_blank"
          rel="noopener nofollow"
          className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
        >
          Visit <ArrowUpRight className="size-3" />
        </a>
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="font-semibold tabular-nums">{value}</div>
    </div>
  );
}

/**
 * Badge flywheel: every live site gets a copy-paste badge + live widget for its
 * own site or README. Each embed links back to the verified profile, so it is
 * real proof for the founder and a backlink that compounds for the board.
 */
function BadgeShowcase({ sites, collapsed = false }: { sites: PublishedSite[]; collapsed?: boolean }) {
  if (sites.length === 0) return null;
  return (
    <details className="group mt-10" open={!collapsed}>
      <summary className="mb-1 flex cursor-pointer list-none items-center gap-2 [&::-webkit-details-marker]:hidden">
        <ShieldCheck className="size-5 text-primary" />
        <h2 className="text-lg font-semibold">Show off your verified rank</h2>
        <ChevronDown className="ml-auto size-4 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>
      <p className="mb-4 max-w-2xl text-sm text-muted-foreground">
        Drop this on your site or README. It shows your live, verified number and
        links back to your RealRank profile - a proof badge that can&apos;t be faked
        and updates itself as your traffic moves.
      </p>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {sites.map((s) => {
          const slug = siteSlug(s.site_url);
          return (
            <div key={s.id} className="rounded-xl border border-border bg-card p-5">
              <div className="mb-3 text-sm font-semibold">{s.display_name}</div>
              <BadgeEmbed
                profileUrl={`${siteConfig.url}/site/${slug}`}
                badgeUrl={`${siteConfig.url}/api/badge/${slug}.svg`}
                embedUrl={`${siteConfig.url}/api/embed/${slug}`}
              />
            </div>
          );
        })}
      </div>
    </details>
  );
}

function Onboarding({ googleConnected }: { googleConnected: boolean }) {
  return (
    <section className="mt-8 rounded-2xl border border-border bg-card p-8 text-center sm:p-10">
      <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/15 text-primary">
        <TrendingUp className="size-6" />
      </div>
      <h2 className="mt-4 text-xl font-semibold tracking-tight">
        Let&apos;s get your first site on the board
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
        Connect Google Search Console (read-only) and your verified clicks decide your
        rank. About 30 seconds, and nothing is public until you publish it.
      </p>
      {googleConnected ? (
        <p className="mt-5 text-sm text-muted-foreground">
          You&apos;re connected — publish a verified property in{" "}
          <span className="text-foreground">Setup</span> below to go live.
        </p>
      ) : (
        <Button asChild size="lg" className="mt-6">
          <a href="/api/auth/google/start">
            Connect Google Search Console
            <ArrowRight className="size-4" />
          </a>
        </Button>
      )}
      <div className="mx-auto mt-8 grid grid-cols-1 max-w-lg gap-3 text-left sm:grid-cols-3">
        <Step n={1} title="Connect" body="Read-only Search Console access." />
        <Step n={2} title="Publish" body="Pick which sites go on the board." />
        <Step n={3} title="Rank" body="Real momentum decides your spot." />
      </div>
    </section>
  );
}

function Step({ n, title, body }: { n: number; title: string; body: string }) {
  return (
    <div className="rounded-lg border border-border/60 bg-background p-3">
      <div className="flex size-6 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
        {n}
      </div>
      <p className="mt-2 text-sm font-medium">{title}</p>
      <p className="mt-0.5 text-xs text-muted-foreground">{body}</p>
    </div>
  );
}

function SetupNotice() {
  return (
    <div className="container max-w-2xl py-16">
      <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
      <div className="mt-6 rounded-xl border border-border bg-card p-6">
        <p className="flex items-center gap-2 font-medium">
          <Check className="size-5 text-primary" />
          Almost there — connect Supabase to enable accounts
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Sign-in and the publish flow are built and ready. They activate once
          Supabase keys are present. Add them to{" "}
          <code className="text-foreground">.env.local</code>:
        </p>
        <pre className="mt-4 overflow-x-auto rounded-lg bg-muted p-4 text-xs text-muted-foreground">
{`NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...`}
        </pre>
        <p className="mt-4 text-sm text-muted-foreground">
          Then run <code className="text-foreground">supabase/schema.sql</code> and{" "}
          <code className="text-foreground">npm run db:check</code> to verify.
        </p>
      </div>
      <div className="mt-6 text-center">
        <Link href="/" className="text-sm text-primary hover:underline">
          ← Back to the leaderboard
        </Link>
      </div>
    </div>
  );
}
