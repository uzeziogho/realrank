/**
 * "Trending": this week's attention on a project. A visit sent to the site
 * counts 3× a view of its listing page; ties (including no activity yet) go
 * to the newest. One definition for the directory's default sort, the
 * homepage's "Trending this week" and the /best/<category> roundups.
 */
export function trendingScore(host: string, weekVisits: Map<string, number>, weekViews: Map<string, number>): number {
  return (weekVisits.get(host) ?? 0) * 3 + (weekViews.get(host) ?? 0);
}

export function trendingOrder<T extends { host: string; createdAt: string }>(
  items: T[],
  weekVisits: Map<string, number>,
  weekViews: Map<string, number>,
): T[] {
  return [...items].sort(
    (a, b) =>
      trendingScore(b.host, weekVisits, weekViews) - trendingScore(a.host, weekVisits, weekViews) ||
      (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0),
  );
}
