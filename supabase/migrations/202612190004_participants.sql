-- Apply after portal review. Preserve existing restrictive rules, including any per-row retention rules.
begin;
alter table public.quote_requests enable row level security;
alter table public.quote_checks enable row level security;
alter table public.mechanic_bookings enable row level security;
alter table public.mechanic_notifications enable row level security;
alter table public.diagnostic_offers enable row level security;
alter table public.diagnostic_requests enable row level security;
revoke all on public.quote_requests,public.quote_checks,public.mechanic_bookings,public.mechanic_notifications,
  public.diagnostic_offers,public.diagnostic_requests from anon,public;

-- Allocation of conversations and offers belongs to the backend.
revoke insert,update on public.quote_requests,public.mechanic_notifications,public.diagnostic_offers from authenticated;
grant update (status,mechanic_response,mechanic_quote,user_reply,mechanic_followup,conversation,hidden_by_user,updated_at)
 on public.quote_requests to authenticated;
grant update (is_read,updated_at) on public.mechanic_notifications to authenticated;
grant update (status,updated_at) on public.diagnostic_offers to authenticated;

create policy sc_quote_owner on public.quote_checks as restrictive for all to authenticated
 using (created_by=(select email from public.profiles where id=auth.uid()) or servcheck_private.sc_review_admin())
 with check (created_by=(select email from public.profiles where id=auth.uid()));
create policy sc_request_participants on public.quote_requests as restrictive for all to authenticated
 using (user_email=(select email from public.profiles where id=auth.uid()) or servcheck_private.sc_claimant(mechanic_profile_id))
 with check (user_email=(select email from public.profiles where id=auth.uid()) or servcheck_private.sc_claimant(mechanic_profile_id));
create policy sc_request_read on public.quote_requests for select to authenticated using (servcheck_private.sc_claimant(mechanic_profile_id));
create policy sc_request_reply on public.quote_requests for update to authenticated using (servcheck_private.sc_claimant(mechanic_profile_id))
 with check (servcheck_private.sc_claimant(mechanic_profile_id));
create policy sc_bookings on public.mechanic_bookings as restrictive for all to authenticated
 using (servcheck_private.sc_claimant(mechanic_profile_id)) with check (servcheck_private.sc_claimant(mechanic_profile_id));
create policy sc_notifications on public.mechanic_notifications as restrictive for all to authenticated
 using (servcheck_private.sc_claimant(mechanic_profile_id)) with check (servcheck_private.sc_claimant(mechanic_profile_id));
create policy sc_notification_read on public.mechanic_notifications for select to authenticated
 using (servcheck_private.sc_claimant(mechanic_profile_id));
create policy sc_requests_owner on public.diagnostic_requests as restrictive for all to authenticated
 using (user_email=(select email from public.profiles where id=auth.uid()))
 with check (user_email=(select email from public.profiles where id=auth.uid() and role='user'));
create policy sc_offers on public.diagnostic_offers as restrictive for all to authenticated
 using (user_email=(select email from public.profiles where id=auth.uid()) or servcheck_private.sc_claimant(mechanic_profile_id))
 with check (user_email=(select email from public.profiles where id=auth.uid()));
create policy sc_offer_read on public.diagnostic_offers for select to authenticated using (servcheck_private.sc_claimant(mechanic_profile_id));

-- Never transfer a response between participants. Restrict fields by sender role too.
create function servcheck_private.sc_check_reply() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  if current_user <> 'authenticated' then return new; end if;
  if servcheck_private.sc_claimant(old.mechanic_profile_id) then
    if new.hidden_by_user is distinct from old.hidden_by_user or new.user_reply is distinct from old.user_reply
      then raise exception 'Driver field'; end if;
  elsif new.mechanic_response is distinct from old.mechanic_response or new.mechanic_quote is distinct from old.mechanic_quote
     or new.mechanic_followup is distinct from old.mechanic_followup then raise exception 'Workshop field';
  end if;
  return new;
end $$;
revoke all on function servcheck_private.sc_check_reply() from public,anon,authenticated;
create trigger sc_check_reply before update on public.quote_requests for each row execute function servcheck_private.sc_check_reply();
commit;
