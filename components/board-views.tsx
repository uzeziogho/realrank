"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Tabs for the two things you can explore, kept apart so each reads as one
 * place sliced different ways:
 * - the directory (projects anyone can list): all projects, new by day, alternatives;
 * - the verified leaderboard (sites ranked by real Search Console clicks):
 *   top, fastest-growing, movers, underdogs, launches.
 * Each set ends with a link across to the other.
 */
const DIRECTORY = [
  { href: "/listed", label: "All projects", exact: true },
  { href: "/listed/trending", label: "Top 10 last week" },
  { href: "/listed/new", label: "New by day" },
  { href: "/alternatives-to", label: "Alternatives" },
] as const;

const BOARD = [
  { href: "/leaderboard", label: "Top", exact: true },
  { href: "/best/fastest-growing", label: "Fastest-growing" },
  { href: "/movers", label: "Movers" },
  { href: "/underdogs", label: "Underdogs" },
  { href: "/launches", label: "Launches" },
] as const;

export function BoardViews({ className, set }: { className?: string; set?: "directory" | "board" }) {
  const pathname = usePathname();
  const which = set ?? (pathname.startsWith("/listed") || pathname.startsWith("/alternatives-to") ? "directory" : "board");
  const views = which === "directory" ? DIRECTORY : BOARD;
  const across = which === "directory" ? { href: "/leaderboard", label: "Verified leaderboard" } : { href: "/listed", label: "Project directory" };

  return (
    <nav
      aria-label={which === "directory" ? "Directory views" : "Leaderboard views"}
      className={cn("-mx-6 flex items-center gap-1.5 overflow-x-auto px-6 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 sm:pb-0", className)}
    >
      {views.map((v) => {
        const active = "exact" in v && v.exact ? pathname === v.href : pathname === v.href || pathname.startsWith(`${v.href}/`);
        return (
          <Link
            key={v.href}
            href={v.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
              active ? "border-primary/40 bg-primary/10 text-primary" : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            {v.label}
          </Link>
        );
      })}
      <Link
        href={across.href}
        className="inline-flex shrink-0 items-center gap-1 px-2 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        {across.label} <ArrowRight className="size-3.5" />
      </Link>
    </nav>
  );
}
