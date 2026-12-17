import Link from "next/link";
import { showcaseOnly } from "@/lib/showcase";
import { Shuffle } from "lucide-react";
import { ListingCard } from "@/components/listing-card";
import { TrackedLink } from "@/components/tracked-link";
import { getListedSites } from "@/lib/listed";
import { getListingViews, getOutboundClicks } from "@/lib/data";
import { categoryLabel } from "@/lib/config";
import { dailyShuffle } from "@/lib/rotate";

/**
 * "Projects worth a look" at the end of a blog post: four owner-verified
 * listings from the directory (from the post's category when it has one),
 * so readers who arrive from Google have somewhere to go next. Picked from
 * the 12 getting the most attention this week, then rotated daily per post,
 * so it isn't always the same four.
 */
const POOL = 12;
const SHOW = 4;

export async function BlogProjects({ slug, category }: { slug: string; category?: string }) {
  const [all, visits, weekVisits, weekViews] = await Promise.all([
    getListedSites(),
    getOutboundClicks(),
    getOutboundClicks(7),
    getListingViews(7),
  ]);
  const verified = showcaseOnly(all).filter((l) => l.ownerVerified);
  const inCategory = category ? verified.filter((l) => l.category === category) : [];
  // A category needs enough projects to fill the row; otherwise use the whole directory.
  const pool = inCategory.length >= SHOW ? inCategory : verified;
  if (pool.length === 0) return null;

  const score = (h: string) => (weekVisits.get(h) ?? 0) * 3 + (weekViews.get(h) ?? 0);
  const top = [...pool].sort((a, b) => score(b.host) - score(a.host) || (a.createdAt < b.createdAt ? 1 : -1)).slice(0, POOL);
  const picks = dailyShuffle(top, `blog:${slug}`).slice(0, SHOW);
  const scoped = pool === inCategory && category;

  return (
    <section aria-labelledby="blog-projects" className="mt-12">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        <div>
          <h2 id="blog-projects" className="text-lg font-semibold tracking-tight">
            {scoped ? `${categoryLabel(category)} projects worth a look` : "Projects worth a look"}
          </h2>
          <p className="text-sm text-muted-foreground">Owner-verified, from the RealRank directory.</p>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <TrackedLink
            event="random_project_click"
            label="blog"
            href={scoped ? `/random-project?category=${category}` : "/random-project"}
            className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
          >
            <Shuffle className="size-3.5" /> Random project
          </TrackedLink>
          <Link href={scoped ? `/listed?category=${category}` : "/listed"} className="text-primary hover:underline">
            Browse all →
          </Link>
          <TrackedLink event="blog_list_click" label={slug} href="/submit" className="text-primary hover:underline">
            List yours
          </TrackedLink>
        </div>
      </div>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {picks.map((l) => (
          <ListingCard key={l.host} listing={l} visits={visits.get(l.host) ?? 0} surface="blog" compact />
        ))}
      </ul>
    </section>
  );
}
