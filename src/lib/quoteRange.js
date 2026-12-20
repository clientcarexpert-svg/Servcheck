// Convert AUD to cents before comparison. Reject missing, partial and non-money values.
export function amount(input) {
  if (!['string','number'].includes(typeof input) || !/^\d+(\.\d{1,2})?$/.test(String(input).trim())) return null;
  const cents = Math.round(Number(input) * 100);
  return cents > 0 && Number.isSafeInteger(cents * 125) ? cents : null;
}

export function validRange(data) {
  const [lo, mid, hi] = [data?.price_low, data?.price_average, data?.price_high].map(amount);
  return Boolean(lo && mid && hi && lo <= mid && mid <= hi && lo < hi);
}

export function compare(data) {
  const q = amount(data?.quoted_price);
  if (!q || !validRange(data)) return null;
  const [lo, mid, hi] = [data.price_low, data.price_average, data.price_high].map(amount);
  if (q * 100 <= lo * 85) return 'suspicious';
  if (q < lo) return 'great';
  if (q <= mid) return 'fair';
  if (q <= hi) return 'market';
  return q * 100 >= hi * 125 ? 'ripoff' : 'high';
}

export const labels = {
  suspicious: 'Well below range', great: 'Below range', fair: 'Within range',
  market: 'Upper end of range', high: 'Above range', ripoff: 'Well above range'
};

export function checkedEstimate(result, quote) {
  if (!validRange(result)) throw new Error('No usable price range');
  const tier = compare({ ...result, quoted_price: quote });
  if (quote != null && !tier) throw new Error('Invalid quote amount');
  // Preserve the existing storage enum. Estimate-only rows have no quoted price.
  return {
    price_low: Number(result.price_low), price_average: Number(result.price_average),
    price_high: Number(result.price_high), quoted_price: quote,
    verdict: ({ suspicious: 'too_cheap', great: 'great_deal', market: 'market_rate' })[tier] || tier || 'fair'
  };
}

export function estimateDetails(r) {
  const clean = v => typeof v === 'string' ? v.trim().slice(0, 2000) : '';
  const list = v => Array.isArray(v) ? v.slice(0, 20) : [];
  return {
    summary: clean(r?.summary),
    high_variance_caveat: clean(r?.high_variance_caveat),
    mechanic_questions: list(r?.mechanic_questions).map(clean).filter(Boolean),
    whats_included: list(r?.whats_included).map(line => ({
      item: clean(line?.item), description: clean(line?.description)
    })).filter(line => line.item)
  };
}
