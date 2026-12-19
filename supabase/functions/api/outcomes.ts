import { HttpError } from './errors.ts';

type OutcomeContext = {
  user: { id: string; email?: string; email_confirmed_at?: string };
  profile: { role: string; email: string };
  payload: Record<string, unknown>;
  // deno-lint-ignore no-explicit-any
  admin: any;
};
const fields = 'decision,paid_cents,same_scope,consent_at,updated_at';
const decisions = ['stayed', 'switched', 'deciding', 'declined'];
const version = '2026-12-19';

export const outcomeHandlers = {
  async quoteOutcome({ admin, user, profile, payload }: OutcomeContext) {
    if (!user.email_confirmed_at || !user.email || profile.email !== user.email) throw new HttpError(403, 'Confirm your email first.');
    const quoteId = String(payload.id ?? '');
    const { data: owned, error } = await admin.from('quote_checks').select('id,quoted_price')
      .eq('id', quoteId).eq('created_by', user.email).maybeSingle();
    if (error || !owned) throw new HttpError(404, 'Quote unavailable.');
    const table = () => admin.from('sc_quote_outcomes');
    const {data: existing, error: readError} = await table().select(fields)
      .eq('quote_id', quoteId).eq('owner_id', user.id).maybeSingle();
    if (readError) throw new HttpError(503, 'Follow-up unavailable.');
    if (payload.action === 'read') return { outcome: existing };
    if ((existing?.updated_at ?? null) !== payload.revision) throw new HttpError(409, 'This entry changed. Reopen the saved quote.');
    if (payload.action === 'delete' && existing) {
      const {data, error: deleteError} = await table().delete().eq('owner_id', user.id).eq('quote_id',quoteId)
        .eq('updated_at', existing.updated_at).select('quote_id').maybeSingle();
      if (deleteError || !data) throw new HttpError(409, 'Could not remove entry. Reopen the saved quote.');
      return {outcome:null};
    }
    if (payload.action !== 'save' || profile.role !== 'user' || !(Number(owned.quoted_price)>0))
      throw new HttpError(403,'Only drivers can record completed quote outcomes.');
    const decision = typeof payload.decision === 'string' ? payload.decision : '';
    const finished = decision === 'stayed' || decision === 'switched';
    const cents = finished ? payload.paid_cents ?? null : null;
    const same = finished ? payload.same_scope ?? null : null;
    if (!decisions.includes(decision) || (same !== null && typeof same !== 'boolean') ||
      (cents !== null && (typeof cents !== 'number' || !Number.isSafeInteger(cents) || cents < 1 || cents > 100000000)))
      throw new HttpError(400,'Check the decision and total.');
    const consent = same === true && cents !== null && payload.consent === true;
    const now = new Date().toISOString();
    const values = { decision, paid_cents:cents, same_scope:same, updated_at:now,
      consent_at:consent ? now : null, consent_version:consent ? version : null };
    const query = existing ? table().update(values).eq('quote_id',quoteId).eq('owner_id',user.id).eq('updated_at',existing.updated_at)
      : table().insert({...values, quote_id:quoteId, owner_id:user.id});
    const {data, error: writeError} = await query.select(fields).maybeSingle();
    if (writeError || !data) throw new HttpError(409, 'Could not save. Refresh your quote and retry.');
    return { outcome:data };
  },

  async estimateFeedback({admin, profile, user}: OutcomeContext) {
    if (profile.role !== 'admin' || !user.email_confirmed_at) throw new HttpError(403,'Reviewer access required.');
    const {data,error} = await admin.rpc('sc_estimate_feedback');
    if (error) throw new HttpError(503,'Comparison summary unavailable.');
    return { summary:data?.[0] ?? null };
  }
};
