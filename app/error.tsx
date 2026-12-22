"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

/**
 * Error boundary for every public page (the dashboard keeps its own). A page
 * that fails to render shows this instead of a blank "Application error"
 * screen: try again, or carry on browsing. The reference lets support find
 * the error in the logs.
 */
export default function SiteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[site] render error:", error);
  }, [error]);

  return (
    <div className="container max-w-lg py-20 text-center">
      <h1 className="text-2xl font-bold tracking-tight">This page didn&apos;t load</h1>
      <p className="mt-2 text-muted-foreground">
        Something went wrong on our side. Trying again usually fixes it.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button onClick={reset}>Try again</Button>
        <Button asChild variant="outline">
          <Link href="/listed">Explore the directory</Link>
        </Button>
      </div>
      {error.digest && (
        <p className="mt-6 text-xs text-muted-foreground/70">
          Still broken? Email{" "}
          <a href="mailto:support@realrank.lol" className="underline">
            support@realrank.lol
          </a>{" "}
          with reference {error.digest}.
        </p>
      )}
    </div>
  );
}
