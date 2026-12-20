-- Apply in order on staging. Browser writes cannot assign or redirect a lead.
begin;
alter table public.mechanic_leads
  add column if not exists target_mechanic_id uuid,
  add column if not exists sharing_confirmed_at timestamptz;
-- Keep a deleted recipient's ID. Null means broadcast, so never use ON DELETE SET NULL.
create index if not exists sc_targeted_leads on public.mechanic_leads(target_mechanic_id)
  where target_mechanic_id is not null;

-- The edge function has verified the token. Recheck membership and access after acquiring locks.
create function public.sc_claim_lead(p_actor uuid, p_mechanic uuid, p_lead uuid)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
  m public.mechanic_profiles%rowtype;
  l public.mechanic_leads%rowtype;
  paid boolean;
  request_id uuid;
  decision_time timestamptz;
begin
  select * into m from public.mechanic_profiles where id=p_mechanic for update;
  if not found or not exists (
    select 1 from public.profiles p
    where p.id=p_actor and p.email=m.user_email
    and ((p.role='mechanic' and m.mechanic_type='workshop') or
         (p.role='mobile_mechanic' and m.mechanic_type='mobile_mechanic'))
  ) then raise exception 'Mechanic unavailable'; end if;
  select * into l from public.mechanic_leads where id=p_lead for update;
  decision_time := clock_timestamp();
  if m.is_active is not true or m.accepting_bookings is false or m.verification_status is distinct from 'verified'
      or m.review_due_on is null or m.review_due_on <= (decision_time at time zone 'Australia/Sydney')::date
      or l.id is null or l.sharing_confirmed_at is null or l.status is distinct from 'available'
      or l.claimed_by_profile_id is not null or l.available_until is null or l.available_until::timestamptz<=decision_time
      or l.state is null or l.state is distinct from m.state
      or (l.target_mechanic_id is not null and l.target_mechanic_id<>m.id)
      or (l.target_mechanic_types is not null and not (l.target_mechanic_types ? m.mechanic_type))
    then raise exception 'Job no longer available'; end if;
  paid := coalesce(m.subscription_tier in ('starter','featured') and
    (m.subscription_cancel_at is null or m.subscription_cancel_at::timestamptz>decision_time),false);
  if l.featured_exclusive_until::timestamptz>decision_time and not (paid and m.subscription_tier='featured')
    then raise exception 'Early access'; end if;
  if not paid then
    if coalesce(m.free_leads_used,0)>=10 then raise exception 'Allowance exhausted'; end if;
    update public.mechanic_profiles set free_leads_used=coalesce(free_leads_used,0)+1,updated_at=decision_time where id=m.id;
  end if;
  update public.mechanic_leads set status='claimed',claimed_by_profile_id=m.id::text,
    claimed_by_email=m.user_email,updated_at=decision_time where id=l.id returning * into l;
  insert into public.quote_requests(created_by,user_email,mechanic_email,mechanic_profile_id,mechanic_business_name,
    car_make,car_model,car_year,service_type,suburb,state,original_quoted_price,odometer,notes,status,conversation)
  values (l.user_email,l.user_email,m.user_email,m.id::text,m.business_name,l.car_make,l.car_model,l.car_year,
    l.service_type,l.suburb,l.state,l.quoted_price,l.odometer,coalesce(nullif(l.quote_notes,''),'Please quote the requested work.'),'pending','[]'::jsonb)
  returning id into request_id;
  insert into public.mechanic_notifications(created_by,mechanic_email,mechanic_profile_id,title,message,type,is_read,quote_request_id)
    values (m.user_email,m.user_email,m.id::text,'New job enquiry','Open the conversation to reply.','quote_request',false,request_id::text);
  return jsonb_build_object('success',true,'used_free',not paid,'free_remaining',case when paid then 0 else
    greatest(0,9-coalesce(m.free_leads_used,0)) end,'lead',to_jsonb(l)||jsonb_build_object('created_date',l.created_at));
end $$;
revoke all on function public.sc_claim_lead(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function public.sc_claim_lead(uuid,uuid,uuid) to service_role;
commit;
