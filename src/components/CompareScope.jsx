import { useState } from 'react';
import { amount } from '@/lib/quoteRange';
import { toast } from 'sonner';

const items = [
  'Same work, quantities and parts grade',
  'Labour, GST and all fees included in both totals',
  'Comparable warranties and exclusions'
];
const aud = new Intl.NumberFormat('en-AU', {style:'currency',currency:'AUD'});

export default function CompareScope({quote}) {
  const [price, setPrice] = useState('');
  const [checks, setChecks] = useState([]);
  const original = amount(quote.quoted_price);
  const other = amount(price);
  const delta = other - original;
  const match = items.every((_,i)=>checks.includes(i));
  const message = 'Hi, could you please itemise the work on my ' +
    [quote.car_year, quote.car_make, quote.car_model].filter(Boolean).join(' ') +
    '? I’d like to understand what needs attention now and why, the parts and quantities, labour, total including GST and fees, warranty and exclusions. Please contact me for approval before any additional work. Thanks.';
  return <section className="rounded-2xl border border-teal-200 bg-teal-50/50 p-5 space-y-3">
    <h2 className="font-heading font-bold text-lg">Ask for an itemised quote</h2>
    <p className="text-sm leading-relaxed">{message}</p>
    <button type="button" className="rounded-xl bg-teal-800 text-white px-4 py-3 text-sm font-bold"
      onClick={async()=>{try { await navigator.clipboard.writeText(message); toast.success('Message copied. Nothing sent.'); }
        catch { toast.info('Select and copy the message above.'); }}}>Copy message</button>
    <details className="border-t border-teal-200 pt-3">
      <summary className="cursor-pointer font-bold text-sm py-2">Already have a second quote? Compare totals</summary>
      <p className="text-xs py-2">This comparison stays on this screen. No credits needed.</p>
      <label className="block text-sm font-medium">Second total in AUD
        <input className="w-full p-3 mt-1 mb-2 border bg-white text-slate-900 rounded-xl" inputMode="decimal"
          value={price} placeholder="e.g. 495.50" onChange={e=>{setPrice(e.target.value); setChecks([]);}}/>
      </label>
      {items.map((line,i)=><label key={line} className="flex gap-2 items-start py-2 text-sm">
        <input className="size-5 shrink-0 accent-teal-800" type="checkbox" checked={checks.includes(i)}
          onChange={e=>setChecks(e.target.checked?[...checks,i]:checks.filter(n=>n!==i))}/>{line}</label>)}
      <div role="status" className="mt-2 rounded-xl bg-white p-3 text-sm text-teal-950">
        {!other ? 'Enter a positive amount with up to two decimal places.' : !match ? 'Confirm all three details before comparing. Ask about any differences first.' :
          <>First {aud.format(original/100)} · Second {aud.format(other/100)}<br/>
            <strong>{delta === 0 ? 'The totals match.' : 'The second quote is ' + aud.format(Math.abs(delta)/100) + (delta>0?' higher.':' lower.')}</strong>
            <p className="text-xs mt-1">This is a difference between quotes. Confirm the final invoice and discuss safety with a qualified repairer.</p></>}
      </div>
    </details>
  </section>;
}
