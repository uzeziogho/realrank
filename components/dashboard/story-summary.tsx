import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Story } from "@/lib/impact";
import { cn, formatCompact } from "@/lib/utils";

/**
 * The last 7 days as one story, step by step: people arrive, discover
 * projects, visit them, list their own, and pay. Each line links to the
 * chapter that explains it. `compact` (the Overview) links to Analytics.
 */
export function StorySummary({ story, compact = false }: { story: Story | null; compact?: boolean }) {
  if (!story?.available) return null;
  const { cur: c, prev: p } = story;
  const base = compact ? "/dashboard/analytics" : "";
  const perVisitor = c.visitors > 0 ? c.views / c.visitors : 0;
  const steps: { n: string; id: string; text: React.ReactNode; change: Change }[] = [
    {
      n: "1",
      id: "arrive",
      text: (
        <>
          <B>{formatCompact(c.visitors)}</B> {c.visitors === 1 ? "person" : "people"} visited RealRank.
        </>
      ),
      change: change(c.visitors, p.visitors),
    },
    {
      n: "2",
      id: "discover",
      text: (
        <>
          They opened <B>{formatCompact(c.views)}</B> project pages ({perVisitor.toFixed(perVisitor < 1 ? 2 : 1)} each), across{" "}
          <B>{formatCompact(c.viewedProjects)}</B> different projects.
        </>
      ),
      change: change(c.views, p.views),
    },
    {
      n: "3",
      id: "visit",
      text: (
        <>
          They visited <B>{formatCompact(c.visitedProjects)}</B> of those projects: <B>{formatCompact(c.visitsSent)}</B> visits sent.
        </>
      ),
      change: change(c.visitsSent, p.visitsSent),
    },
    {
      n: "4",
      id: "list",
      text: (
        <>
          <B>{formatCompact(c.listings)}</B> new projects were listed
          {c.verifiedListings > 0 && <>, {formatCompact(c.verifiedListings)} owner-verified</>}.
        </>
      ),
      change: change(c.listings, p.listings),
    },
    {
      n: "5",
      id: "pay",
      text: (
        <>
          <B>{formatCompact(c.checkouts)}</B> checkouts opened, <B>{c.paid}</B> paid{c.revenue > 0 && <> (${c.revenue.toLocaleString("en-US")})</>}.
        </>
      ),
      change: change(c.checkouts, p.checkouts),
    },
  ];

  return (
    <section aria-labelledby="story" className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="story" className="text-lg font-semibold tracking-tight">
          The last 7 days
        </h2>
        <p className="text-xs text-muted-foreground">to {shortDay(story.lastDay)} · vs the 7 days before</p>
      </div>
      <ol className="mt-4 flex flex-col divide-y divide-border/60">
        {steps.map((s) => (
          <li key={s.id}>
            <Link href={`${base}#${s.id}`} className="group flex items-start gap-3 py-2.5 text-sm">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 font-mono text-xs font-semibold text-primary">
                {s.n}
              </span>
              <span className="min-w-0 flex-1 text-muted-foreground">{s.text}</span>
              <ChangeChip change={s.change} />
              <ArrowRight className="mt-0.5 size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
            </Link>
          </li>
        ))}
      </ol>
      {compact && (
        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <Link href="/dashboard/analytics" className="text-primary hover:underline">
            Read the full story in Analytics →
          </Link>
          <Link href="/dashboard/impact" className="text-primary hover:underline">
            What moved it: Impact →
          </Link>
        </p>
      )}
    </section>
  );
}

function B({ children }: { children: React.ReactNode }) {
  return <strong className="font-semibold tabular-nums text-foreground">{children}</strong>;
}

type Change = { label: string; tone: "up" | "down" | "flat" } | null;

function change(cur: number, prev: number): Change {
  if (prev <= 0) return cur > 0 ? { label: "new", tone: "up" } : null;
  const r = (cur - prev) / prev;
  const p = Math.round(r * 100);
  return { label: `${p > 0 ? "+" : ""}${p}%`, tone: p >= 5 ? "up" : p <= -5 ? "down" : "flat" };
}

function ChangeChip({ change }: { change: Change }) {
  if (!change) return <span className="w-12 shrink-0" />;
  return (
    <span
      className={cn(
        "w-12 shrink-0 text-right text-xs font-medium tabular-nums",
        change.tone === "up" ? "text-success" : change.tone === "down" ? "text-danger" : "text-muted-foreground",
      )}
    >
      {change.label}
    </span>
  );
}

const shortDay = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

