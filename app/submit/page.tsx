import type { Metadata } from "next";
import { getDomainRating } from "@/lib/domain-rating";
import Link from "next/link";
import { Check } from "lucide-react";
import { SubmitForm } from "@/components/submit-form";
import { getListedSites } from "@/lib/listed";
import { siteConfig } from "@/lib/config";
import { getPageSponsors } from "@/lib/page-sponsors";

// Keep in step with the directory's cache so the social-proof count stays fresh.
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "List your project — free",
  description: `List your project on ${siteConfig.name} for free: a permanent page, a spot in the directory and real visitors. Verify with a badge, or rank with Search Console.`,
  alternates: { canonical: "/submit" },
};

const PERKS = [
  "A permanent link to your listing",
  "A spot on the public directory today",
  "Optional verified checkmark via a badge embed",
  "Upgrade to a ranked spot by connecting Search Console",
];

export default async function SubmitPage() {
  const [listed, sponsorAds, dr] = await Promise.all([getListedSites(), getPageSponsors("submit"), getDomainRating()]);
  const count = listed.length;

  return (
    <div className="container max-w-2xl py-14">
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">List your project for $0</h1>
        <p className="mx-auto mt-3 max-w-lg text-muted-foreground">
          Get on {siteConfig.name} today — no account, no card. Claim a permanent link now,
          add a badge to verify whenever you like, and connect Search Console when you&apos;re
          ready for a ranked spot.
        </p>
        {count > 0 && (
          <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-sm text-muted-foreground">
            <span className="relative flex size-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-primary" />
            </span>
            Join <strong className="font-semibold tabular-nums text-foreground">{count}</strong>{" "}
            {count === 1 ? "project" : "projects"} already listed
          </p>
        )}
        <p className="mt-3 text-xs text-muted-foreground">
          DR {dr} on Ahrefs, up from 11 —{" "}
          <Link href="/blog/ahrefs-dr4-rewards-real-traffic" className="underline-offset-2 hover:underline">
            why it rose while most directories fell
          </Link>
          . Owner-verified listings get a followed link.
        </p>
      </div>

      <ul className="mx-auto mt-8 flex max-w-md flex-col gap-2">
        {PERKS.map((p) => (
          <li key={p} className="flex items-start gap-2 text-sm text-muted-foreground">
            <Check className="mt-0.5 size-4 shrink-0 text-primary" />
            {p}
          </li>
        ))}
      </ul>

      <div className="mt-10 rounded-2xl border border-border bg-card p-6 sm:p-8">
        <SubmitForm sponsorAds={sponsorAds} />
      </div>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already listed?{" "}
        <Link href="/listed" className="text-primary hover:underline">
          See the directory
        </Link>{" "}
        or{" "}
        <Link href="/login" className="text-primary hover:underline">
          connect Search Console to get ranked
        </Link>
        .
      </p>
    </div>
  );
}
