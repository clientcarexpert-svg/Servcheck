import { roleFor, reviewDate, eligible } from '../_shared/access.js';
import { createClient } from 'npm:@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_ROLE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;

const SITE = 'https://servcheck.vercel.app';
const ALLOWED_ORIGINS = [SITE, 'http://localhost:5173', 'http://localhost:3000'];
const PLANS: Record<string, { cents: number; name: string }> = {
  starter: { cents: 2999, name: 'ServCheck Starter (mechanic)' },
  featured: { cents: 4999, name: 'ServCheck Featured (mechanic)' },
};
const SIGNUP_FREE_LEADS = 10; // lifetime free unlocks, then a plan is required (same as the Base44 app)
const LEAD_AVAILABLE_MINUTES = 90;
const QUICK_LEAD_AVAILABLE_MINUTES = 120;
const FEATURED_EXCLUSIVE_MINUTES = 3;
const PRO_WORKSHOP_CENTS = 3900;

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'content-type': 'application/json' } });

class HttpError extends Error {
  constructor(public status: number, message: string, public extra: Record<string, unknown> = {}) {
    super(message);
  }
}

// deno-lint-ignore no-explicit-any
type Ctx = { user: any; profile: any; admin: any; payload: any; req: Request };

const str = (v: unknown, n = 500) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
const arr = (v: unknown) => (Array.isArray(v) ? v : []);
const originOf = (req: Request) => {
  const o = req.headers.get('origin') ?? '';
  return ALLOWED_ORIGINS.includes(o) ? o : SITE;
};
const isPaid = (tier: unknown) => tier === 'starter' || tier === 'featured';

async function stripe(method: 'GET' | 'POST', path: string, params?: URLSearchParams) {
  const key = Deno.env.get('STRIPE_SECRET_KEY');
  if (!key) throw new Error('STRIPE_SECRET_KEY not set');
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method,
    headers: { Authorization: `Bearer ${key}`, 'content-type': 'application/x-www-form-urlencoded' },
    body: params?.toString(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`stripe: ${data?.error?.message ?? res.status}`);
  return data;
}

// deno-lint-ignore no-explicit-any
const periodEndIso = (o: Record<string, any>): string | null => {
  const s = o?.current_period_end ?? o?.items?.data?.[0]?.current_period_end;
  return s ? new Date(Number(s) * 1000).toISOString() : null;
};

// The caller's own mechanic profile (optionally by id). Always checks ownership.
async function myMechanic(c: Ctx, id?: unknown) {
  let q = c.admin.from('mechanic_profiles').select('*').eq('user_email', c.profile.email);
  if (id) q = q.eq('id', String(id));
  const { data } = await q.limit(1).maybeSingle();
  if (!data) throw new HttpError(403, 'Mechanic profile not found');
  if (!c.user.email_confirmed_at || !c.user.email || c.profile.email !== c.user.email ||
      !roleFor(data.mechanic_type) || c.profile.role !== roleFor(data.mechanic_type)) throw new HttpError(403, 'Mechanic account required');
  return data;
}
const requireVerified = (m: unknown) => {
  if (!eligible(m)) {
    throw new HttpError(403, 'Your profile must be verified before you can do this.');
  }
};

const QUICK_SERVICES = ['oil change','oil service','oil and filter','coolant top','coolant flush','brake fluid','power steering fluid','transmission fluid','differential fluid','washer fluid','battery','light bulb','bulb','headlight','taillight','air filter','cabin filter','fuel filter','tyre','tire','wheel','wiper','spark plug','minor service','minor logbook service','minor inspection','logbook service','log book service','logbook','basic service','rego check','brake pad inspection','brake pad check','suspension inspection','suspension check','exhaust inspection','exhaust check','window regulator','door lock'];
const WORKSHOP_ONLY = ['transmission','gearbox','engine rebuild','engine replacement','clutch replacement','head gasket','cylinder head','turbocharger','differential','axle replacement','suspension replacement','strut replacement','subframe','body repair','panel beating','spray paint','windscreen replacement','major overhaul','timing chain','timing belt replacement','water pump','radiator replacement','major service','full service','cam belt','cambelt'];
const hasAny = (text: string, list: string[]) => { const l = text.toLowerCase(); return list.some((k) => l.includes(k)); };

