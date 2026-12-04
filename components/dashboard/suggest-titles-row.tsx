"use client";

import { useState, useTransition } from "react";
import { Loader2, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CopyField } from "@/components/copy-field";
import { suggestTitles, type SuggestResult } from "@/app/dashboard/leaks/actions";
import { track } from "@/lib/track";

/**
 * A click-through-leak table row with a "Suggest titles" button. The
 * suggestions open in a full-width row underneath. Cells are rendered by the
 * server and passed in as children.
 */
export function SuggestTitlesRow({
  property,
  query,
  colSpan,
  children,
}: {
  property: string;
  query: string;
  colSpan: number;
  children: React.ReactNode;
}) {
  const [result, setResult] = useState<SuggestResult | null>(null);
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();

  function run() {
    if (result?.ok) return setOpen((o) => !o);
    setOpen(true);
    track("title_rewrite_request");
    start(async () => {
      try {
        setResult(await suggestTitles(property, query));
      } catch {
        setResult({ ok: false, error: "Couldn't reach the server. Try again." });
      }
    });
  }

  return (
    <>
      <tr className="hover:bg-accent/40">
        {children}
        <td className="px-4 py-3 text-right">
          <Button type="button" variant="outline" size="sm" onClick={run} disabled={pending}>
            {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Sparkles className="size-3.5" />}
            {open && result?.ok ? "Hide" : "Suggest titles"}
          </Button>
        </td>
      </tr>
      {open && (pending || result) && (
        <tr className="bg-muted/30">
          <td colSpan={colSpan} className="px-4 py-4">
            {pending ? (
              <p className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" /> Reading the page and writing suggestions…
              </p>
            ) : result && !result.ok ? (
              <p className="text-sm text-muted-foreground">{result.error}</p>
            ) : result?.ok ? (
              <div className="max-w-2xl">
                <div className="flex items-start justify-between gap-4">
                  <p className="text-sm">
                    <span className="text-muted-foreground">Page: </span>
                    <a href={result.rewrite.page} target="_blank" rel="noopener noreferrer" className="break-all underline underline-offset-2">
                      {result.rewrite.page}
                    </a>
                  </p>
                  <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="text-muted-foreground hover:text-foreground">
                    <X className="size-4" />
                  </button>
                </div>
                {result.rewrite.currentTitle && (
                  <p className="mt-1 text-sm">
                    <span className="text-muted-foreground">Current title: </span>
                    {result.rewrite.currentTitle}
                  </p>
                )}
                <p className="mt-3 text-xs font-medium text-muted-foreground">Suggested titles</p>
                {result.rewrite.titles.map((t) => (
                  <CopyField key={t} value={t} mono event="title_rewrite_copy" />
                ))}
                <p className="mt-3 text-xs font-medium text-muted-foreground">Suggested meta description</p>
                <CopyField value={result.rewrite.description} event="title_rewrite_copy" />
                <p className="mt-3 text-xs text-muted-foreground">
                  {result.rewrite.why} Written by AI from your Search Console data and the page itself; check before
                  you publish.
                </p>
              </div>
            ) : null}
          </td>
        </tr>
      )}
    </>
  );
}
