import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { dashVar, dashTint, type DashColor } from "@/lib/dash-colors";
import { visitedShare, visitsPerListing, type GoalImpact, type Health, type Impact, type Reading, type ShipResult, type Verdict } from "@/lib/impact";

/**
 * The owner's Impact page: a scorecard (one row per goal), then one section
 * per goal with its weekly chart, ship dates marked, and the 14 days before vs
 * after each ship. Server component; hover detail comes from SVG <title>s.
 */

const GOAL_COLOR: Record<string, DashColor> = {
  money: "amber",
  listings: "green",
  visits: "blue",
  search: "violet",
  email: "pink",
  discovery: "cyan",
};

const VERDICT: Record<Verdict, { label: string; className: string }> = {
  up: { label: "Up", className: "border-success/30 bg-success/10 text-success" },
  down: { label: "Down", className: "border-danger/30 bg-danger/10 text-danger" },
  flat: { label: "No clear change", className: "border-border bg-muted text-muted-foreground" },
  early: { label: "Too early", className: "border-border bg-accent text-foreground" },
  thin: { label: "Too little data", className: "border-dashed border-border text-muted-foreground" },
};

function VerdictChip({ verdict }: { verdict: Verdict }) {
  const v = VERDICT[verdict];
  return <span className={cn("inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-xs font-medium", v.className)}>{v.label}</span>;
}

/** Rates read best with 2 significant decimals when small, whole numbers when large. */
function fmtRate(v: number | null): string {
  if (v == null) return "—";
  if (v === 0) return "0";
  if (v < 1) return v.toFixed(2);
  if (v < 10) return v.toFixed(1);
  return Math.round(v).toLocaleString("en-US");
}

function fmtChange(c: number | null): string | null {
  if (c == null || !Number.isFinite(c)) return null;
  const p = Math.round(c * 100);
  return `${p > 0 ? "+" : ""}${p}%`;
}

const fmtDay = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

export function ImpactView({ impact }: { impact: Impact }) {
  return (
    <div>
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Impact</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Did what we shipped move the number it was meant to? The goals follow a visitor&apos;s path: they arrive, discover
          projects, visit them, list their own, and pay. One number each, compared per visitor where traffic would
          otherwise skew it, and each change read over the 14 days before it went live vs the 14 days after.
        </p>
      </header>

      {!impact.available ? (
        <p className="mt-8 rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          The numbers couldn&apos;t be read just now. Refresh in a minute.
        </p>
      ) : (
        <>
          {impact.health && <HealthCheck health={impact.health} />}
          <Scorecard goals={impact.goals} />
          <div className="mt-12 flex flex-col gap-12">
            {impact.goals.map((g) => (
              <GoalSection key={g.goal} goal={g} />
            ))}
          </div>
          <HowToRead />
        </>
      )}
    </div>
  );
}

/**
 * The early warning, above everything else: is being listed still worth it?
 * Visits sent per listed project, last 7 days vs the 7 before. If listings grow
 * faster than visits, each project gets less, makers stop finding it
 * worthwhile, and listings follow down.
 */
