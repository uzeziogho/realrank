import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DashFrame } from "@/components/admin/admin-shell";
import { ImpactView } from "@/components/dashboard/impact-view";
import { isAdminEmail } from "@/lib/admin";
import { getOptionalUser, isOwner } from "@/lib/auth";
import { getImpact } from "@/lib/impact";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "Impact",
  robots: { index: false, follow: false },
};

/** Did what we shipped move the numbers it was meant to? Owner only. */
export default async function ImpactPage() {
  if (!isSupabaseConfigured()) redirect("/dashboard");
  const user = await getOptionalUser();
  if (!user) redirect("/login?next=/dashboard/impact");
  if (!isOwner(user.email)) redirect("/dashboard");

  const impact = await getImpact(user.id);
  return (
    <DashFrame admin={isAdminEmail(user.email)}>
      <ImpactView impact={impact} />
    </DashFrame>
  );
}