const PII = ['user_email', 'user_full_name', 'user_phone', 'created_by', 'quote_notes', 'messages', 'address'];
// deno-lint-ignore no-explicit-any
const stripPii = (l: any) => { const o = { ...l }; PII.forEach((k) => delete o[k]); return o; };

// ---- suburb coordinates (public postcode table) ----
const norm = (v: unknown) => String(v ?? '').trim().toLowerCase();
const validPostcode = (p: unknown) => /^\d{4}$/.test(String(p ?? '')) && !String(p).startsWith('1');
function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const r = (d: number) => (d * Math.PI) / 180;
  const a = Math.sin(r(lat2 - lat1) / 2) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(r(lon2 - lon1) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
}
// deno-lint-ignore no-explicit-any
async function loadSuburbRows(admin: any, postcodes: unknown[]) {
  const pcs = [...new Set(postcodes.map(String).filter(validPostcode))];
  if (!pcs.length) return [];
  const { data } = await admin.from('suburbs').select('postcode, locality, state, lat, lon').in('postcode', pcs);
  return data ?? [];
}
// deno-lint-ignore no-explicit-any
function coordsFor(rows: any[], postcode: unknown, suburb: unknown) {
  const inPc = rows.filter((r) => r.postcode === String(postcode));
  if (!inPc.length) return null;
  const exact = inPc.find((r) => norm(r.locality) === norm(suburb));
  if (exact) return { lat: exact.lat, lon: exact.lon };
  return { lat: inPc.reduce((a, r) => a + r.lat, 0) / inPc.length, lon: inPc.reduce((a, r) => a + r.lon, 0) / inPc.length };
}

