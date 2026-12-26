"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Check, ArrowRight, ChevronDown, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CopyField } from "@/components/copy-field";
import { VerifyListing } from "@/components/verify-listing";
import { ShareListing } from "@/components/share-listing";
import { PlanCompare } from "@/components/plan-compare";
import {
  categories,
  siteConfig,
  PRICING_OPTIONS,
  PLATFORM_OPTIONS,
  PRICING_LABELS,
  PLATFORM_LABELS,
} from "@/lib/config";
import { track, withSourceMeta } from "@/lib/track";
import { TrackedLink } from "@/components/tracked-link";
import { PageSponsorRow } from "@/components/page-sponsor-row";
import type { PageSponsorAd } from "@/lib/page-sponsor-terms";
import { HEARD_FROM_OPTIONS } from "@/lib/heard-from";
import { cn } from "@/lib/utils";

type Phase = "form" | "done";

/** The Spotlight offer /api/list returns with a new listing (see spotlightOffer there). */
interface SpotlightOffer {
  spotlightUrl: string | null;
  boostUrl: string | null;
  joinedThisWeek: number;
  slotsLeft: number;
  nextOpens: string | null;
  /** Offer terms from lib/spotlight.ts, so the prices are never duplicated here. */
  terms: { days: number; slots: number; spotlight: string; boost: string };
}

/** Keep in step with DESC_MIN in lib/listed.ts — the server enforces it too. */
const DESC_MIN = 100;

/**
 * The open "$0 listing" form. Posts to /api/list (spam guards + honeypot live
 * server-side). Listing is free and does not require the badge; on success it
 * shows the permanent link and the badge/verify panel (<VerifyListing />),
 * which earns a dofollow verified checkmark — short of connecting Search
 * Console for a full ranked spot. That panel also lives on /listed/<host>,
 * because adding the badge means leaving this page and shipping a change.
 */
