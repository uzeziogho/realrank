/**
 * Supabase (PostgREST) returns at most ~1,000 rows per request by default, and
 * says nothing when it cuts a result short. fetchAll pages through a query
 * until a page comes back empty, so a table can grow without rows silently
 * disappearing. It doesn't assume the exact cap: it advances by however many
 * rows each page actually returned.
 *
 * The query MUST have a stable order on a unique key (add a final
 * `.order(<primary key>)`), or rows can repeat or go missing between pages.
 */
export async function fetchAll<T>(
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
  pageSize = 1000,
): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; ) {
    const { data, error } = await page(from, from + pageSize - 1);
    if (error) throw error;
    if (!data || data.length === 0) break;
    out.push(...data);
    from += data.length;
  }
  return out;
}