const handlers: Record<string, (c: Ctx) => Promise<unknown>> = {
  // Public list of verified mechanics. Same fields the old Base44 app returned.
  async getPublicMechanics(c) {
    let q = c.admin.from('mechanic_profiles')
      .select('id, business_name, mechanic_type, suburb, postcode, state, phone, address, available_time_slots, unavailable_until, estimated_turnaround_days, bio, specialties, service_radius_km, accepting_bookings, subscription_tier, subscription_cancel_at')
      .eq('is_active', true).eq('verification_status', 'verified').gt('review_due_on', reviewDate());
    if (c.payload.state) q = q.eq('state', c.payload.state);
    if (c.payload.mechanic_type) q = q.eq('mechanic_type', c.payload.mechanic_type);
    const { data } = await q.limit(500);
    // deno-lint-ignore no-explicit-any
    const list = (data ?? []).map((m: any) => {
      const { subscription_cancel_at, ...rest } = m;
      const live = isPaid(m.subscription_tier) && (!subscription_cancel_at || new Date(subscription_cancel_at) > new Date());
      return { ...rest, address: m.mechanic_type === 'workshop' ? m.address : undefined, available_time_slots: m.available_time_slots || [], specialties: m.specialties || [], subscription_tier: live ? m.subscription_tier : 'free' };
    });
    const rows = await loadSuburbRows(c.admin, list.map((m: { postcode: unknown }) => m.postcode));
    const oLat = Number(c.payload.origin_lat), oLon = Number(c.payload.origin_lon);
    const hasOrigin = c.payload.origin_lat != null && c.payload.origin_lon != null && Number.isFinite(oLat) && Number.isFinite(oLon);
    // deno-lint-ignore no-explicit-any
    const mechanics = list.map((m: any) => {
      const pt = coordsFor(rows, m.postcode, m.suburb);
      return { ...m, lat: pt?.lat ?? null, lon: pt?.lon ?? null, distance_km: pt && hasOrigin ? Math.round(haversineKm(oLat, oLon, pt.lat, pt.lon) * 10) / 10 : null };
    });
    // Featured first, then nearest (when we know where the customer is)
    // deno-lint-ignore no-explicit-any
    mechanics.sort((a: any, b: any) => ((a.subscription_tier === 'featured' ? 0 : 1) - (b.subscription_tier === 'featured' ? 0 : 1)) || ((a.distance_km ?? 1e9) - (b.distance_km ?? 1e9)));
    return { success: true, mechanics };
  },
  // ---------- mechanic preferences ----------
  async updateMechanicPreferences(c) {
    const p = c.payload;
    const m = await myMechanic(c, p.profileId);
    const upd = {
      pref_job_types: arr(p.prefJobTypes).map((x) => str(x, 80)).slice(0, 50),
      pref_fuel_types: arr(p.prefFuelTypes).map((x) => str(x, 40)).slice(0, 20),
      pref_car_makes: arr(p.prefCarMakes).map((x) => str(x, 40)).slice(0, 80),
      pref_max_odometer: num(p.prefMaxOdometer) && Number(p.prefMaxOdometer) > 0 ? Number(p.prefMaxOdometer) : null,
    };
    const { error } = await c.admin.from('mechanic_profiles').update(upd).eq('id', m.id);
    if (error) throw new HttpError(400, error.message);
    return { success: true };
  },

  // ---------- leads ----------
  // A customer sends their quote check out to local mechanics.
  async broadcastMechanicLeads(c) {
    const qid = String(c.payload.id ?? '');
    if (!qid) throw new HttpError(400, 'Missing quote id');
    const { data: q } = await c.admin.from('quote_checks').select('*').eq('id', qid).eq('created_by', c.profile.email).maybeSingle();
    if (!q) throw new HttpError(404, 'Quote not found');
    if (!q.state) throw new HttpError(400, 'Add your state to the quote first');

    const { data: active } = await c.admin.from('mechanic_leads').select('id, is_major_service')
      .eq('quote_check_id', qid).is('target_mechanic_id', null).not('sharing_confirmed_at','is',null).eq('status', 'available').gt('available_until', new Date().toISOString()).limit(1).maybeSingle();
    if (active) return { success: true, is_major_service: !!active.is_major_service, deduped: true };

    const service = str(q.service_type, 200);
    if (!service) throw new HttpError(400, 'Missing service type');
    const isMajor = hasAny(service, WORKSHOP_ONLY);
    let candidates = c.admin.from('mechanic_profiles').select('id').eq('state', q.state)
      .eq('suburb', q.suburb).eq('is_active', true).eq('verification_status', 'verified').gt('review_due_on', reviewDate())
      .or('accepting_bookings.eq.true,accepting_bookings.is.null');
    if (isMajor) candidates = candidates.eq('mechanic_type', 'workshop');
    const { data: available, error: availabilityError } = await candidates.limit(1);
    if (availabilityError || !available?.length) throw new HttpError(409, 'No participating repairer confirmed in your suburb.');
    const isQuick = hasAny(service, QUICK_SERVICES);
    const now = Date.now();
    const row = {
      created_by: c.profile.email,
      quote_check_id: qid, sharing_confirmed_at: new Date(now).toISOString(),
      state: q.state,
      suburb: q.suburb ?? null,
      service_type: service,
      is_major_service: isMajor,
      is_quick_job: isQuick,
      target_mechanic_types: isMajor ? ['workshop'] : ['workshop', 'mobile_mechanic'],
      car_make: q.car_make, car_model: q.car_model, car_year: q.car_year, car_variant: q.car_variant ?? null,
      fuel_type: q.fuel_type ?? null, transmission_type: q.transmission_type ?? null,
      quoted_price: q.quoted_price || q.mechanic_price || q.dealership_price || 0, verdict: q.verdict, odometer: q.odometer, quote_notes: q.quote_notes ?? null,
      available_until: new Date(now + (isQuick ? QUICK_LEAD_AVAILABLE_MINUTES : LEAD_AVAILABLE_MINUTES) * 60_000).toISOString(),
      featured_exclusive_until: new Date(now + (isQuick ? 0 : FEATURED_EXCLUSIVE_MINUTES * 60_000)).toISOString(),
      status: 'available',
      user_email: c.profile.email, user_full_name: c.profile.full_name ?? null, user_phone: c.profile.phone ?? null,
      app_fair_price_low: q.price_low, app_fair_price_high: q.price_high, app_fair_price_average: q.price_average,
      app_verdict: q.verdict, app_bs_meter: q.bs_meter,
    };
    const { error } = await c.admin.from('mechanic_leads').insert(row);
    if (error) throw new HttpError(400, error.message);
    return { success: true, is_major_service: isMajor };
  },

  // What a mechanic is allowed to see. Contact details are only included for leads they have unlocked.
  async getMechanicLeads(c) {
    // A customer checking where their own quote has been sent (no contact details)
    if (c.payload.quote_check_id) {
      const { data: own } = await c.admin.from('quote_checks').select('id').eq('id', String(c.payload.quote_check_id)).eq('created_by', c.profile.email).maybeSingle();
      if (!own) throw new HttpError(404, 'Quote not found');
      const { data: rows } = await c.admin.from('mechanic_leads').select('*').eq('quote_check_id', String(own.id)).order('created_at', { ascending: false }).limit(50);
      // deno-lint-ignore no-explicit-any
      return { leads: (rows ?? []).map((l: any) => ({ ...stripPii(l), created_date: l.created_at })) };
    }
    const m = await myMechanic(c, c.payload.profile_id);
    requireVerified(m);
    const nowIso = new Date().toISOString();
    const { data, error: feedError } = await c.admin.from('mechanic_leads').select('*')
      .eq('state', m.state)
      .or(`target_mechanic_id.is.null,target_mechanic_id.eq.${m.id}`)
      .or(`claimed_by_profile_id.eq.${m.id},and(status.eq.available,available_until.gt.${nowIso})`)
      .order('created_at', { ascending: false }).limit(100);
    if (feedError) throw new HttpError(503, 'Lead feed unavailable.');
    const featured = m.subscription_tier === 'featured' && (!m.subscription_cancel_at || new Date(m.subscription_cancel_at) > new Date());
    const type = m.mechanic_type || 'workshop';
    // deno-lint-ignore no-explicit-any
    const leads = (data ?? []).filter((l: any) => {
      if (l.claimed_by_profile_id === m.id) return true;
      if (!l.sharing_confirmed_at || (l.target_mechanic_id && l.target_mechanic_id !== m.id)) return false;
      if (m.accepting_bookings === false) return false;
      if (l.featured_exclusive_until && new Date(l.featured_exclusive_until) > new Date() && !featured) return false;
      const t = l.target_mechanic_types;
      if (Array.isArray(t) && t.length && !t.includes(type)) return false;
      return true;
    // deno-lint-ignore no-explicit-any
    }).map((l: any) => ({ ...(l.claimed_by_profile_id === m.id ? l : stripPii(l)), created_date: l.created_at, updated_date: l.updated_at }));
    return { leads };
  },

  async claimMechanicLead(c) {
    const m = await myMechanic(c, c.payload.mechanic_profile_id);
    requireVerified(m);
    if (m.accepting_bookings === false) throw new HttpError(403, 'Resume bookings to claim new work.');
    const leadId = String(c.payload.lead_id ?? '');
    const { data: lead } = await c.admin.from('mechanic_leads').select('*').eq('id', leadId).maybeSingle();
    if (!lead || !lead.sharing_confirmed_at || (lead.target_mechanic_id && lead.target_mechanic_id !== m.id)) throw new HttpError(404, 'Lead not found');
    if (lead.claimed_by_profile_id === m.id) throw new HttpError(409, 'You have already unlocked this lead');
    if (lead.status !== 'available') throw new HttpError(409, 'Sorry, another mechanic already unlocked this lead');
    if (lead.available_until && new Date(lead.available_until) <= new Date()) throw new HttpError(410, 'This lead has expired');
    if (lead.state !== m.state) throw new HttpError(403, 'This lead is outside your state');
    const paidActive = isPaid(m.subscription_tier) && (!m.subscription_cancel_at || new Date(m.subscription_cancel_at) > new Date());
    if (lead.featured_exclusive_until && new Date(lead.featured_exclusive_until) > new Date() && !(m.subscription_tier === 'featured' && paidActive)) {
      throw new HttpError(403, 'This lead is exclusive to Featured mechanics for a few more minutes');
    }
    const t = lead.target_mechanic_types;
    if (Array.isArray(t) && t.length && !t.includes(m.mechanic_type || 'workshop')) throw new HttpError(403, 'This lead is not for your type of business');

    // Subscribers unlock freely. Everyone else gets SIGNUP_FREE_LEADS unlocks in total, then needs a plan.
    const freeUsed = Number(m.free_leads_used ?? 0);
    if (!paidActive && freeUsed >= SIGNUP_FREE_LEADS) {
      throw new HttpError(402, 'Your free lead unlocks are used up. Subscribe to a plan to keep unlocking leads.', { subscription_required: true });
    }

    // One database transaction allocates the lead, consumes an unlock and creates the conversation.
    const { data: result, error } = await c.admin.rpc('sc_claim_lead', {
      p_actor:c.user.id, p_mechanic:m.id, p_lead:leadId
    });
    if (error || !result?.success) throw new HttpError(409, 'Could not complete the claim. Refresh your leads and balance.');
    return result;
  },

  async sendQuoteRequest(c) {
    const p = c.payload;
    const { data: m } = await c.admin.from('mechanic_profiles').select('*').eq('id', String(p.mechanic_profile_id ?? '')).maybeSingle();
    if (!eligible(m) || m.accepting_bookings === false) throw new HttpError(404, 'Mechanic not available');
    const notes = str(p.notes, 2000);
    if (notes.length < 5) throw new HttpError(400, 'Please write a message');
    if (!p.service_type) throw new HttpError(400, 'Missing required fields');
    const car = `${str(p.car_year, 6)} ${str(p.car_make, 40)} ${str(p.car_model, 60)}`.trim();
    const opener = [{ role: 'user', message: `Hi, I have a ${car} and I need ${str(p.service_type, 200)}.\n\n${notes}`, timestamp: new Date().toISOString() }];
    const { data: qr, error } = await c.admin.from('quote_requests').insert({
      created_by: c.profile.email, user_email: c.profile.email,
      mechanic_email: m.user_email, mechanic_profile_id: m.id, mechanic_business_name: m.business_name,
      car_make: str(p.car_make, 40), car_model: str(p.car_model, 60), car_year: str(p.car_year, 6),
      service_type: str(p.service_type, 200), suburb: m.suburb, state: m.state,
      original_quoted_price: num(p.original_quoted_price), odometer: num(p.odometer),
      notes, status: 'pending', conversation: opener,
    }).select('id').single();
    if (error) throw new HttpError(400, error.message);
    await c.admin.from('mechanic_notifications').insert({
      created_by: m.user_email, mechanic_email: m.user_email, mechanic_profile_id: String(m.id),
      title: 'New Message from a Customer', message: `${car}: ${str(p.service_type, 100)}. "${notes.slice(0, 80)}"`,
      type: 'quote_request', is_read: false, quote_request_id: String(qr.id),
    });
    return { success: true, quote_request_id: qr.id, id: qr.id };
  },

  async sendJobToMechanic(c) {
    const p = c.payload;
    const { data: m } = await c.admin.from('mechanic_profiles').select('*').eq('id', String(p.mechanic_profile_id ?? '')).maybeSingle();
    if (!eligible(m) || m.accepting_bookings === false) throw new HttpError(404, 'Mechanic not available');
    const { data: q } = await c.admin.from('quote_checks').select('*').eq('id', String(p.quote_check_id ?? '')).eq('created_by', c.profile.email).maybeSingle();
    if (!q) throw new HttpError(404, 'Quote not found');
    if (!m.state || q.state !== m.state || (hasAny(str(q.service_type,200),WORKSHOP_ONLY) && m.mechanic_type !== 'workshop'))
      throw new HttpError(400, 'This repairer does not match the job.');
    const { error } = await c.admin.from('mechanic_leads').insert({
      target_mechanic_id: m.id, sharing_confirmed_at:new Date().toISOString(),
      created_by: c.profile.email, quote_check_id: String(q.id),
      car_make: q.car_make, car_model: q.car_model, car_year: q.car_year, car_variant: q.car_variant ?? null,
      fuel_type: q.fuel_type ?? null, transmission_type: q.transmission_type ?? null,
      service_type: q.service_type, suburb: q.suburb, state: q.state, odometer: q.odometer,
      quoted_price: q.quoted_price, verdict: q.verdict, status: 'available',
      available_until: new Date(Date.now() + 48 * 3600_000).toISOString(),
      quote_notes: str(p.extra_message, 1000) || '',
      app_fair_price_low: q.price_low, app_fair_price_high: q.price_high, app_fair_price_average: q.price_average,
      app_verdict: q.verdict, app_bs_meter: q.bs_meter,
      user_email: c.profile.email, user_full_name: c.profile.full_name ?? null, user_phone: c.profile.phone ?? null,
    });
    if (error) throw new HttpError(400, error.message);
    await c.admin.from('mechanic_notifications').insert({
      created_by: m.user_email, mechanic_email: m.user_email, mechanic_profile_id: String(m.id),
      title: 'New Job Lead', message: `New lead in ${q.suburb} — ${q.service_type} for a ${q.car_make} ${q.car_model}`,
      type: 'quote_request', is_read: false,
    });
    return { success: true, business_name: m.business_name };
  },

  // ---------- diagnostic requests ----------
  async notifyMobileMechanics(c) {
    const { data: r } = await c.admin.from('diagnostic_requests').select('*')
      .eq('id', String(c.payload.diagnostic_request_id ?? '')).eq('user_email', c.profile.email).maybeSingle();
    if (!r) throw new HttpError(404, 'Request not found');
    const type = String(c.payload.mechanic_type ?? 'mobile_mechanic');
    if (!['mobile_mechanic', 'workshop', 'all'].includes(type)) throw new HttpError(400, 'Invalid mechanic type');
    let mq = c.admin.from('mechanic_profiles').select('id, user_email, accepting_bookings')
      .eq('state', r.state).eq('verification_status', 'verified').gt('review_due_on', reviewDate()).eq('is_active', true);
    if (type !== 'all') mq = mq.eq('mechanic_type', type);
    const { data: mechs } = await mq.limit(200);
    // deno-lint-ignore no-explicit-any
    const targets = (mechs ?? []).filter((m: any) => m.accepting_bookings !== false);
    if (targets.length) {
      const msg = `${r.car_year} ${r.car_make} ${r.car_model} in ${r.suburb}, ${r.state}. Problem: "${str(r.problem_description, 80)}". Submit a flat fee offer!`;
      // deno-lint-ignore no-explicit-any
      const {error:notifyError} = await c.admin.from('mechanic_notifications').insert(targets.map((m: any) => ({
        created_by: m.user_email, mechanic_email: m.user_email, mechanic_profile_id: String(m.id),
        title: type === 'mobile_mechanic' ? 'New Mobile Diagnostic Request' : 'New Diagnostic Request', message: msg, type: 'quote_request', is_read: false, quote_request_id: String(r.id),
      })));
      if (notifyError) return {success:true,notified_count:0};
    }
    return { success: true, notified_count: targets.length };
  },

  async getOpenDiagnosticRequests(c) {
    const m = await myMechanic(c);
    requireVerified(m);
    const { data } = await c.admin.from('diagnostic_requests')
      .select('id, car_make, car_model, car_year, problem_description, suburb, state, status, created_at')
      .eq('status', 'open').eq('state', m.state).order('created_at', { ascending: false }).limit(50);
    // deno-lint-ignore no-explicit-any
    return { requests: (data ?? []).map((r: any) => ({ ...r, created_date: r.created_at })) };
  },

  async submitDiagnosticOffer(c) {
    const m = await myMechanic(c);
    requireVerified(m);
    const fee = num(c.payload.flat_fee);
    if (fee === null || fee <= 0 || fee > 5000) throw new HttpError(400, 'Enter a flat fee between $1 and $5,000');
    const { data: r } = await c.admin.from('diagnostic_requests').select('id, user_email, status, state')
      .eq('id', String(c.payload.diagnostic_request_id ?? '')).maybeSingle();
    if (!r || r.state !== m.state || r.status !== 'open') throw new HttpError(404, 'This request is no longer open');
    const { data: dup } = await c.admin.from('diagnostic_offers').select('id')
      .eq('diagnostic_request_id', String(r.id)).eq('mechanic_profile_id', String(m.id)).limit(1).maybeSingle();
    if (dup) throw new HttpError(409, 'You have already sent an offer for this request');
    const { data: offer, error } = await c.admin.from('diagnostic_offers').insert({
      created_by: m.user_email, diagnostic_request_id: String(r.id), mechanic_profile_id: String(m.id),
      mechanic_email: m.user_email, mechanic_business_name: m.business_name, mechanic_suburb: m.suburb,
      mechanic_type: m.mechanic_type, mechanic_phone: m.phone, user_email: r.user_email,
      flat_fee: fee, message: str(c.payload.message, 1000), status: 'pending',
    }).select('*').single();
    if (error) throw new HttpError(400, error.message);
    return { success: true, offer: { ...offer, created_date: offer.created_at } };
  },

  // ---------- mechanic subscription ----------
  async createMechanicCheckout(c) {
    const plan = PLANS[String(c.payload.plan)];
    if (!plan) return { error: 'Unknown plan.' };
    const m = await myMechanic(c);
    requireVerified(m);
    if (isPaid(m.subscription_tier) && m.stripe_subscription_id && (!m.subscription_cancel_at || new Date(m.subscription_cancel_at) > new Date())) {
      return { error: m.subscription_tier === c.payload.plan ? 'You are already on this plan.' : 'Wait until your current plan ends before changing plans.' };
    }
    const origin = originOf(c.req);
    const p = new URLSearchParams({
      mode: 'subscription',
      'line_items[0][quantity]': '1',
      'line_items[0][price_data][currency]': 'aud',
      'line_items[0][price_data][unit_amount]': String(plan.cents),
      'line_items[0][price_data][recurring][interval]': 'month',
      'line_items[0][price_data][product_data][name]': plan.name,
      client_reference_id: c.user.id,
      'metadata[type]': 'mechanic',
      'metadata[user_id]': c.user.id,
      'metadata[mechanic_profile_id]': String(m.id),
      'metadata[plan]': String(c.payload.plan),
      'subscription_data[metadata][mechanic_profile_id]': String(m.id),
      success_url: `${origin}/mechanic-portal?upgrade=success`,
      cancel_url: `${origin}/mechanic-portal?tab=Billing`,
    });
    if (m.stripe_customer_id) p.set('customer', m.stripe_customer_id);
    else p.set('customer_email', c.profile.email);
    const s = await stripe('POST', 'checkout/sessions', p);
    return { url: s.url };
  },

  async getMechanicSubscriptionStatus(c) {
    const m = await myMechanic(c);
    if (!m.stripe_subscription_id) return { has_subscription: false };
    const sub = await stripe('GET', `subscriptions/${m.stripe_subscription_id}`);
    return {
      has_subscription: sub.status === 'active' || sub.status === 'trialing',
      status: sub.status,
      current_period_end: periodEndIso(sub),
      cancel_at_period_end: !!(sub.cancel_at_period_end || sub.cancel_at),
      cancel_at: sub.cancel_at ? new Date(sub.cancel_at * 1000).toISOString() : null,
    };
  },

  async cancelMechanicSubscription(c) {
    const m = await myMechanic(c);
    if (!m.stripe_subscription_id) return { success: false, error: 'No active subscription found.' };
    const sub = await stripe('POST', `subscriptions/${m.stripe_subscription_id}`, new URLSearchParams({ cancel_at_period_end: 'true' }));
    const end = sub.cancel_at ? new Date(sub.cancel_at * 1000).toISOString() : periodEndIso(sub);
    await c.admin.from('mechanic_profiles').update({ subscription_cancel_at: end }).eq('id', m.id);
    return { success: true, cancel_at: end };
  },

  // ---------- partner workshop listing ----------
  async createWorkshopListing(c) {
    const f = c.payload ?? {};
    const row = {
      created_by: c.profile.email, user_email: c.profile.email,
      business_name: str(f.business_name, 120), abn: str(f.abn, 20), landline_number: str(f.landline_number, 30),
      address: str(f.address, 200), suburb: str(f.suburb, 80), state: str(f.state, 5),
      specialties: Array.isArray(f.specialties) ? f.specialties.map((x: unknown) => str(x, 60)).slice(0, 3) : [],
      legal_accepted: !!f.legal_accepted, subscription_tier: 'free', profile_views: 0,
    };
    if (!row.business_name || !row.abn || !row.landline_number || !row.address || !row.suburb || !row.state) throw new HttpError(400, 'Missing required fields');
    const { data, error } = await c.admin.from('workshops').insert(row).select('*').single();
    if (error) throw new HttpError(400, error.message);
    return { success: true, workshop: data };
  },

  // Pro plan for a partner workshop listing ($39/month AUD)
  async createProCheckout(c) {
    const { data: w } = await c.admin.from('workshops').select('id, subscription_tier').eq('id', String(c.payload.workshop_id ?? '')).eq('user_email', c.profile.email).maybeSingle();
    if (!w) throw new HttpError(404, 'Workshop not found');
    if (w.subscription_tier === 'pro') return { error: 'This workshop is already on Pro.' };
    const origin = originOf(c.req);
    const p = new URLSearchParams({
      mode: 'subscription',
      'line_items[0][quantity]': '1',
      'line_items[0][price_data][currency]': 'aud',
      'line_items[0][price_data][unit_amount]': String(PRO_WORKSHOP_CENTS),
      'line_items[0][price_data][recurring][interval]': 'month',
      'line_items[0][price_data][product_data][name]': 'ServCheck Workshop Pro',
      client_reference_id: c.user.id,
      'metadata[user_id]': c.user.id,
      'metadata[workshop_id]': String(w.id),
      'subscription_data[metadata][workshop_id]': String(w.id),
      success_url: `${origin}/workshop-dashboard?success=1`,
      cancel_url: `${origin}/workshop-dashboard?cancelled=1`,
    });
    p.set('customer_email', c.profile.email);
    const s = await stripe('POST', 'checkout/sessions', p);
    return { url: s.url };
  },
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const userClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
    });
    const { data: { user } } = await userClient.auth.getUser();
    if (!user) throw new HttpError(401, 'unauthenticated');
    const body = await req.json().catch(() => ({}));
    const fn = String(body.fn ?? '');
    const handler = handlers[fn];
    if (!Object.hasOwn(handlers, fn) || !handler) throw new HttpError(501, `function "${fn}" is not ported yet`);
    if (['broadcastMechanicLeads','sendQuoteRequest','sendJobToMechanic'].includes(fn) && body.payload?.consent !== true)
      throw new HttpError(400, 'Confirm who may receive this request.');
    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);
    const { data: profile } = await admin.from('profiles').select('*').eq('id', user.id).single();
    if (!profile) throw new HttpError(404, 'profile not found');
    if (!user.email || user.email !== profile.email) throw new HttpError(403, 'Account email mismatch');
    if (['broadcastMechanicLeads','sendQuoteRequest','sendJobToMechanic','notifyMobileMechanics'].includes(fn) &&
      (profile.role !== 'user' || !user.email_confirmed_at)) throw new HttpError(403, 'Driver account required');
    return json(await handler({ user, profile, admin, payload: body.payload ?? {}, req }));
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.message, ...e.extra }, e.status);
    console.error('mechanic fn error:', e);
    return json({ error: 'internal error' }, 500);
  }
});
