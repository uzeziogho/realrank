import type { Metadata } from "next";
import Link from "next/link";
import { Search, Compass, Flame, Trophy, Plus, Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
};

/**
 * Shown for any missing page, including a project page whose listing was
 * removed or a mistyped address. Static on purpose: crawlers hit missing pages
 * often, so this page reads nothing from the database. It gives the visitor a
 * way forward instead of a dead end: search the directory, or jump to the
 * places most people go next.
 */
export default function NotFound() {
  return (
    <div className="container max-w-xl py-16 text-center sm:py-24">
      <p className="text-sm font-medium text-muted-foreground">404</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">That page isn&apos;t here</h1>
      <p className="mt-3 text-muted-foreground">
        The link may be old, or the project may have left the directory. Search for it, or
        pick up from one of these.
      </p>

      <form action="/listed" method="get" role="search" className="mx-auto mt-8 flex max-w-md gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            name="q"
            placeholder="Search projects"
            aria-label="Search projects"
            className="h-11 w-full rounded-xl border border-border bg-card pl-10 pr-3 text-sm outline-none transition-colors focus:border-primary/50"
          />
        </div>
        <Button type="submit" className="h-11">
          Search
        </Button>
      </form>

      <div className="mx-auto mt-8 grid max-w-md grid-cols-1 gap-2 text-left sm:grid-cols-2">
        <NextLink href="/listed" icon={<Compass className="size-4" />} label="Explore the directory" />
        <NextLink href="/listed/trending" icon={<Flame className="size-4" />} label="Trending this week" />
        <NextLink href="/leaderboard" icon={<Trophy className="size-4" />} label="Verified leaderboard" />
        <NextLink href="/random-project" icon={<Shuffle className="size-4" />} label="Random project" />
      </div>

      <p className="mt-8 text-sm text-muted-foreground">
        Looking for your own project?{" "}
        <Link href="/submit" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
          <Plus className="size-3.5" />
          List it free
        </Link>
      </p>
    </div>
  );
}

function NextLink({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-2.5 rounded-xl border border-border bg-card px-4 py-3 text-sm font-medium transition-colors hover:border-primary/40 hover:bg-muted/40"
    >
      <span className="text-primary">{icon}</span>
      {label}
    </Link>
  );
}
