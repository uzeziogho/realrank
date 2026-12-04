import { Check, Minus } from "lucide-react";
import { PLAN_COPY, PLAN_FEATURES, type SpotlightPlan } from "@/lib/spotlight";
import { cn } from "@/lib/utils";

/**
 * Spotlight vs Launch boost, side by side: who each plan is for, then the
 * same feature list in both columns (✓ or —), so the difference is visible at
 * a glance. The recommended plan is highlighted; CTAs come from the caller
 * (direct checkout, the booking page, or nothing). No hooks, so it renders on
 * the server or inside client components alike.
 */
export function PlanCompare({
  recommended,
  recommendedLabel,
  ctas,
  className,
}: {
  /** Plan to highlight; omit to show both evenly (e.g. on pricing). */
  recommended?: SpotlightPlan;
  /** Badge on the recommended plan, e.g. "Recommended for new projects". */
  recommendedLabel?: string;
  /** Per-plan call to action; a plan with no CTA is not shown (e.g. checkout not configured). */
  ctas: Partial<Record<SpotlightPlan, React.ReactNode>>;
  className?: string;
}) {
  const plans = (["spotlight", "boost"] as const).filter((p) => ctas[p] !== undefined);
  return (
    <div className={cn("grid gap-3", plans.length > 1 && "sm:grid-cols-2", className)}>
      {plans.map((plan) => {
        const copy = PLAN_COPY[plan];
        const isRec = plans.length > 1 && plan === recommended;
        return (
          <div
            key={plan}
            className={cn(
              "relative flex flex-col rounded-lg border bg-card p-4 text-left",
              // Stacked on phones: the recommended plan comes first.
              isRec ? "order-first border-primary/50 ring-1 ring-primary/30 sm:order-none" : "border-border",
            )}
          >
            {isRec && recommendedLabel && (
              <span className="absolute -top-2.5 left-4 rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground">
                {recommendedLabel}
              </span>
            )}
            <p className="flex items-baseline justify-between gap-2">
              <span className="font-semibold text-foreground">{copy.name}</span>
              <span className="text-xl font-bold text-foreground">{copy.price}</span>
            </p>
            <p className="mt-0.5 text-xs font-medium text-primary">{copy.bestFor}</p>
            <ul className="mt-3 flex flex-1 flex-col gap-1.5 text-xs">
              {PLAN_FEATURES.map((f) => {
                const has = f[plan];
                return (
                  <li key={f.label} className={cn("flex items-start gap-1.5", has ? "text-foreground" : "text-muted-foreground/60")}>
                    {has ? (
                      <Check className="mt-px size-3.5 shrink-0 text-primary" aria-label="Included" />
                    ) : (
                      <Minus className="mt-px size-3.5 shrink-0" aria-label="Not included" />
                    )}
                    <span>{f.label}</span>
                  </li>
                );
              })}
            </ul>
            {ctas[plan] && <div className="mt-4">{ctas[plan]}</div>}
          </div>
        );
      })}
    </div>
  );
}