export function SubmitForm({ sponsorAds = [] }: { sponsorAds?: PageSponsorAd[] } = {}) {
  const [phase, setPhase] = useState<Phase>("form");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // "ranked" = already verified on the board: the owner adds it from the dashboard.
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [host, setHost] = useState<string>("");
  const [name, setName] = useState<string>("");
  const [category, setCategory] = useState<string>("");
  const [offer, setOffer] = useState<SpotlightOffer | null>(null);
  // Inline "name already taken" hint, checked when the name field loses focus.
  const [nameTaken, setNameTaken] = useState<string | null>(null);

  async function checkName(value: string) {
    const v = value.trim();
    if (v.length < 2) return setNameTaken(null);
    try {
      const res = await fetch(`/api/list?name=${encodeURIComponent(v)}`);
      const data = (await res.json()) as { available: boolean; message?: string };
      setNameTaken(data.available ? null : (data.message ?? "That name is already taken."));
    } catch {
      setNameTaken(null); // the submit-time check still applies
    }
  }
  // Index into SUBMIT_STAGES while the request runs (it can take ~30s+).
  const [stage, setStage] = useState(0);
  // Only URL + name + pitch show up front; the rest (all optional) stay tucked
  // behind a toggle so the form reads as a 30-second task, not a 7-field wall.
  const [showMore, setShowMore] = useState(false);
  // Controlled only for the live character counter; the value still submits.
  const [desc, setDesc] = useState("");
  const [platforms, setPlatforms] = useState<string[]>([]);
  const [heardFrom, setHeardFrom] = useState("");

  // Submitting runs a liveness check and an AI review, which can take half a
  // minute. A bare spinner reads as "hung" — so narrate what's happening.
  useEffect(() => {
    if (!pending) return;
    setStage(0);
    const t1 = setTimeout(() => setStage(1), 7000);
    const t2 = setTimeout(() => setStage(2), 20000);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [pending]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setErrorCode(null);
    setPending(true);
    const fd = new FormData(e.currentTarget);
    const payload = {
      url: String(fd.get("url") ?? ""),
      name: String(fd.get("name") ?? ""),
      tagline: String(fd.get("tagline") ?? ""),
      description: String(fd.get("description") ?? ""),
      category: String(fd.get("category") ?? ""),
      alternativeTo: String(fd.get("alternativeTo") ?? ""),
      pricing: String(fd.get("pricing") ?? ""),
      platforms,
      details: String(fd.get("details") ?? ""),
      email: String(fd.get("email") ?? ""),
      heardFrom,
      heardFromOther: String(fd.get("heardFromOther") ?? ""),
      company: String(fd.get("company") ?? ""), // honeypot
    };
    try {
      const res = await fetch("/api/list", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        ok: boolean;
        host?: string | null;
        error?: string;
        code?: string;
        offer?: SpotlightOffer | null;
      };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
        setErrorCode(data.code ?? null);
        setPending(false);
        return;
      }
      track("listing_created", data.host ?? undefined);
      setHost(data.host ?? "");
      setName(payload.name);
      setCategory(payload.category);
      setOffer(data.offer ?? null);
      setPhase("done");
    } catch {
      setError("Couldn't reach the server. Please try again.");
    }
    setPending(false);
  }

  if (phase === "done") {
    return <ListedSuccess host={host} name={name} category={category} offer={offer} sponsorAds={sponsorAds} />;
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      {/* Honeypot: hidden from users, tempting to bots. */}
      <input
        type="text"
        name="company"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="absolute left-[-9999px] h-0 w-0 opacity-0"
      />

      <Field label="Website URL" hint="The site you want listed.">
        <input
          name="url"
          type="text"
          required
          inputMode="url"
          placeholder="yourdomain.com"
          className={inputClass}
        />
      </Field>

      <Field label="Project name" hint="Must be unique on RealRank.">
        <input
          name="name"
          type="text"
          required
          maxLength={80}
          placeholder="RealRank"
          className={inputClass}
          aria-invalid={nameTaken ? true : undefined}
          aria-describedby="name-taken"
          onBlur={(e) => checkName(e.currentTarget.value)}
          onChange={() => nameTaken && setNameTaken(null)}
        />
        <p id="name-taken" role="status" aria-live="polite" className="text-sm text-danger empty:hidden">
          {nameTaken}
        </p>
      </Field>

      <Field label="One-line pitch" hint="Needed to appear on the homepage, in New today and in Trending.">
        <input
          name="tagline"
          type="text"
          maxLength={120}
          placeholder="The organic-growth leaderboard for real websites."
          className={inputClass}
        />
      </Field>

      <Field label="Description" hint="What it does, who it's for, and one thing that makes it different. Two or three full sentences help this page appear in Google search.">
        <textarea
          name="description"
          required
          minLength={DESC_MIN}
          maxLength={400}
          rows={4}
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
          placeholder="RealRank ranks websites by verified organic-search growth from real Google Search Console clicks — not estimates or votes. Built for indie founders who want proof their SEO is actually working."
          className={textareaClass}
        />
        <span
          className={cn(
            "self-end text-xs tabular-nums",
            desc.trim().length >= DESC_MIN ? "text-success" : "text-muted-foreground",
          )}
        >
          {desc.trim().length}/{DESC_MIN} min
        </span>
      </Field>

      <Field label="Category" hint="What it does for people, not what it's built with.">
        <select name="category" required defaultValue="" className={inputClass}>
          <option value="" disabled>
            Choose a category
          </option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.label}
            </option>
          ))}
        </select>
      </Field>

      {/* Pricing and platforms stay visible (optional): with a category and a
          full description they are what lets a project page into Google search
          (lib/indexing.ts), and each takes one tap. */}
      <Field label="Pricing" hint="Optional. Helps this page appear in Google search.">
        <select name="pricing" defaultValue="" className={inputClass}>
          <option value="">Not specified</option>
          {PRICING_OPTIONS.map((p) => (
            <option key={p} value={p}>{PRICING_LABELS[p]}</option>
          ))}
        </select>
      </Field>

      <Field label="Platforms" hint="Optional. Where it runs; helps this page appear in Google search.">
        <div className="flex flex-wrap gap-2">
          {PLATFORM_OPTIONS.map((p) => {
            const on = platforms.includes(p);
            return (
              <button
                key={p}
                type="button"
                aria-pressed={on}
                onClick={() =>
                  setPlatforms((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]))
                }
                className={cn(
                  "rounded-full border px-3 py-1 text-sm transition-colors",
                  on
                    ? "border-primary bg-primary/10 font-medium text-primary"
                    : "border-border text-muted-foreground hover:text-foreground",
                )}
              >
                {PLATFORM_LABELS[p]}
              </button>
            );
          })}
        </div>
      </Field>

      {/* Email stays visible (optional): it's how a lister gets their link and
          verify steps, and the only way to reach them again. */}
      <Field label="Email" hint="Optional — we'll send your permanent link, verify steps and occasional updates about your listing.">
        <input name="email" type="email" placeholder="you@company.com" className={inputClass} />
      </Field>

      {/* Optional, one tap: tells us which channels bring makers in. Counted
          as an aggregate only (lib/heard-from.ts). */}
      <Field label="How did you hear about RealRank?" hint="Optional">
        <select
          name="heardFrom"
          value={heardFrom}
          onChange={(e) => setHeardFrom(e.target.value)}
          className={inputClass}
        >
          <option value="">Choose one</option>
          {HEARD_FROM_OPTIONS.map((o) => (
            <option key={o.key} value={o.key}>
              {o.label}
            </option>
          ))}
        </select>
      </Field>
      {heardFrom === "other" && (
        <Field label="Where?" hint="Optional">
          <input name="heardFromOther" type="text" maxLength={40} placeholder="e.g. Indie Hackers" className={inputClass} />
        </Field>
      )}

      {/* Everything below is optional. Hidden by default so the form stays
          short; inputs stay mounted (hidden) so their values still submit. */}
      <div className={showMore ? "flex flex-col gap-4" : "hidden"}>
        <Field label="Alternative to" hint="A tool yours replaces, e.g. Notion.">
          <input
            name="alternativeTo"
            type="text"
            maxLength={60}
            placeholder="Notion"
            className={inputClass}
          />
        </Field>

        <Field label="Details" hint="Key features, integrations, anything else buyers should know.">
          <textarea name="details" maxLength={1000} rows={4} className={textareaClass} />
        </Field>

      </div>

      {!showMore && (
        <button
          type="button"
          onClick={() => setShowMore(true)}
          className="inline-flex items-center gap-1.5 self-start text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronDown className="size-4" />
          Add an alternative and details{" "}
          <span className="font-normal text-muted-foreground/70">(optional)</span>
        </button>
      )}

      {error && (
        <p className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
          {error}
          {errorCode === "ranked" && (
            <>
              {" "}
              <Link href="/dashboard#directory" className="font-medium underline underline-offset-2">
                Go to your dashboard →
              </Link>
            </>
          )}
        </p>
      )}

      <Button type="submit" size="lg" disabled={pending} className="mt-1">
        {pending ? (
          <>
            <Loader2 className="size-4 animate-spin" /> Listing…
          </>
        ) : (
          <>
            List my project — free <ArrowRight className="size-4" />
          </>
        )}
      </Button>
      {pending && (
        <p aria-live="polite" className="text-center text-sm text-muted-foreground">
          {SUBMIT_STAGES[stage]}
        </p>
      )}
      <p className="text-center text-xs text-muted-foreground">
        Free forever · no account needed · you get a permanent link
      </p>
    </form>
  );
}

