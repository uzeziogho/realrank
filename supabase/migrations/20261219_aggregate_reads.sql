-- Totals computed in the database, so the site downloads a handful of summed
-- rows instead of every (day, event, label) or (host, day) row. Since project
-- pages started counting a view per project per day (Dec 9), those raw reads
-- grew with every listing and drove Supabase egress over the plan quota.
--
-- Read by server code with the service role only. Results are ordered on a
-- unique key so the caller can page past PostgREST's 1,000-row cap.

-- Visits sent per host since a day (null = all time).
create or replace function public.outbound_host_totals(p_from date default null)
returns table (host text, hits bigint)
language sql
stable
set search_path = ''
as $$
  select c.host, sum(c.hits)::bigint as hits
  from public.site_outbound_clicks c
  where p_from is null or c.day >= p_from
  group by c.host
  order by c.host;
$$;

-- One event's hits per label between two days (inclusive), e.g. listing_view per project.
create or replace function public.event_label_totals(p_event text, p_from date, p_to date)
returns table (label text, hits bigint)
language sql
stable
set search_path = ''
as $$
  select e.label, sum(e.hits)::bigint as hits
  from public.site_events e
  where e.event = p_event and e.day >= p_from and e.day <= p_to
  group by e.label
  order by e.label;
$$;

-- Every event's hits per day between two days (inclusive), labels summed away.
-- Goal-by-source rows ("goal:<event>") are left out: they mirror other events.
create or replace function public.event_day_totals(p_from date, p_to date)
returns table (day date, event text, hits bigint)
language sql
stable
set search_path = ''
as $$
  select e.day, e.event, sum(e.hits)::bigint as hits
  from public.site_events e
  where e.day >= p_from and e.day <= p_to and e.event not like 'goal:%'
  group by e.day, e.event
  order by e.day, e.event;
$$;

-- The top labels per breakdown dimension (source, path, country, device...)
-- since a day. Landing paths alone add a row per project page per day.
create or replace function public.traffic_breakdown_top(p_from date, p_limit int default 6)
returns table (dimension text, label text, hits bigint)
language sql
stable
set search_path = ''
as $$
  select t.dimension, t.label, t.hits
  from (
    select b.dimension, b.label, sum(b.hits)::bigint as hits,
           row_number() over (partition by b.dimension order by sum(b.hits) desc, b.label) as rn
    from public.site_traffic_breakdown b
    where b.day >= p_from
    group by b.dimension, b.label
  ) t
  where t.rn <= p_limit
  order by t.dimension, t.rn;
$$;

revoke execute on function public.traffic_breakdown_top(date, int) from public, anon, authenticated;
grant execute on function public.traffic_breakdown_top(date, int) to service_role;
revoke execute on function public.outbound_host_totals(date) from public, anon, authenticated;
revoke execute on function public.event_label_totals(text, date, date) from public, anon, authenticated;
revoke execute on function public.event_day_totals(date, date) from public, anon, authenticated;
grant execute on function public.outbound_host_totals(date) to service_role;
grant execute on function public.event_label_totals(text, date, date) to service_role;
grant execute on function public.event_day_totals(date, date) to service_role;
