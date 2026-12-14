import Link from "next/link";
import { ArrowRight, Users, PlusCircle, DollarSign, MousePointerClick, AlertTriangle, TrendingUp, Eye, Wrench, Compass } from "lucide-react";
import { StatTile } from "@/components/dash/stat-tile";
import { VisitorsRevenueChart } from "@/components/dash/visitors-revenue-chart";
import type { Action, ActionBoard as Board, Kpi } from "@/lib/action-board";
import { cn, formatCompact } from "@/lib/utils";

/**
 * The top of the owner's Analytics: what to do next (ranked actions worked out
 * from the numbers), the four numbers that drive decisions, the money funnel
 * from the Spotlight lane to a paid booking, and sources this week vs last.
 * The detailed reports sit below it.
 */
export function ActionBoard({ board }: { board: Board }) {
  if (!board.available) {
    return (
      <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
        The action board needs the database; it&apos;ll appear once the numbers can be read.
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-10">
      <Actions actions={board.actions} />

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile
          color="green"
          label="Visitors (30d)"
          value={formatCompact(board.visitors.cur)}
          sub="people, bots excluded"
          spark={board.daily.map((d) => d.visitors)}
          delta={delta(board.visitors)}
          icon={<Users className="size-4" />}
        />
        <StatTile
          color="blue"
          label="New listings (30d)"
          value={formatCompact(board.listings.cur)}
          sub={`${pct(board.listingRate)} of visitors list a project`}
          delta={delta(board.listings)}
          icon={<PlusCircle className="size-4" />}
        />
        <StatTile
          color="amber"
          label="Revenue (30d)"
          value={`$${board.revenue.cur.toLocaleString("en-US")}`}
          sub={`$${board.revenuePerVisitor.toFixed(2)} per visitor${
            board.activeSponsors > 0 ? ` · + $${board.sponsorMrr}/mo sponsors` : ""
          }`}
          delta={delta(board.revenue)}
          icon={<DollarSign className="size-4" />}
        />
        <StatTile
          color="violet"
          label="Visits sent (30d)"
          value={formatCompact(board.visitsSent.cur)}
          sub="to listed sites: what buyers judge"
          delta={delta(board.visitsSent)}
          icon={<MousePointerClick className="size-4" />}
        />
      </section>

      <section>
        <div className="mb-1 flex items-center gap-2">
          <TrendingUp className="size-5 text-muted-foreground" />
          <h3 className="text-lg font-semibold">Visitors and revenue · last 30 days</h3>
        </div>
        <p className="mb-4 text-sm text-muted-foreground">Revenue is paid Spotlights and Launch boosts, by the day they were paid.</p>
        <div className="rounded-xl border border-border bg-card p-4 sm:p-6">
          <VisitorsRevenueChart days={board.daily} />
        </div>
      </section>

      <MoneyFunnelView board={board} />
      <OutboundView board={board} />
      <SourcesView board={board} />
    </div>
  );
}

function delta(k: Kpi): { label: string; direction: "up" | "down" | "flat" } | undefined {
  if (k.prev <= 0) return undefined;
  const r = (k.cur - k.prev) / k.prev;
  return { label: `${r > 0 ? "+" : ""}${Math.round(r * 100)}%`, direction: r > 0.005 ? "up" : r < -0.005 ? "down" : "flat" };
}

const KIND: Record<Action["kind"], { label: string; icon: React.ReactNode; cls: string }> = {
  fix: { label: "Fix", icon: <Wrench className="size-3.5" />, cls: "bg-danger/10 text-danger" },
  money: { label: "Money", icon: <DollarSign className="size-3.5" />, cls: "bg-amber-500/15 text-amber-700 dark:text-amber-300" },
  grow: { label: "Grow", icon: <TrendingUp className="size-3.5" />, cls: "bg-success/15 text-success" },
  watch: { label: "Watch", icon: <AlertTriangle className="size-3.5" />, cls: "bg-muted text-muted-foreground" },
};

function Actions({ actions }: { actions: Action[] }) {
  return (
    <section>
      <h3 className="text-lg font-semibold">What to do next</h3>
      <p className="mt-1 text-sm text-muted-foreground">Worked out from the numbers below, most urgent first.</p>
      {actions.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          Nothing urgent. Nothing&apos;s broken and nothing has moved sharply this week.
        </p>
      ) : (
        <ol className="mt-4 flex flex-col gap-3">
          {actions.map((a, i) => {
            const k = KIND[a.kind];
            return (
              <li key={a.title} className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-start">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 font-mono text-sm font-semibold text-primary">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold", k.cls)}>
                      {k.icon}
                      {k.label}
                    </span>
                    <span className="font-medium">{a.title}</span>
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">{a.why}</p>
                </div>
                {a.href && (
                  <Link
                    href={a.href}
                    className="inline-flex shrink-0 items-center gap-1 self-start rounded-md border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted"
                  >
                    {a.cta ?? "Open"} <ArrowRight className="size-3.5" />
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

function MoneyFunnelView({ board }: { board: Board }) {
  const f = board.funnel;
  const steps = [
    { label: "Spotlight lane seen", value: f.laneViews, hint: "times it was on screen" },
    { label: "Booking clicks", value: f.bookingClicks, hint: "Spotlight + Sponsor links" },
    { label: "Checkouts opened", value: f.checkoutClicks, hint: "Spotlight, boost or Sponsor" },
    { label: "Paid", value: f.paid, hint: f.boosts > 0 ? `${f.boosts} Launch boost${f.boosts === 1 ? "" : "s"}` : "Spotlights + boosts" },
  ];
  // The step with the biggest drop is where to work.
  let worst = -1;
  let worstRate = 1;
  for (let i = 1; i < steps.length; i++) {
    const prev = steps[i - 1].value;
    if (prev < 5) continue;
    const rate = steps[i].value / prev;
    if (rate < worstRate) {
      worstRate = rate;
      worst = i;
    }
  }
  return (
    <section>
      <div className="mb-1 flex items-center gap-2">
        <Eye className="size-5 text-muted-foreground" />
        <h3 className="text-lg font-semibold">Money funnel · last 30 days</h3>
      </div>
      <p className="mb-4 text-sm text-muted-foreground">
        From seeing the offer to paying. The highlighted step loses the most people, so that&apos;s the one to work on.
      </p>
      <ol className="grid gap-3 sm:grid-cols-4">
        {steps.map((s, i) => {
          const prev = i > 0 ? steps[i - 1].value : null;
          const rate = prev && prev > 0 ? s.value / prev : null;
          return (
            <li
              key={s.label}
              className={cn(
                "rounded-xl border bg-card p-4",
                i === worst ? "border-amber-500/60 ring-1 ring-amber-500/30" : "border-border",
              )}
            >
              <p className="text-2xl font-bold tabular-nums">{formatCompact(s.value)}</p>
              <p className="text-sm font-medium">{s.label}</p>
              <p className="text-xs text-muted-foreground">{s.hint}</p>
              {rate !== null && (
                <p className={cn("mt-2 text-xs font-medium", i === worst ? "text-amber-700 dark:text-amber-300" : "text-muted-foreground")}>
                  {(rate * 100).toFixed(rate < 0.1 ? 1 : 0)}% of the step before
                </p>
              )}
            </li>
          );
        })}
      </ol>
      <p className="mt-2 text-xs text-muted-foreground">
        Lane views started counting on Dec 7, 2026, so the first step builds up over the coming weeks.
      </p>
    </section>
  );
}

const SURFACE_LABEL: Record<string, string> = {
  leaderboard: "Leaderboard rows",
  site_profile: "Verified site profiles",
  listing_profile: "Listing pages",
  listing_card: "Directory cards",
  related: "\"More in…\" on listing pages",
  spotlight: "Spotlight cards (paid)",
  blog: "Blog posts",
  sticky_bar: "Sticky Visit bar",
  best_pages: "\"Best of\" landing pages",
  underdogs: "Underdogs page",
  launches: "Launches board",
  alternatives: "\"<site> alternatives\" pages",
  stats_report: "Monthly Index report",
};

/** Which pages send visitors on to listed sites, so changes to them can be measured. */
function OutboundView({ board }: { board: Board }) {
  const rows = board.outboundBySurface;
  const total = rows.reduce((n, r) => n + r.clicks, 0);
  const max = Math.max(1, ...rows.map((r) => r.clicks));
  return (
    <section>
      <div className="mb-1 flex items-center gap-2">
        <MousePointerClick className="size-5 text-muted-foreground" />
        <h3 className="text-lg font-semibold">Where visits to listed sites start · last 30 days</h3>
      </div>
      <p className="mb-4 text-sm text-muted-foreground">
        Clicks out to listed sites, by the page they were made on. Started counting on Dec 9, 2026.
      </p>
      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          No outbound clicks counted by page yet.
        </p>
      ) : (
        <ul className="flex flex-col gap-2 rounded-xl border border-border bg-card p-4">
          {rows.map((r) => (
            <li key={r.surface} className="grid grid-cols-[minmax(0,12rem)_1fr_auto] items-center gap-3 text-sm">
              <span className="truncate">{SURFACE_LABEL[r.surface] ?? r.surface}</span>
              <span className="h-2 overflow-hidden rounded-full bg-muted">
                <span className="block h-full rounded-full bg-primary" style={{ width: `${(r.clicks / max) * 100}%` }} />
              </span>
              <span className="tabular-nums text-muted-foreground">
                {r.clicks} <span className="text-xs">({pct(r.clicks / total)})</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const pct = (r: number) => `${(r * 100).toFixed(r > 0 && r < 0.1 ? 1 : 0)}%`;

function SourcesView({ board }: { board: Board }) {
  const rows = board.sourceRows;
  return (
    <section id="sources" className="scroll-mt-24">
      <div className="mb-1 flex items-center gap-2">
        <Compass className="size-5 text-muted-foreground" />
        <h3 className="text-lg font-semibold">Sources · what each one brings in</h3>
      </div>
      <p className="mb-4 text-sm text-muted-foreground">
        Last 30 days, sorted by revenue. Listings, checkouts and revenue are credited to the source of the visit they
        happened in. {pct(board.unknownShare)} of this week&apos;s visits have no known source (the &ldquo;Direct&rdquo;
        rows); tag your links with <code>?utm_source=</code> to name them.
      </p>
      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">No visits recorded yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-4 py-2 text-left font-medium">Source</th>
                <th className="px-3 py-2 text-right font-medium">Visits</th>
                <th className="px-3 py-2 text-right font-medium">Listings</th>
                <th className="px-3 py-2 text-right font-medium">Checkouts</th>
                <th className="px-3 py-2 text-right font-medium">Revenue</th>
                <th className="px-3 py-2 text-right font-medium">$ / visit</th>
                <th className="px-4 py-2 text-right font-medium">This week</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((s) => {
                const change =
                  s.prev7 === 0 ? (s.cur7 > 0 ? "new" : "—") : `${s.cur7 >= s.prev7 ? "+" : ""}${Math.round(((s.cur7 - s.prev7) / s.prev7) * 100)}%`;
                const up = s.prev7 === 0 ? s.cur7 > 0 : s.cur7 > s.prev7;
                const down = s.prev7 > 0 && s.cur7 < s.prev7;
                return (
                  <tr key={s.label}>
                    <td className="max-w-[14rem] truncate px-4 py-2" title={s.label}>
                      {s.label}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{s.visits.toLocaleString("en-US")}</td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {s.listings}
                      {s.visits > 0 && s.listings > 0 && <span className="ml-1 text-xs text-muted-foreground">({pct(s.listings / s.visits)})</span>}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{s.checkouts}</td>
                    <td className={cn("px-3 py-2 text-right tabular-nums", s.revenue > 0 && "font-semibold")}>
                      {s.revenue > 0 ? `$${s.revenue.toLocaleString("en-US")}` : "—"}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">
                      {s.revenue > 0 && s.visits > 0 ? `$${(s.revenue / s.visits).toFixed(2)}` : "—"}
                    </td>
                    <td className={cn("px-4 py-2 text-right tabular-nums", up && "text-success", down && "text-danger")}>
                      {s.cur7} <span className="text-xs">({change})</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-2 text-xs text-muted-foreground">
        Source tracking for listings, checkouts and payments started on Dec 7, 2026, so those columns fill in from then.
        {board.unattributedRevenue > 0 && ` $${board.unattributedRevenue} of this month's revenue came before that and has no source.`}{" "}
        Visits count once per visit; sponsor subscriptions are in Revenue (30d) above, not per source.
      </p>
    </section>
  );
}