function ListedSuccess({
  host,
  name,
  category,
  offer,
  sponsorAds,
}: {
  host: string;
  name: string;
  category: string;
  offer: SpotlightOffer | null;
  sponsorAds: PageSponsorAd[];
}) {
  const categoryName = categories.find((c) => c.slug === category)?.label ?? null;
  const permalink = `${siteConfig.url}/listed/${host}`;
  const badge = `<a href="${permalink}" target="_blank" rel="noopener">Listed on ${siteConfig.name} →</a>`;

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-xl border border-success/30 bg-success/10 p-5 text-center">
        <Check className="mx-auto size-7 text-success" />
        <p className="mt-2 text-lg font-semibold">You&apos;re listed.</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {host} is on the board with a permanent link.
        </p>
      </div>

      {/* Permanent link */}
      <div>
        <p className="text-sm font-medium">Your permanent link</p>
        <CopyField value={permalink} mono event="permalink_copy" />
        <Link href={`/listed/${host}`} className="mt-2 inline-flex items-center gap-1 text-sm text-primary hover:underline">
          View your listing <ArrowRight className="size-3.5" />
        </Link>
      </div>

      {/* Peak intent: the moment they've listed is when being seen matters most. */}
      {host && <SpotlightOfferCard host={host} name={name || host} offer={offer} />}

      {/* ...and when they're likeliest to share. Every share is free
          distribution: other makers see it and list theirs. */}
      {host && (
        <div className="rounded-xl border border-border bg-card p-5">
          <p className="font-semibold">Tell people you&apos;re listed</p>
          <p className="mt-1 text-sm text-muted-foreground">
            A quick post sends your followers to {name || host}, and your listing link counts as a backlink.
          </p>
          <ShareListing url={permalink} name={name || host} className="mt-3" maker />
        </div>
      )}

      {/* Badge → verify ownership (optional). The same panel the listing page
          shows, so an owner who comes back later finds it in both places. */}
      <VerifyListing host={host} />

      {/* Upgrade path */}
      <div className="rounded-xl border border-dashed border-primary/40 bg-primary/[0.05] p-5 text-center">
        <p className="font-medium">Want a real, ranked spot?</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Connect Google Search Console (read-only) and your verified organic momentum ranks you on the main board.
        </p>
        <Button asChild className="mt-3">
          <Link href="/login" onClick={() => track("connect_click", "listed_success")}>
            Get a verified rank <ArrowRight className="size-4" />
          </Link>
        </Button>
        <p className="mt-3 text-xs text-muted-foreground">
          Curious first?{" "}
          <Link href="/rank-preview" className="font-medium text-primary hover:underline">
            See where you&apos;d rank in 30 seconds
          </Link>{" "}
          from a Search Console export — private, nothing saved.
        </p>
      </div>

      {/* Last, once their own next steps are done: where the project now shows
          up, and the pages makers come back to. */}
      <div>
        <p className="text-sm font-medium">Where people find {name || host}</p>
        <ul className="mt-2 grid gap-2 sm:grid-cols-2">
          {categoryName && (
            <ExploreLink
              href={`/best/${category}`}
              label="category"
              title={`${categoryName} projects`}
              body="Your category page, ordered by what people visit."
            />
          )}
          <ExploreLink
            href="/listed/trending"
            label="trending_week"
            title="Last week's top 10"
            body="The most visited projects of the week, posted every Monday."
          />
          {categoryName && (
            <ExploreLink
              href={`/best/fastest-growing/${category}`}
              label="fastest_growing"
              title={`Fastest-growing ${categoryName} sites`}
              body="Verified Google traffic. Connect Search Console to join."
            />
          )}
          <ExploreLink
            href="/launches"
            label="launches"
            title="This week's climbers"
            body="Launches and the sites climbing fastest on real Google traffic."
          />
        </ul>
      </div>

      <PageSponsorRow ads={sponsorAds} />
    </div>
  );
}