function HealthCheck({ health }: { health: Health }) {
  const { cur, prev } = health;
  const vpl = visitsPerListing(cur);
  const vplPrev = visitsPerListing(prev);
  const share = visitedShare(cur);
  const sharePrev = visitedShare(prev);
  const change = (a: number | null, b: number | null) => (a != null && b ? a / b - 1 : null);
  const vplChange = change(vpl, vplPrev);
  const listingsChange = change(cur.listings, prev.listings);

  let verdict: { tone: "good" | "bad" | "neutral"; text: string };
  if (vplChange == null) verdict = { tone: "neutral", text: "Not enough data yet to compare weeks." };
  else if (vplChange < -0.1 && (listingsChange ?? 0) > 0)
    verdict = {
      tone: "bad",
      text: "Listings are growing faster than the visits sent to them, so each project gets less. Put the next week into bringing visitors in (search pages, the Monday post, the blog) rather than more listings.",
    };
  else if (vplChange < -0.1)
    verdict = { tone: "bad", text: "Each project got fewer visits than the week before. Check where visitors stopped coming from on Analytics." };
  else if (vplChange > 0.1)
    verdict = { tone: "good", text: "Visits are growing faster than listings: being listed is getting more worthwhile." };
  else verdict = { tone: "neutral", text: "Visits are keeping pace with new listings." };

  const tiles: { label: string; value: string; prev: string; up: boolean | null }[] = [
    {
      label: "Visits sent per listed project",
      value: vpl == null ? "—" : vpl.toFixed(2),
      prev: vplPrev == null ? "—" : vplPrev.toFixed(2),
      up: vplChange == null || Math.abs(vplChange) < 0.02 ? null : vplChange > 0,
    },
    {
      label: "Projects sent at least one visit",
      value: share == null ? "—" : `${Math.round(share * 100)}%`,
      prev: sharePrev == null ? "—" : `${Math.round(sharePrev * 100)}%`,
      up: share == null || sharePrev == null || Math.abs(share - sharePrev) < 0.005 ? null : share > sharePrev,
    },
    {
      label: "Visits sent",
      value: cur.visitsSent.toLocaleString("en-US"),
      prev: prev.visitsSent.toLocaleString("en-US"),
      up: cur.visitsSent === prev.visitsSent ? null : cur.visitsSent > prev.visitsSent,
    },
    {
      label: "New listings",
      value: cur.listings.toLocaleString("en-US"),
      prev: prev.listings.toLocaleString("en-US"),
      up: cur.listings === prev.listings ? null : cur.listings > prev.listings,
    },
  ];

  return (
    <section aria-labelledby="health" className="mt-8 rounded-xl border border-border bg-card p-5">
      <h2 id="health" className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
        Growth health · last 7 days vs the 7 before
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Is being listed still worth it? If listings grow faster than visits, each project gets less and makers stop
        coming. {cur.liveListings.toLocaleString("en-US")} projects listed as of {fmtDay(health.lastDay)}.
      </p>
      <dl className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((t, i) => (
          <div key={t.label} className={cn("rounded-lg border border-border p-3", i === 0 && "border-primary/40 bg-primary/[0.04]")}>
            <dt className="text-xs text-muted-foreground">{t.label}</dt>
            <dd className="mt-1 flex items-baseline gap-1.5 tabular-nums">
              <span className={cn("font-semibold", i === 0 ? "text-2xl" : "text-lg")}>{t.value}</span>
              {t.up != null && (
                <span aria-label={t.up ? "up" : "down"} className={cn("text-sm", t.up ? "text-success" : "text-danger")}>
                  {t.up ? "▲" : "▼"}
                </span>
              )}
            </dd>
            <dd className="text-xs text-muted-foreground">from {t.prev}</dd>
          </div>
        ))}
      </dl>
      <p
        className={cn(
          "mt-4 rounded-lg px-3 py-2 text-sm",
          verdict.tone === "bad" && "border border-danger/30 bg-danger/10 text-danger",
          verdict.tone === "good" && "border border-success/30 bg-success/10 text-success",
          verdict.tone === "neutral" && "bg-muted text-muted-foreground",
        )}
      >
        {verdict.text}
      </p>
    </section>
  );
}

