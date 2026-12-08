import { Power, Lock } from "lucide-react";
import { saveEmailControlsAction } from "@/app/admin/emails/actions";
import type { EmailControls, EmailSwitch } from "@/lib/email-settings";
import { cn } from "@/lib/utils";

/**
 * The email switches, on /admin/emails: pause everything, each email type on
 * or off, the daily check-in number and the daily bulk cap, plus today's bulk
 * sends against that cap. Saved to the database, so a change takes effect on
 * the next send without a redeploy. Vercel env vars stay a hard override,
 * shown as a lock.
 */
export function EmailControlsPanel({ controls, sentToday }: { controls: EmailControls; sentToday: number }) {
  const share = controls.bulkDailyCap > 0 ? Math.min(1, sentToday / controls.bulkDailyCap) : 0;
  return (
    <section className="mt-6 rounded-xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="inline-flex items-center gap-2 font-semibold">
          <Power className="size-4 text-primary" /> Email controls
        </p>
        <span
          className={cn(
            "rounded-full px-2.5 py-0.5 text-xs font-semibold",
            controls.paused ? "bg-danger/10 text-danger" : "bg-success/15 text-success",
          )}
        >
          {controls.paused ? "All email paused" : "Sending"}
        </span>
      </div>

      {!controls.available && (
        <p className="mt-3 rounded-lg border border-amber-500/40 bg-amber-500/[0.08] p-3 text-sm">
          Run <code>supabase/migrations/20261208_app_settings.sql</code> in the Supabase SQL editor to save settings here.
          Until then only the Vercel environment variables apply.
        </p>
      )}

      {/* Today's bulk sends against the cap: a quota problem shows up here first. */}
      <div className="mt-4">
        <div className="flex items-baseline justify-between text-sm">
          <span className="text-muted-foreground">Bulk emails sent today (UTC)</span>
          <span className="font-semibold tabular-nums">
            {sentToday} / {controls.bulkDailyCap}
          </span>
        </div>
        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
          <div
            className={cn("h-full rounded-full", share >= 1 ? "bg-danger" : share >= 0.8 ? "bg-amber-500" : "bg-primary")}
            style={{ width: `${Math.max(2, share * 100)}%` }}
          />
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Once the cap is reached, the rest wait for tomorrow. Receipts and confirmations aren&apos;t counted or held, so
          keep the cap below your Resend daily limit to leave room for them.
        </p>
      </div>

      <form action={saveEmailControlsAction} className="mt-5 flex flex-col gap-3">
        <Toggle
          name="paused"
          checked={controls.pausedSaved}
          label="Pause all email"
          hint="Nothing is sent. Due emails stay due and go out when you switch this off."
          lock={controls.pausedInVercel ? "EMAIL_PAUSED is \"true\" in Vercel, so email stays paused until you remove it there." : null}
        />
        <SwitchRow name="comeback" sw={controls.comeback} envKey="COMEBACK_EMAILS_ENABLED" label="Weekly reports, rank alerts and visit reports" hint="Monday reports to site owners and listers, and alerts when a rank jumps." />
        <SwitchRow name="checkins" sw={controls.checkins} envKey="LISTING_CHECKIN_ENABLED" label="One-time check-ins" hint="One email per lister, ever, with their listing's numbers and the Spotlight offer." />
        <SwitchRow name="digest" sw={controls.digest} envKey="DIGEST_EMAIL_ENABLED" label="Weekly movers digest" hint="The Monday digest to the waitlist (and listers, if DIGEST_INCLUDE_LISTINGS is on)." />

        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Check-ins per day</span>
            <input
              name="checkinDaily"
              type="number"
              min={1}
              max={500}
              defaultValue={controls.checkinDaily}
              className="h-10 rounded-md border border-input bg-background px-3"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Daily bulk email cap</span>
            <input
              name="bulkDailyCap"
              type="number"
              min={1}
              max={100000}
              defaultValue={controls.bulkDailyCap}
              className="h-10 rounded-md border border-input bg-background px-3"
            />
          </label>
        </div>

        <div className="mt-2">
          <button className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90">
            Save email controls
          </button>
        </div>
      </form>
    </section>
  );
}

function SwitchRow({ name, sw, envKey, label, hint }: { name: string; sw: EmailSwitch; envKey: string; label: string; hint: string }) {
  return (
    <Toggle
      name={name}
      checked={sw.saved}
      label={label}
      hint={hint}
      state={sw.on ? "On" : "Off"}
      lock={sw.lockedOff ? `${envKey} isn't "true" in Vercel, so this stays off whatever you choose here.` : null}
    />
  );
}

function Toggle({
  name,
  checked,
  label,
  hint,
  state,
  lock,
}: {
  name: string;
  checked: boolean;
  label: string;
  hint: string;
  state?: "On" | "Off";
  lock: string | null;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3 hover:bg-muted/40">
      <input type="checkbox" name={name} defaultChecked={checked} className="mt-1 size-4 accent-[hsl(var(--primary))]" />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2 text-sm font-medium">
          {label}
          {state && (
            <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", state === "On" ? "bg-success/15 text-success" : "bg-muted text-muted-foreground")}>
              {state}
            </span>
          )}
        </span>
        <span className="mt-0.5 block text-xs text-muted-foreground">{hint}</span>
        {lock && (
          <span className="mt-1 inline-flex items-start gap-1 text-xs text-amber-700 dark:text-amber-300">
            <Lock className="mt-0.5 size-3 shrink-0" /> {lock}
          </span>
        )}
      </span>
    </label>
  );
}
