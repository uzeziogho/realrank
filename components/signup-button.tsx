"use client";

import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

// clicks.page injects window.clicks once its t.js loads; it may be absent if the
// script is still loading or blocked, so every call is optional-chained.
declare global {
  interface Window {
    clicks?: { track: (event: string, meta?: Record<string, unknown>) => void };
  }
}

/**
 * The primary launch button on /login — RealRank's signup action (there is no
 * separate account step; the read-only Google Search Console connect is the
 * sign-up). Fires the clicks.page "signup" event, then follows the link to
 * start Google OAuth. The "read-only · ~30s" reassurance lives beside it.
 */
export function SignupButton({
  next,
  mode = "connect",
  variant = "default",
}: {
  next?: string | null;
  /** "basic": Google sign-in with name and email only (claiming a listing). */
  mode?: "connect" | "basic";
  variant?: "default" | "outline";
}) {
  const params = new URLSearchParams();
  if (mode === "basic") params.set("mode", "basic");
  if (next) params.set("next", next);
  const qs = params.toString();
  return (
    <Button asChild size="lg" variant={variant} className="w-full">
      <a
        href={`/api/auth/google/start${qs ? `?${qs}` : ""}`}
        onClick={() => window.clicks?.track(mode === "basic" ? "signin_basic" : "signup")}
      >
        {mode === "basic" ? "Sign in with Google" : "Connect Search Console"}
        <ArrowRight className="size-4" />
      </a>
    </Button>
  );
}
