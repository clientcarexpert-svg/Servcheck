export const states = ['NSW','VIC','QLD','WA','SA','TAS','ACT','NT'];
export const reviewItems = {
  identity: 'Business name, active ABN and authority to represent the business checked',
  address: 'Address evidence matches the applicant and business type',
  credentials: 'Relevant repair business and trade credentials checked with issuer, including class and expiry',
  scope: 'Advertised jobs and any specialist or inspection authorisations checked for this jurisdiction',
};

export function validABN(input) {
  const digits = String(input ?? '').replace(/\s/g, '');
  if (!/^\d{11}$/.test(digits) || digits[0] === '0') return false;
  return [10,1,3,5,7,9,11,13,15,17,19].reduce((sum,w,i) =>
    sum + (Number(digits[i]) - (i === 0 ? 1 : 0)) * w, 0) % 89 === 0;
}
export function roleFor(type) {
  return type === 'workshop' ? 'mechanic' : type === 'mobile_mechanic' ? 'mobile_mechanic' : null;
}
// The internal review deadline is exclusive and measured in Sydney calendar days.
export function reviewDate() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone:'Australia/Sydney', year:'numeric', month:'2-digit', day:'2-digit' }).format(new Date());
}
export function validDeadline(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(value);
  const today = reviewDate();
  return Number.isFinite(time) && new Date(time).toISOString().slice(0,10) === value &&
    value > today && time - Date.parse(today) <= 365 * 86400000;
}
export function eligible(profile) {
  return profile?.verification_status === 'verified' && profile.is_active === true && validDeadline(profile.review_due_on) && Boolean(roleFor(profile.mechanic_type));
}
export function belongsTo(path, uid) {
  return Boolean(uid) && typeof path === 'string' && path.split('/')[0] === uid &&
    /^[a-zA-Z0-9_-]+\/[\w.-]+\.(jpg|jpeg|png|pdf)$/i.test(path) && !path.includes('..');
}
export function complete(profile) {
  return !!profile && Boolean(roleFor(profile.mechanic_type)) && states.includes(profile.state) &&
    validABN(profile.abn) && /^\d{4}$/.test(profile.postcode) &&
    ['business_name','suburb','phone','mvri_licence_number','mvri_licence_type','utility_bill_url',
      ...(profile.mechanic_type === 'workshop' ? ['address'] : [])]
      .every(k => typeof profile[k] === 'string' && profile[k].trim().length > 0);
}
export function canApprove(p, checks) {
  return p?.verification_status === 'pending' && complete(p) && validDeadline(checks?.review_due_on) &&
    Object.keys(reviewItems).every(k => checks?.[k] === true);
}
export function identityChanged(old, patch) {
  return ['business_name','mechanic_type','abn','address','state','suburb','postcode','phone','specialties',
    'mvri_licence_number','mvri_licence_type','utility_bill_url'].some(k =>
    Object.hasOwn(patch,k) && JSON.stringify(patch[k] ?? '') !== JSON.stringify(old[k] ?? ''));
}
