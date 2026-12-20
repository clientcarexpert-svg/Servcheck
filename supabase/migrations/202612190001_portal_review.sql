-- Stage first against the existing Supabase project schema. No automatic approvals.
begin;
alter table public.mechanic_profiles
  add column if not exists review_due_on date,
  add column if not exists reviewed_by uuid,
  add column if not exists reviewed_at timestamptz,
  add column if not exists review_checks jsonb,
  add column if not exists partner_terms_version text,
  add column if not exists partner_terms_at timestamptz;

-- Application records and entitlements are changed through authenticated functions.
revoke insert, update, delete on public.mechanic_profiles, public.credit_transactions from public, anon, authenticated;
revoke insert, delete, update on public.profiles from public, anon, authenticated;
do $$
declare allowed text;
begin
  select string_agg(quote_ident(column_name), ', ') into allowed
  from information_schema.columns where table_schema='public' and table_name='profiles'
  and column_name in ('full_name','suburb','state','phone','username','notifications_enabled','marketing_emails_accepted','terms_accepted','updated_at','avatar_url','postcode','preferences');
  if allowed is not null then execute 'grant update (' || allowed || ') on public.profiles to authenticated'; end if;
end $$;

create schema if not exists servcheck_private;
revoke all on schema servcheck_private from public,anon,authenticated;
grant usage on schema servcheck_private to authenticated;

create or replace function servcheck_private.sc_review_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.profiles where id=auth.uid() and role='admin')
$$;
revoke all on function servcheck_private.sc_review_admin() from public, anon;
grant execute on function servcheck_private.sc_review_admin() to authenticated;
alter table public.profiles enable row level security;
alter table public.mechanic_profiles enable row level security;
alter table public.credit_transactions enable row level security;
alter table public.community_posts enable row level security;
revoke select on public.profiles, public.mechanic_profiles, public.credit_transactions, public.community_posts from public, anon;
create policy sc_profile_scope on public.profiles as restrictive for select to authenticated
  using (id=auth.uid() or servcheck_private.sc_review_admin());
create policy sc_profile_owner_update on public.profiles as restrictive for update to authenticated
  using (id=auth.uid()) with check (id=auth.uid());
create policy sc_mechanic_scope on public.mechanic_profiles as restrictive for select to authenticated
  using (user_email=(select email from public.profiles where id=auth.uid()) or servcheck_private.sc_review_admin());
create policy sc_mechanic_admin on public.mechanic_profiles for select to authenticated using (servcheck_private.sc_review_admin());
create policy sc_credit_scope on public.credit_transactions as restrictive for select to authenticated
  using (user_email=(select email from public.profiles where id=auth.uid()) or servcheck_private.sc_review_admin());
create policy sc_credit_admin on public.credit_transactions for select to authenticated using(servcheck_private.sc_review_admin());
-- Community reads use the projected API. Only reviewers can moderate directly.
revoke insert on public.community_posts from public, anon, authenticated;
create policy sc_post_scope on public.community_posts as restrictive for all to authenticated
  using (servcheck_private.sc_review_admin()) with check (servcheck_private.sc_review_admin());
create policy sc_post_admin on public.community_posts for all to authenticated
  using (servcheck_private.sc_review_admin()) with check (servcheck_private.sc_review_admin());

-- Only authenticated functions allocate leads. A claimant can edit job fields, never ownership.
alter table public.mechanic_leads enable row level security;
revoke select,insert,update,delete on public.mechanic_leads from public,anon,authenticated;
grant select on public.mechanic_leads to authenticated;
grant update (mechanic_offer_price,mechanic_offer_reasoning,mechanic_can_match,hidden_by_mechanic,
              agreed_price,completed_at,job_completed,updated_at) on public.mechanic_leads to authenticated;
create or replace function servcheck_private.sc_claimant(mechanic_id text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.mechanic_profiles m join public.profiles p on m.user_email=p.email
    where p.id=auth.uid() and m.id::text=$1 and m.verification_status='verified' and m.is_active is true
    and m.review_due_on > (now() at time zone 'Australia/Sydney')::date
    and ((m.mechanic_type='workshop' and p.role='mechanic') or
         (m.mechanic_type='mobile_mechanic' and p.role='mobile_mechanic')))
$$;
revoke all on function servcheck_private.sc_claimant(text) from public,anon;
grant execute on function servcheck_private.sc_claimant(text) to authenticated;
create policy sc_lead_scope on public.mechanic_leads as restrictive for select to authenticated
 using (user_email=(select email from public.profiles where id=auth.uid()) or servcheck_private.sc_review_admin()
        or servcheck_private.sc_claimant(claimed_by_profile_id::text));
create policy sc_lead_visible on public.mechanic_leads for select to authenticated
 using (servcheck_private.sc_claimant(claimed_by_profile_id::text) or servcheck_private.sc_review_admin());
create policy sc_lead_updates on public.mechanic_leads as restrictive for update to authenticated
 using (servcheck_private.sc_claimant(claimed_by_profile_id::text)) with check (servcheck_private.sc_claimant(claimed_by_profile_id::text));
create policy sc_lead_claimant on public.mechanic_leads for update to authenticated
 using (servcheck_private.sc_claimant(claimed_by_profile_id::text)) with check (servcheck_private.sc_claimant(claimed_by_profile_id::text));

-- Limit original documents to their uploader. Reviewers use scoped, short-lived server links.
update storage.buckets set public=false where id='uploads';
create policy sc_file_scope on storage.objects as restrictive for all to authenticated
 using (bucket_id <> 'uploads' or split_part(name,'/',1)=auth.uid()::text)
 with check (bucket_id <> 'uploads' or split_part(name,'/',1)=auth.uid()::text);
create policy sc_no_anon_uploads on storage.objects as restrictive for all to anon
 using (bucket_id <> 'uploads') with check (bucket_id <> 'uploads');
commit;
