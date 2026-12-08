-- App settings the owner changes from the admin pages without a redeploy
-- (first: the email controls on /admin/emails). One row per key, JSON value.
-- Vercel environment variables stay a hard override: a setting here can switch
-- something off, never on past an env var that has it off.
create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Service-role only (server code); no client access.
alter table public.app_settings enable row level security;
