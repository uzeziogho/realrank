-- Revenue attribution: the traffic source a payment came from (e.g. "saashub.com",
-- "email-checkin", "Direct · shared link"), carried through checkout as
-- metadata. A source label only, never a person. Null for older payments.
alter table public.spotlight_payments add column if not exists source text;
alter table public.sponsor_subscriptions add column if not exists source text;