function Scorecard({ goals }: { goals: GoalImpact[] }) {
  return (
    <section aria-labelledby="scorecard" className="mt-8">
      <h2 id="scorecard" className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
        Last 28 days vs the 28 before
      </h2>
      <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
        {goals.map((g) => (
          <li key={g.goal}>
            <a href={`#goal-${g.goal}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 transition-colors hover:bg-accent/50">
              <span className="size-2.5 shrink-0 rounded-full" style={{ background: dashVar[GOAL_COLOR[g.goal]] }} aria-hidden />
              <span className="min-w-0 flex-1">
                {g.step && <span className="block font-mono text-[11px] uppercase tracking-wider text-muted-foreground">{g.step}</span>}
                <span className="block text-sm font-semibold">{g.label}</span>
                <span className="block text-xs text-muted-foreground">{g.metric}</span>
              </span>
              {g.available ? (
                <>
                  <span className="text-right tabular-nums">
                    <span className="text-lg font-semibold">{fmtRate(g.headline.cur)}</span>
                    <span className="ml-1.5 text-xs text-muted-foreground">from {fmtRate(g.headline.prev)}</span>
                  </span>
                  <span className="flex w-36 justify-end">
                    <VerdictChip verdict={g.headline.verdict} />
                  </span>
                </>
              ) : (
                <span className="text-xs text-muted-foreground">Not connected</span>
              )}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function GoalSection({ goal }: { goal: GoalImpact }) {
  const color = GOAL_COLOR[goal.goal];
  return (
    <section id={`goal-${goal.goal}`} aria-labelledby={`goal-${goal.goal}-h`} className="scroll-mt-24">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id={`goal-${goal.goal}-h`} className="inline-flex items-center gap-2 text-lg font-semibold">
          <span className="size-2.5 rounded-full" style={{ background: dashVar[color] }} aria-hidden />
          {goal.step && <span className="font-mono text-xs font-normal uppercase tracking-wider text-muted-foreground">{goal.step}</span>}
          {goal.label}
        </h2>
        <p className="text-sm text-muted-foreground">{goal.question}</p>
      </div>

      {!goal.available ? (
        <p className="mt-3 rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground">
          {goal.note}{" "}
          {goal.goal === "search" && (
            <Link href="/dashboard" className="text-primary hover:underline">
              Open Setup →
            </Link>
          )}
        </p>
      ) : (
        <div className="mt-3 rounded-xl border border-border bg-card p-4 sm:p-5">
          <p className="text-xs text-muted-foreground">
            {goal.metric}, per week · data to {fmtDay(goal.lastDay)}
          </p>
          <ImpactChart goal={goal} color={color} />
          {goal.readings.length > 0 && <Readings readings={goal.readings} />}
          {goal.pages && (goal.pages.gained.length > 0 || goal.pages.lost.length > 0) && <PageMoves pages={goal.pages} />}
          <ShipList ships={goal.ships} />
        </div>
      )}
    </section>
  );
}

function ImpactChart({ goal, color }: { goal: GoalImpact; color: DashColor }) {
  const pts = goal.weekly;
  const values = pts.map((p) => p.value ?? 0);
  if (!pts.length || !values.some((v) => v > 0)) {
    return <p className="my-6 text-sm text-muted-foreground">Nothing to chart yet.</p>;
  }
  const W = 720;
  const H = 170;
  const L = 8;
  const R = 8;
  const T = 18;
  const B = 22;
  const pw = W - L - R;
  const ph = H - T - B;
  const max = Math.max(...values) * 1.15 || 1;
  const n = pts.length;
  const x = (i: number) => L + (pw * i) / Math.max(1, n - 1);
  const y = (v: number) => T + ph - (v / max) * ph;
  // Each week is drawn at its last day, so the newest point is yesterday and a
  // ship sits where its day falls along that axis.
  const DAY = 86_400_000;
  const endOf = (i: number) => Date.parse(`${pts[i].start}T00:00:00Z`) + 6 * DAY;
  const firstT = endOf(0);
  const lastT = endOf(n - 1);
  const xForDay = (iso: string) => L + (pw * (Date.parse(`${iso}T00:00:00Z`) - firstT)) / Math.max(1, lastT - firstT);
  const endLabel = (i: number) => fmtDay(new Date(endOf(i)).toISOString().slice(0, 10));
  const defined = pts.map((p, i) => ({ ...p, i })).filter((p) => p.value != null);
  const line = defined.map((p, k) => `${k ? "L" : "M"}${x(p.i).toFixed(1)} ${y(p.value!).toFixed(1)}`).join(" ");
  const area = defined.length
    ? `${line} L${x(defined[defined.length - 1].i).toFixed(1)} ${T + ph} L${x(defined[0].i).toFixed(1)} ${T + ph} Z`
    : "";
  const ticks = [0, Math.round((n - 1) / 2), n - 1];
  // Ship markers, oldest first; one that would touch its neighbour drops a row.
  const markers = goal.ships
    .map((s, idx) => ({ s, idx, sx: xForDay(s.date), row: 0 }))
    .filter((m) => m.sx >= L - 1 && m.sx <= W - R + 1)
    .sort((a, b) => a.sx - b.sx);
  for (let i = 1; i < markers.length; i++) {
    if (markers[i].sx - markers[i - 1].sx < 15) markers[i].row = markers[i - 1].row === 0 ? 1 : 0;
  }

  return (
    // Phones scroll the chart sideways inside its card rather than shrinking its labels to nothing.
    <div className="-mx-1 mt-2 overflow-x-auto px-1">
    <svg viewBox={`0 0 ${W} ${H}`} className="h-44 w-full min-w-[540px]" role="img" aria-label={`${goal.metric} per week over ${n} weeks, with ship dates marked`}>
      <line x1={L} x2={W - R} y1={T + ph} y2={T + ph} stroke="currentColor" className="text-border" />
      {markers.map(({ s, idx, sx, row }) => {
        const cy = T - 8 + row * 16;
        return (
          <g key={s.date}>
            <title>{`${idx + 1}. ${fmtDay(s.date)}: ${s.titles.join("; ")}`}</title>
            <line x1={sx} x2={sx} y1={cy + 7} y2={T + ph} stroke="currentColor" strokeDasharray="3 3" className="text-muted-foreground/60" />
            <circle cx={sx} cy={cy} r={7} fill="hsl(var(--background))" stroke="currentColor" className="text-muted-foreground/60" />
            <text x={sx} y={cy + 3} textAnchor="middle" fontSize="9" className="fill-foreground font-medium">
              {idx + 1}
            </text>
          </g>
        );
      })}
      {area && <path d={area} fill={dashTint(color, 16)} />}
      <path d={line} fill="none" stroke={dashVar[color]} strokeWidth={2} strokeLinejoin="round" />
      {defined.map((p) => (
        <circle key={p.start} cx={x(p.i)} cy={y(p.value!)} r={3} fill={dashVar[color]}>
          <title>{`Week to ${endLabel(p.i)}: ${fmtRate(p.value)} ${goal.metric}`}</title>
        </circle>
      ))}
      {ticks.map((i) => (
        <text key={i} x={x(i)} y={H - 6} fontSize="10" textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"} className="fill-muted-foreground">
          {endLabel(i)}
        </text>
      ))}
    </svg>
    </div>
  );
}

function Readings({ readings }: { readings: Reading[] }) {
  const tone = (d: Reading["direction"]) => (d === "up" ? "text-success" : d === "down" ? "text-danger" : "text-muted-foreground");
  return (
    <dl className="mt-3 grid grid-cols-1 gap-3 border-t border-border/60 pt-3 sm:grid-cols-3">
      {readings.map((r) => (
        <div key={r.label}>
          <dt className="text-xs text-muted-foreground">{r.label}</dt>
          <dd className="mt-0.5 tabular-nums">
            <span className="font-semibold">{r.cur}</span>{" "}
            <span className={cn("text-xs", tone(r.direction))}>from {r.prev}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

function PageMoves({ pages }: { pages: NonNullable<GoalImpact["pages"]> }) {
  const list = (title: string, rows: typeof pages.gained, cls: string) =>
    rows.length > 0 && (
      <div>
        <p className="text-xs font-medium text-muted-foreground">{title}</p>
        <ul className="mt-1 flex flex-col gap-1 text-sm">
          {rows.map((r) => (
            <li key={r.path} className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 truncate font-mono text-xs">{r.path}</span>
              <span className={cn("shrink-0 tabular-nums text-xs", cls)}>
                {r.prev} → {r.cur}
              </span>
            </li>
          ))}
        </ul>
      </div>
    );
  return (
    <div className="mt-3 grid grid-cols-1 gap-4 border-t border-border/60 pt-3 sm:grid-cols-2">
      {list("Pages that gained clicks", pages.gained, "text-success")}
      {list("Pages that lost clicks", pages.lost, "text-danger")}
    </div>
  );
}

function ShipList({ ships }: { ships: ShipResult[] }) {
  if (!ships.length) return null;
  return (
    <div className="mt-3 border-t border-border/60 pt-3">
      <p className="text-xs font-medium text-muted-foreground">What shipped · 14 days before → after</p>
      <ol className="mt-2 flex flex-col divide-y divide-border/60">
        {ships.map((s, idx) => {
          const change = fmtChange(s.change);
          return (
            <li key={s.date} className="flex flex-wrap items-start gap-x-3 gap-y-1 py-2.5">
              <span className="flex size-5 shrink-0 items-center justify-center rounded-full border border-border text-[10px] font-medium">{idx + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="text-sm">
                  <span className="font-medium">{fmtDay(s.date)}</span>
                  <span className="text-muted-foreground"> · {s.titles.join(" · ")}</span>
                </p>
                <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                  {fmtRate(s.before)} → {fmtRate(s.after)}
                  {change && <span className="ml-1">({change})</span>}
                  {s.afterDays < 14 && <span> · {s.afterDays} {s.afterDays === 1 ? "day" : "days"} of data after so far</span>}
                </p>
              </div>
              <VerdictChip verdict={s.verdict} />
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function HowToRead() {
  return (
    <section className="mt-12 rounded-xl border border-border bg-card/50 p-5 text-sm text-muted-foreground">
      <h2 className="font-semibold text-foreground">How to read this</h2>
      <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-5">
        <li>
          <span className="text-foreground">Up / Down</span> means the number moved by 15% or more. Smaller moves read as no clear
          change.
        </li>
        <li>
          <span className="text-foreground">Too early</span>: fewer than 7 days of data since it shipped.{" "}
          <span className="text-foreground">Too little data</span>: fewer than 20 events across both windows, so a change is
          likely noise.
        </li>
        <li>Changes for the same goal shipped within 14 days of each other overlap. Read them together, not one by one.</li>
        <li>Search lags about 3 days behind Google. Everything else runs to yesterday.</li>
        <li>
          New changes are added to the list in <code className="text-foreground">lib/impact-ships.ts</code> as they ship.
        </li>
      </ul>
      <Link href="/dashboard/analytics" className="mt-3 inline-flex items-center gap-1 text-primary hover:underline">
        Day-to-day analytics <ArrowRight className="size-3.5" />
      </Link>
    </section>
  );
}
