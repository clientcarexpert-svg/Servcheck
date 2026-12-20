import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight, ChevronRight } from "lucide-react";
import { guides } from "@/lib/guides";
import { amount } from "@/lib/quoteRange";
import SEOFooter from "@/components/SEOFooter";

const heading = "text-xl font-black tracking-tight text-[#0b1120] mt-8 mb-3";
const link = "font-semibold text-[#1a237e] underline underline-offset-4";
const format = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" });

function Compare() {
  const [totals, setTotals] = useState(["", ""]);
  const [a, b] = totals.map(amount);
  return (
    <section className="rounded-2xl bg-white p-5 border border-slate-200 mt-6">
      <h2 className="font-bold text-lg text-slate-900">Compare two fitted totals</h2>
      <p className="text-sm mt-1">Enter matching GST-inclusive amounts in AUD. This calculation stays on your device.</p>
      <div className="grid grid-cols-2 gap-3 my-4">
        {totals.map((value, i) => (
          <label className="text-sm font-bold min-w-0" key={i}>Quote {i ? "B" : "A"} ($)
            <input inputMode="decimal" placeholder="0.00" maxLength={12} value={value}
              onChange={e => setTotals(totals.map((v, j) => i === j ? e.target.value : v))}
              className="block w-full rounded-xl border border-slate-300 px-3 py-2 mt-1 text-base" />
          </label>
        ))}
      </div>
      <p aria-live="polite" className="font-semibold text-[#1a237e]">
        {a && b ? a === b ? "The totals match." : `Quote ${a < b ? "A" : "B"} is ${format.format(Math.abs(a-b)/100)} lower.`
          : "Enter two positive amounts using digits and an optional decimal point."}
      </p>
    </section>
  );
}

function Cards({ items }) {
  return <div className="grid sm:grid-cols-2 gap-3">
    {items.map(g => <Link key={g.slug} to={`/guides/${g.slug}`}
      className="group bg-white border border-slate-200 rounded-2xl p-5 hover:border-orange-400 transition-colors">
      <span className="flex justify-between items-center text-xs text-slate-600 font-bold uppercase tracking-wider">
        {g.topic}<ArrowRight className="w-4 h-4 text-orange-600 group-hover:translate-x-1 transition-transform" />
      </span>
      <h3 className="text-lg font-extrabold text-slate-900 my-2 leading-snug">{g.title}</h3>
      <p className="text-sm leading-relaxed">{g.description}</p>
    </Link>)}
  </div>;
}

function Method() {
  return <>
    <h2 className={heading}>What goes into the estimate?</h2>
    <p>ServCheck asks AI to estimate the work in Australian dollars including GST. It uses your vehicle, location and job details. The estimate requests exclude the quoted total and individual price fields. The app checks that estimated components add up before comparing your total.</p>
    <h2 className={heading}>When does web research count?</h2>
    <p>A separate search looks for comparable installed prices in Australia. A cross-check requires a comparable range and matching retrieved links from at least two distinct hostnames. If the ranges overlap, the wider outer limits are used. Conflicting ranges can stop the check. Without sufficient matches the app can return an AI-only estimate.</p>
    <p className="mt-3">Different websites may share a source. Search results can be out of date or miss local conditions. ServCheck has no independently verified accuracy percentage or official schedule of repair prices.</p>
    <h2 className={heading}>How are prices classified?</h2>
    <p>For an illustrative $400–$600 range with a $500 central estimate, $400 through $500 is within range and over $500 through $600 is at the upper end. A $620 quote is above range. A $750 quote is 25% over the upper limit, the threshold for well above. At $340, 15% below the lower limit, the result is well below.</p>
    <h2 className={heading}>What should I check before relying on it?</h2>
    <p>Confirm the scan, parts grade, quantities, labour, GST and warranty. If scanned charges cannot be reconciled, compare only the total. An unusual price can reflect different work. Ask for a second itemised quote before drawing conclusions about a workshop.</p>
    <h2 className={heading}>What does a check cost?</h2>
    <p>Sign in to run a check for five credits. Eligible first accounts on a device receive five credits. Before uploading, cover personal and payment details. Read about <Link className={link} to="/faq#credits">credits</Link> and <Link className={link} to="/privacy">data handling</Link>.</p>
  </>;
}

export default function Guides({ guide = null, method = false }) {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  const symptoms = guide?.slug === "describe-car-symptoms";
  const title = guide?.title || (method ? "How ServCheck estimates repair costs" : "Car repair guides for Australian drivers");
  return <>
    <article className="text-slate-700 leading-7">
      <header className="bg-[#0b1120] text-white">
        <div className="max-w-3xl mx-auto px-5 py-9 sm:py-12">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-slate-300 mb-6">
            <Link to="/">ServCheck</Link><ChevronRight size={14} />
            {guide && <><Link to="/guides">Guides</Link><ChevronRight size={14} /></>}
            <span aria-current="page" className="text-orange-300">{guide?.topic || (method ? "Methodology" : "Guides")}</span>
          </nav>
          <h1 className="font-black text-3xl sm:text-4xl tracking-tight leading-tight">{title}</h1>
          <p className="mt-4 text-slate-200 text-lg leading-relaxed">{guide?.answer || (method
            ? "ServCheck compares a mechanic’s quote with an AI estimate for similar work in Australia. The range helps you decide what to ask a workshop. It cannot establish the condition of your car or prove overcharging."
            : "Start with the question on your mind. Each guide includes a worked example and a message you can take to your workshop.")}</p>
        </div>
      </header>
      <div className="max-w-3xl mx-auto px-5 pb-5">
        {guide ? <>
          <p className="mt-6 text-sm text-slate-600">By ServCheck · Illustrative example{!symptoms && " · All prices are hypothetical AUD amounts"}</p>
          <h2 className={heading}>{guide.question}</h2>
          <p>{guide.example}</p>
          {guide.slug === "compare-mechanic-quotes" && <Compare />}
          <h2 className={heading}>What to check</h2>
          <ol className="list-decimal pl-5 space-y-3 marker:font-bold marker:text-orange-700">
            {guide.steps.map(step => <li key={step} className="pl-2">{step}</li>)}
          </ol>
          <aside className="my-7 rounded-2xl bg-orange-50 border border-orange-200 p-5">
            <h2 className="text-orange-900 font-bold text-sm mb-2">Ask your workshop</h2>
            <blockquote className="text-slate-900">“{guide.ask}”</blockquote>
          </aside>
          {guide.source && <p className="text-sm">Further reading · <a className={link} href={guide.source.url}>{guide.source.name}</a></p>}
        </> : method ? <Method /> : null}
        <h2 className={heading}>{guide ? "Related guides" : "Browse guides"}</h2>
        <Cards items={guide ? guides.filter(g => guide.related.includes(g.slug)) : guides} />
        <div className="mt-8 flex flex-wrap items-center gap-5 text-sm">
          <Link className="inline-flex items-center gap-2 font-bold rounded-xl px-5 py-3 bg-[#0b1120] text-white" to={symptoms ? "/symptom-checker" : "/check-quote"}>
            {symptoms ? "Open symptom checker" : "Check a quote"} <ArrowRight size={16} className="text-orange-400" />
          </Link>
          {!method && <Link to="/how-it-works" className={link}>How estimates work</Link>}
        </div>
      </div>
    </article>
    <SEOFooter />
  </>;
}
