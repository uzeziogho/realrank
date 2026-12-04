-- Launch boost: record which plan each Spotlight payment bought, so the
-- Monday emails can feature boosted launches. Existing rows are plain Spotlights.
alter table public.spotlight_payments
  add column if not exists plan text not null default 'spotlight';

alter table public.spotlight_payments
  drop constraint if exists spotlight_payments_plan_check;
alter table public.spotlight_payments
  add constraint spotlight_payments_plan_check check (plan in ('spotlight', 'boost'));

create index if not exists spotlight_payments_boost_window
  on public.spotlight_payments (starts_at, ends_at)
  where plan = 'boost';
