import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DashFrame } from "@/components/admin/admin-shell";
import { OwnerAnalytics } from "@/components/dashboard/owner-analytics";
import { isAdminEmail } from "@/lib/admin";
import { getOptionalUser, isOwner } from "@/lib/auth";
import { isReportPeriod, type ReportPeriod } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "Analytics",
  robots: { index: false, follow: false },
};

/**
 * Owner analytics on its own page (it used to sit at the bottom of the
 * dashboard, under the owner's own sites): what to do next, signups, the
 * feature report, bots, the connect funnel and traffic sources.
 */
export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ period?: string }> }) {
  if (!isSupabaseConfigured()) redirect("/dashboard");
  const user = await getOptionalUser();
  if (!user) redirect("/login?next=/dashboard/analytics");
  if (!isOwner(user.email)) redirect("/dashboard");

  const { period: rawPeriod } = await searchParams;
  const period: ReportPeriod = isReportPeriod(rawPeriod) ? rawPeriod : "wow";

  return (
    <DashFrame admin={isAdminEmail(user.email)}>
      <OwnerAnalytics period={period} />
    </DashFrame>
  );
}
