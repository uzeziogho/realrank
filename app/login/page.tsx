import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Activity, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SignupButton } from "@/components/signup-button";
import { safeNextPath } from "@/lib/utils";
import { WaitlistForm } from "@/components/waitlist-form";
import { getOptionalUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { siteConfig } from "@/lib/config";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
};

const ERROR_MESSAGES: Record<string, string> = {
  not_configured: "The Google connection isn't fully configured yet. Please try again shortly.",
  start_failed: "Couldn't start the Google connection. Please try again.",
  signin_failed: "The Google connection didn't complete. Please try again.",
  bad_state: "This link expired. Please try connecting again.",
  exchange_failed: "Google authorization failed. Please try again.",
  no_id_token: "Google didn't return the expected details. Please try again.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const sp = await searchParams;
  // Where to land after signing in (e.g. the listing they were trying to edit).
  const next = safeNextPath(sp.next);
  // Already connected? Go straight there.
  const user = await getOptionalUser();
  if (user) redirect(next ?? "/dashboard");

  const errorKey = sp.error;
  const errorMessage = errorKey ? ERROR_MESSAGES[errorKey] ?? "Something went wrong. Please try again." : null;
  const ready = isSupabaseConfigured() && Boolean(process.env.GOOGLE_CLIENT_ID);
  // Arriving to claim or edit a listing: a plain Google sign-in is enough, so
  // lead with that instead of asking for Search Console access.
  const claiming = Boolean(next?.startsWith("/listed/"));

  if (claiming) {
    return (
      <div className="container flex min-h-[70vh] items-center justify-center py-16">
        <div className="w-full max-w-sm text-center">
          <span className="mx-auto mb-5 flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Activity className="size-6" />
          </span>
          <h1 className="text-2xl font-bold tracking-tight">Sign in to edit your listing</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Sign in with Google to claim your project and edit its description, pricing and
            details. We only see your name and email address.
          </p>

          {errorMessage && (
            <p className="mt-6 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
              {errorMessage}
            </p>
          )}

          <div className="mt-8">
            {ready ? (
              <SignupButton next={next} mode="basic" />
            ) : (
              <Button size="lg" className="w-full" disabled>
                Sign in with Google
              </Button>
            )}
          </div>

          <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <ShieldCheck className="size-3.5 text-primary" />
            No Search Console access, no password.
          </p>

          <div className="mx-auto mt-8 max-w-xs border-t border-border pt-5">
            <p className="text-xs text-muted-foreground">
              Want a verified rank too? Connecting Search Console (read-only) also signs you in.
            </p>
            <div className="mt-3">
              {ready && <SignupButton next={next} variant="outline" />}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container flex min-h-[70vh] items-center justify-center py-16">
      <div className="w-full max-w-sm text-center">
        <span className="mx-auto mb-5 flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <Activity className="size-6" />
        </span>
        <h1 className="text-2xl font-bold tracking-tight">
          Get a verified rank
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Connect Google Search Console (read-only) to verify your organic clicks
          and take your spot on the leaderboard — free. Already connected? The
          same button signs you back in. No passwords.
        </p>

        {errorMessage && (
          <p className="mt-6 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
            {errorMessage}
          </p>
        )}

        <div className="mt-8">
          {ready ? (
            <SignupButton next={next} />
          ) : (
            <Button size="lg" className="w-full" disabled>
              Connect Search Console
            </Button>
          )}
        </div>

        {/* Low-friction escape hatch: not everyone is ready to grant Google
            access. Listing is free and takes seconds — capture them here. */}
        <p className="mt-4 text-sm text-muted-foreground">
          Not ready to connect Google?{" "}
          <Link href="/submit" className="font-medium text-primary hover:underline">
            List your project free
          </Link>{" "}
          and upgrade to a ranked spot later. Or{" "}
          <Link href="/rank-preview" className="font-medium text-primary hover:underline">
            preview your rank from an export
          </Link>
          .
        </p>

        <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
          <ShieldCheck className="size-3.5 text-primary" />
          Read-only access. We can never change your site.
        </p>

        {/* What happens next — removes uncertainty before the OAuth jump. */}
        <ol className="mx-auto mt-6 max-w-xs space-y-2 text-left text-sm text-muted-foreground">
          <li className="flex gap-2"><span className="font-semibold text-foreground">1.</span> Sign in with Google &amp; grant read-only Search Console access.</li>
          <li className="flex gap-2"><span className="font-semibold text-foreground">2.</span> Pick which verified properties to publish.</li>
          <li className="flex gap-2"><span className="font-semibold text-foreground">3.</span> Your real momentum appears on the board instantly.</li>
        </ol>

        {/* Pre-empt Google's "unverified app" screen so it doesn't scare people off. */}
        <details className="mx-auto mt-5 max-w-xs text-left">
          <summary className="cursor-pointer text-xs text-muted-foreground hover:text-foreground">
            Seeing a Google &quot;unverified app&quot; warning?
          </summary>
          <p className="mt-2 text-xs text-muted-foreground">
            That&apos;s expected while our Google verification is in review. It doesn&apos;t
            affect your account&apos;s safety — we only request{" "}
            <code className="text-foreground">webmasters.readonly</code>. Click{" "}
            <strong>Advanced</strong> → <strong>Go to RealRank (unsafe)</strong> to continue.
          </p>
        </details>

        {/* Not ready to connect? Capture the email. */}
        <div className="mx-auto mt-6 flex max-w-xs flex-col items-center gap-2 border-t border-border pt-5">
          <p className="text-xs text-muted-foreground">Prefer to wait? Get launch updates.</p>
          <WaitlistForm source="login" />
        </div>

        {!ready && (
          <p className="mt-4 text-xs text-muted-foreground">
            Google isn&apos;t configured on this environment yet. Set the Supabase
            and Google OAuth env vars to enable it.
          </p>
        )}
      </div>
    </div>
  );
}
