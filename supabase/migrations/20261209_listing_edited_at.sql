-- When the owner last edited their listing (claim & edit), separate from
-- updated_at, which internal jobs also touch (Spotlight, badge checks). Drives
-- the directory's "Recently updated" section: an owner who keeps their listing
-- current resurfaces for a week, for free.
alter table public.listed_sites add column if not exists edited_at timestamptz;

create index if not exists listed_sites_edited_at_idx
  on public.listed_sites (edited_at desc)
  where edited_at is not null;
