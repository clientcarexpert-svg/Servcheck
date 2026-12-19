import { useState } from 'react';
import { compare, labels } from '@/lib/quoteRange';

export default function QuotePreview() {
  const [price, setPrice] = useState(620);
  const tier = compare({ quoted_price: price, price_low: 380, price_average: 470, price_high: 560 });
  const position = value => ((value - 200) / 600 * 100) + '%';
  return (
    <section className="relative bg-white text-slate-900 rounded-3xl p-5 sm:p-7 shadow-xl" aria-label="Interactive example">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-bold uppercase tracking-widest text-slate-500">Example only</span>
        <span className="text-sm font-semibold">Front brake pads</span>
      </div>
      <div className="flex items-center justify-between gap-2 mt-5" aria-live="polite">
        <output htmlFor="demo-price" className="font-heading font-black text-4xl tabular-nums">${price}</output>
        <span className={'text-sm font-bold px-3 py-1.5 rounded-full ' + (price < 380 || price > 560 ? 'bg-orange-100 text-orange-900' : 'bg-emerald-100 text-emerald-900')}>{labels[tier]}</span>
      </div>
      <div className="relative mt-6">
        <div className="absolute inset-x-0 top-4 h-2 bg-slate-200 rounded-full">
          <div className="absolute inset-y-0 bg-teal-600 rounded-full" style={{ left: position(380), width: '30%' }}/>
        </div>
        <input id="demo-price" type="range" min="200" max="800" step="10" value={price}
          aria-valuetext={price + ' Australian dollars'} onChange={e => setPrice(Number(e.target.value))}
          className="relative w-full h-10 cursor-pointer appearance-none bg-transparent accent-slate-950 [&::-webkit-slider-runnable-track]:bg-transparent [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-slate-900 [&::-webkit-slider-thumb]:ring-2 [&::-webkit-slider-thumb]:ring-white" />
      </div>
      <div className="text-sm font-semibold text-teal-800 text-center">Sample range · $380 – $560</div>
      <p className="text-sm mt-4 pt-4 border-t text-slate-700 min-h-16">{price > 560 ? 'Ask whether the quote also includes rotors, sensors or extra labour.' : price < 380 ? 'Check that both wheels, parts, fitting and GST are included.' : 'Compare the parts brand and warranty before choosing.'}</p>
      <label htmlFor="demo-price" className="text-xs text-slate-500">Move the slider to try a quote. Figures are illustrative.</label>
    </section>
  );
}