function ExploreLink({ href, label, title, body }: { href: string; label: string; title: string; body: string }) {
  return (
    <li>
      <TrackedLink
        href={href}
        event="success_explore_click"
        label={label}
        className="group flex h-full flex-col rounded-lg border border-border bg-card px-3.5 py-2.5 transition-colors hover:border-primary/50"
      >
        <span className="inline-flex items-center gap-1 text-sm font-medium group-hover:text-primary">
          {title} <ArrowRight className="size-3.5" />
        </span>
        <span className="mt-0.5 text-xs text-muted-foreground">{body}</span>
      </TrackedLink>
    </li>
  );
}

/**
 * The Spotlight offer, right after listing: why it matters (how many projects
 * joined this week), two one-click checkouts, and the integrity line. Falls back
 * to the booking page when checkout isn't configured or the offer didn't load.
 */
function SpotlightOfferCard({ host, name, offer }: { host: string; name: string; offer: SpotlightOffer | null }) {
  const booking = `/spotlight?host=${encodeURIComponent(host)}`;
  const OFFER = offer?.terms ?? null;
  const spotlightHref = offer?.spotlightUrl ?? booking;
  const boostHref = offer?.boostUrl ?? null;
  const start = offer?.nextOpens
    ? new Date(offer.nextOpens).toLocaleDateString("en-US", { month: "short", day: "numeric" })
    : null;
  return (
    <div className="rounded-xl border border-primary/40 bg-primary/[0.05] p-5">
      <p className="inline-flex items-center gap-2 font-semibold">
        <Sparkles className="size-4 text-primary" /> Get {name} seen this week
      </p>
      <p className="mt-1.5 text-sm text-muted-foreground">
        {offer && offer.joinedThisWeek > 1
          ? `${offer.joinedThisWeek} projects joined the directory in the last 7 days, so a new listing slides down fast. `
          : "New listings slide down the directory as others join. "}
        Keep {name} at the top of the directory, its category page and the homepage for{" "}
        {OFFER ? `${OFFER.days} days` : "a week"}. Launching now? The Launch boost puts it in our emails and on X too.
      </p>
      <PlanCompare
        className="mt-5"
        recommended="boost"
        recommendedLabel="Recommended for new launches"
        ctas={{
          spotlight: (
            <Button asChild variant={boostHref && OFFER ? "outline" : "default"} className="w-full">
              <a
                href={spotlightHref}
                onClick={(e) => {
                  e.currentTarget.href = withSourceMeta(e.currentTarget.href);
                  track(offer?.spotlightUrl ? "spotlight_checkout_click" : "spotlight_click", "listed_success");
                }}
              >
                {offer?.spotlightUrl && OFFER ? `Pay ${OFFER.spotlight}` : "Book a Spotlight"}
              </a>
            </Button>
          ),
          ...(boostHref &&
            OFFER && {
              boost: (
                <Button asChild className="w-full">
                  <a
                    href={boostHref}
                    onClick={(e) => {
                      e.currentTarget.href = withSourceMeta(e.currentTarget.href);
                      track("boost_checkout_click", "listed_success");
                    }}
                  >
                    Pay {OFFER.boost}
                  </a>
                </Button>
              ),
            }),
        }}
      />
      <p className="mt-3 text-xs text-muted-foreground">
        {start
          ? `All slots are taken right now: book today and it starts ${start}. `
          : offer
            ? `${offer.slotsLeft} of ${offer.terms.slots} slots open now. `
            : ""}
        One payment, no subscription. Labelled &ldquo;Sponsored&rdquo;, never affects rank.
      </p>
    </div>
  );
}

/** Narration for the slow submit step (liveness check → AI review → save). */
const SUBMIT_STAGES = [
  "Checking your site is live…",
  "Reviewing your listing…",
  "Almost there — saving your listing…",
] as const;

const inputClass =
  "h-11 w-full rounded-md border border-input bg-background px-3 text-sm outline-none ring-ring focus-visible:ring-2";

const textareaClass =
  "w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm outline-none ring-ring focus-visible:ring-2";

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">
        {label}
        {hint && <span className="ml-2 font-normal text-muted-foreground">{hint}</span>}
      </span>
      {children}
    </label>
  );
}
