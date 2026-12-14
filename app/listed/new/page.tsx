import type { Metadata } from "next";
import Link from "next/link";
import { getListedSites } from "@/lib/listed";
import { siteConfig } from "@/lib/config";
import { countByDay, dayLabel } from "@/lib/listing-dates";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "New projects by day",
  description: `Every day's new projects in the ${siteConfig.name} directory, from today back to the day it opened.`,
  alternates: { canonical: "/listed/new" },
};

/**
 * The directory's calendar: every day that has new listings, newest first,
 * grouped by month, each linking to that day's permanent page.
 */
export default async function NewByDayPage() {
  const days = countByDay(await getListedSites());
  const months: { key: string; label: string; total: number; days: typeof days }[] = [];
  for (const d of days) {
    const key = d.day.slice(0, 7);
    let m = months[months.length - 1];
    if (!m || m.key !== key) {
      m = {
        key,
        label: new Date(`${key}-01T00:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" }),
        total: 0,
        days: [],
      };
      months.push(m);
    }
    m.total += d.count;
    m.days.push(d);
  }

  return (
    <section className="container max-w-5xl py-8">
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <Link href="/listed" className="hover:text-foreground">
          Directory
        </Link>{" "}
        › <span className="text-foreground">By day</span>
      </nav>
      <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">New projects by day</h1>
      <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
        Every project in the directory, filed under the day it was listed. Each day has its own page that never
        changes, so you can always find a project again.
      </p>

      {months.length === 0 ? (
        <p className="mt-8 text-sm text-muted-foreground">
          Nothing listed yet.{" "}
          <Link href="/submit" className="text-primary hover:underline">
            List the first project
          </Link>
          .
        </p>
      ) : (
        <div className="mt-8 flex flex-col gap-8">
          {months.map((m) => (
            <section key={m.key} aria-labelledby={`m-${m.key}`}>
              <h2 id={`m-${m.key}`} className="mb-3 flex items-baseline gap-2 text-sm font-semibold">
                {m.label}
                <span className="font-normal tabular-nums text-muted-foreground">{m.total.toLocaleString("en-US")} projects</span>
              </h2>
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
                {m.days.map((d) => (
                  <li key={d.day}>
                    <Link
                      href={`/listed/new/${d.day}`}
                      className="flex flex-col rounded-lg border border-border bg-card px-3 py-2 text-sm transition-colors hover:border-primary/50"
                    >
                      <span className="font-medium">{dayLabel(d.day)}</span>
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {d.count} {d.count === 1 ? "project" : "projects"}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </section>
  );
}
