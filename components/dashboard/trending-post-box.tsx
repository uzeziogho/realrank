"use client";

import { useState } from "react";
import { Check, Copy, Flame } from "lucide-react";
import { track } from "@/lib/track";

/**
 * The Monday post for the owner: last week's top projects, written to fit one
 * X post, with Copy and Post to X, plus a longer top-10 version for LinkedIn
 * or a thread. Same list as /listed/trending and the "#N trending" chips.
 */
export function TrendingPostBox({
  short,
  long,
  xIntent,
  length,
  week,
  url,
  empty,
}: {
  short: string;
  long: string;
  xIntent: string;
  length: number;
  week: string;
  url: string;
  empty: boolean;
}) {
  const [copied, setCopied] = useState<"short" | "long" | null>(null);
  async function copy(which: "short" | "long") {
    try {
      await navigator.clipboard.writeText(which === "short" ? short : long);
      track("trending_post_copy", which);
      setCopied(which);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      /* clipboard blocked */
    }
  }
  const CopyBtn = ({ which }: { which: "short" | "long" }) => (
    <button
      type="button"
      onClick={() => copy(which)}
      className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-3 py-1.5 text-sm font-medium hover:bg-accent"
    >
      {copied === which ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5" />}
      {copied === which ? "Copied" : "Copy"}
    </button>
  );

  return (
    <section id="x-post" className="scroll-mt-24 rounded-xl border border-border bg-card p-5">
      <div className="flex items-center gap-2">
        <Flame className="size-5 text-primary" />
        <h3 className="text-lg font-semibold">Monday post on X · trending last week</h3>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        {week}. The same top 10 is on{" "}
        <a href={url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
          /listed/trending
        </a>{" "}
        all week, and each of those projects shows a &ldquo;#N trending&rdquo; chip with a Share button for its maker.
        {empty && " Nothing was visited last week, so this is a general post."}
      </p>
      <pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-border bg-muted p-3 text-sm">
        {short}
      </pre>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <a
          href={xIntent}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track("trending_post_share", "x")}
          className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-1.5 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          Post to X
        </a>
        <CopyBtn which="short" />
        <span className={length > 280 ? "text-xs text-danger" : "text-xs text-muted-foreground"}>{length} / 280</span>
      </div>
      {!empty && (
        <details className="mt-4">
          <summary className="cursor-pointer text-sm font-medium text-muted-foreground hover:text-foreground">
            Longer version (top 10 with one-liners) for LinkedIn or a thread
          </summary>
          <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-border bg-muted p-3 text-sm">
            {long}
          </pre>
          <div className="mt-2">
            <CopyBtn which="long" />
          </div>
        </details>
      )}
    </section>
  );
}
