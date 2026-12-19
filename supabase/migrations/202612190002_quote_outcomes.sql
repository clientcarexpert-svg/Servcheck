-- Private driver follow-up. Apply after 202612190001_portal_review.sql on staging first.
begin;
create table public.sc_quote_outcomes (
  quote_id uuid primary key references public.quote_checks(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  decision text not null check (decision in ('stayed','switched','deciding','declined')),
  same_scope boolean,
  paid_cents bigint check (paid_cents > 0 and paid_cents <= 100000000),
  consent_at timestamptz,
  consent_version text,
  updated_at timestamptz not null default now(),
  constraint completed_only check (decision in ('stayed','switched') or (paid_cents is null and same_scope is null)),
  constraint consent_pair check ((consent_at is null) = (consent_version is null))
);
create index sc_outcomes_owner_idx on public.sc_quote_outcomes(owner_id);
alter table public.sc_quote_outcomes enable row level security;
revoke all on public.sc_quote_outcomes from public, anon, authenticated;
grant select,insert,update,delete on public.sc_quote_outcomes to service_role;

-- The backend handles only authenticated requests from the owner. It exposes
-- this aggregate to an administrator after a role check, without row details.
create function public.sc_estimate_feedback()
returns table (samples bigint, drivers bigint, in_range bigint, lower bigint, higher bigint)
language sql stable security invoker set search_path = '' as $$
  with usable as (
    select o.owner_id, o.paid_cents, round(q.price_low * 100) as lo, round(q.price_high * 100) as hi
      from public.sc_quote_outcomes o
      join public.quote_checks q on q.id=o.quote_id
      join public.profiles p on p.id=o.owner_id and p.email=q.created_by
      where o.consent_at is not null and o.consent_version='2026-12-19'
      and o.same_scope is true and o.paid_cents is not null and o.decision in ('stayed','switched')
      and q.price_low>0 and q.price_high>q.price_low and q.price_average between q.price_low and q.price_high
      and q.quoted_price>0 and q.created_at >= now() - interval '365 days'
  )
  select count(*),count(distinct owner_id),count(*) filter(where paid_cents between lo and hi),
    count(*) filter(where paid_cents<lo),count(*) filter(where paid_cents>hi)
  from usable having count(distinct owner_id)>=5
$$;
revoke all on function public.sc_estimate_feedback() from public,anon,authenticated;
grant execute on function public.sc_estimate_feedback() to service_role;
commit;
