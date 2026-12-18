-- Page sponsors: one labelled "Sponsored" row on a single page (first: the
-- confirmation screen after listing a project on /submit, and the /listed
-- directory). Sold by hand for a fixed period, so there is no subscription:
-- the owner adds a row from /admin/placements with its start and end dates.
-- Views and clicks are counted as aggregate site_events (bots excluded),
-- labelled with the row's id, so the buyer gets totals and nothing else.
create table if not exists public.page_sponsors (
  id uuid primary key default gen_random_uuid(),
  page text not null,
  display_name text not null,
  site_url text not null,
  description text,
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  is_active boolean not null default true,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists page_sponsors_page_live_idx on public.page_sponsors (page, is_active, ends_at);

-- Service-role only (server code); no client access.
alter table public.page_sponsors enable row level security;
