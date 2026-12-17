import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { categories } from "@/lib/config";
import { MonthSnapshotPage, monthSnapshotMetadata } from "@/components/month-snapshot";
import { isMonthKey } from "@/lib/monthly";

/**
 * One category's frozen month: /best/fastest-growing/saas/2026-10. Built from
 * the same verified Search Console history as the all-sites snapshot, and
 * indexable only when the category alone had enough ranked sites that month.
 */

export const revalidate = 86400;

type Params = Promise<{ category: string; month: string }>;

const VALID = new Set<string>(categories.map((c) => c.slug));

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { category, month } = await params;
  if (!VALID.has(category) || !isMonthKey(month)) return { title: "Not found", robots: { index: false, follow: false } };
  return monthSnapshotMetadata(month, category);
}

export default async function CategoryMonthPage({ params }: { params: Params }) {
  const { category, month } = await params;
  if (!VALID.has(category) || !isMonthKey(month)) notFound();
  return <MonthSnapshotPage month={month} category={category} />;
}
