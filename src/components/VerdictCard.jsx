import { compare, labels } from '@/lib/quoteRange';
export const getTier = compare;
const money = value => Number(value).toLocaleString('en-AU',{style:'currency',currency:'AUD',maximumFractionDigits:2,minimumFractionDigits:0});
export default function VerdictCard({ data }) {
  const tier = compare(data);
  if (!tier) return <p role="status">There is not enough information to compare this quote.</p>;
  const prices = [Number(data.price_low), Number(data.price_average), Number(data.price_high)];
  const quote = Number(data.quoted_price);
  const ceiling = Math.max(quote, prices[2]) * 1.08;
  const floor = Math.min(quote, prices[0]) * .90;
  const pos = x => ((x - floor) / (ceiling - floor) * 100) + '%';
  const above = quote > prices[2], below = quote < prices[0];
  return (
    <section className="p-5 sm:p-7 rounded-3xl bg-slate-950 text-white shadow-lg">
      <p className="text-xs uppercase tracking-widest font-bold text-teal-300">AI estimate · AUD</p>
      <h2 className="font-heading text-2xl font-bold mt-2">{labels[tier]}</h2>
      <p className="mt-2 text-slate-200">Your quote of <strong>{money(quote)}</strong> is {above ? money(quote-prices[2]) + ' above' : below ? money(prices[0]-quote) + ' below' : 'within'} the estimated range.</p>
      <div aria-hidden="true" className="relative my-6 h-2 bg-slate-700 rounded-full">
        <div className="absolute h-full bg-teal-400 rounded-full" style={{left: pos(prices[0]),right: (100-parseFloat(pos(prices[2])))+'%'}} />
        <div className="absolute -translate-x-1/2 -top-1 w-4 h-4 bg-orange-400 border-2 border-white rounded-full" style={{left: pos(quote)}} />
      </div>
      <dl className="grid grid-cols-3 gap-2">{['Low','Typical','High'].map((name,i) =>
        <div key={name} className="bg-white/10 rounded-xl p-2 sm:p-4"><dt className="text-xs text-slate-300">{name}</dt><dd className="font-bold text-sm sm:text-xl break-words">{money(prices[i])}</dd></div>)}</dl>
      <p className="mt-4 text-sm leading-relaxed text-slate-200">{above ? 'Ask for an itemised breakdown and compare another written quote for the same work.' : below ? 'Confirm the parts brand, quantities, labour and warranty in writing.' : 'Check whether parts, labour, GST and warranty match the estimate.'}</p>
      {data.high_variance_caveat && <p className="mt-3 text-sm text-orange-200">{data.high_variance_caveat}</p>}
      <details className="mt-4 border-t border-slate-700 pt-3 text-sm"><summary className="cursor-pointer font-bold">How this comparison works</summary>
        <p className="mt-2 text-slate-300">AI estimates comparable work using vehicle, service and area details. Local evidence may be limited. We compare the entered amount against those estimates. A difference alone cannot establish overcharging, parts quality or actual savings.</p>
      </details>
    </section>
  );
}
