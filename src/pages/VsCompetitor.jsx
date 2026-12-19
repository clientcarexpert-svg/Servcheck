import { Link } from "react-router-dom";
import SEOHead from "../components/SEOHead";
import { CheckCircle2, ArrowRight } from "lucide-react";

const FAQS = (brand) => [
  {
    q: "Is ServCheck free to try?",
    a: "The first eligible account on a device receives five credits for one check.",
  },
  {
    q: `Do I need to have used ${brand}?`,
    a: `No. ServCheck works with any quote from any mechanic — whether it came from ${brand}, your local workshop, a dealer, or anywhere else.`,
  },
  {
    q: "How accurate is ServCheck?",
    a: "AI estimates vary with parts, labour and location. Compare the written scope before deciding.",
  },
];

function ComparisonCard({ index, brand, servcheck }) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">
      <div className="flex items-start gap-3">
        <div className="h-7 w-7 rounded-full bg-[#1a237e] text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
          {index}
        </div>
        <div className="space-y-3 flex-1">
          <p className="text-slate-600 text-sm sm:text-base leading-relaxed">{brand}</p>
          <div className="flex items-start gap-2 pt-3 border-t border-slate-100">
            <CheckCircle2 className="h-5 w-5 text-[#f97316] flex-shrink-0 mt-0.5" />
            <p className="text-[#1a237e] font-bold text-sm sm:text-base leading-relaxed">{servcheck}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function VsCompetitor({ competitor, slug }) {
  const faqs = FAQS(competitor);

  return (
    <div className="min-h-screen bg-slate-50">
      <SEOHead
        title={`ServCheck vs ${competitor} — Find out if your quote is fair`}
        description={`Compare a repair quote with an AI estimate. ServCheck is independent of ${competitor}.`}
        path={`/vs/${slug || competitor.toLowerCase().replace(/[^a-z0-9]+/g, "")}`}
      />

      {/* Minimal logo bar (no nav) */}
      <div className="bg-white border-b border-slate-100">
        <div className="max-w-3xl mx-auto px-4 py-4">
          <Link to="/" className="flex items-center gap-2 w-fit">
            <img
              src="https://media.base44.com/images/public/69c3e608178c08315713aa79/d1f539b4e_generated_image.png"
              alt="ServCheck"
              className="h-8 w-8 object-contain"
            />
            <span className="font-heading font-bold text-xl tracking-tight text-[#1a237e]">
              Serv<span className="text-[#f97316]">Check</span>
            </span>
          </Link>
        </div>
      </div>

      <main className="max-w-3xl mx-auto px-4 py-10 sm:py-14">
        {/* Headline */}
        <div className="text-center mb-10 sm:mb-14">
          <p className="text-xs font-bold uppercase tracking-wider text-[#f97316] mb-3">
            ServCheck vs {competitor}
          </p>
          <h1 className="text-3xl sm:text-5xl font-heading font-black text-[#1a237e] leading-tight">
            Already have a {competitor} quote?
          </h1>
          <p className="text-2xl sm:text-3xl font-heading font-black text-slate-700 mt-2">
            Find out if it's <span className="text-[#f97316]">actually fair.</span>
          </p>
        </div>

        {/* Comparison cards */}
        <div className="space-y-4 mb-10">
          <ComparisonCard
            index={1}
            brand={`${competitor} — check what the written quote covers.`}
            servcheck="ServCheck helps you compare the scope of repair work."
          />
          <ComparisonCard
            index={2}
            brand={`${competitor} — confirm parts and labour separately.`}
            servcheck="ServCheck provides an indicative AI estimate."
          />
          <ComparisonCard
            index={3}
            brand={`${competitor} — check any booking or cancellation fees.`}
            servcheck="ServCheck sells check credits and paid workshop plans."
          />
        </div>

        {/* CTA */}
        <div className="text-center mb-12">
          <Link
            to="/check-quote"
            className="inline-flex items-center justify-center gap-2 bg-[#1a237e] hover:bg-[#0f1659] text-white font-heading font-bold text-base sm:text-lg px-8 py-4 rounded-2xl shadow-lg transition-colors w-full sm:w-auto"
          >
            Check My Quote Now <ArrowRight className="h-5 w-5" />
          </Link>
          <p className="text-xs text-slate-500 mt-3">Sign in required · 5 credits per check</p>
        </div>

        {/* FAQ */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7">
          <h2 className="text-xl sm:text-2xl font-heading font-black text-[#1a237e] mb-5">
            Frequently asked
          </h2>
          <div className="space-y-5">
            {faqs.map((f, i) => (
              <div key={i} className="pb-5 border-b border-slate-100 last:border-b-0 last:pb-0">
                <p className="font-bold text-[#1a237e] text-sm sm:text-base mb-1.5">{f.q}</p>
                <p className="text-slate-600 text-sm leading-relaxed">{f.a}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-xs text-slate-400 mt-10">
          ServCheck is independent and not affiliated with {competitor}.
        </p>
      </main>
    </div>
  );
}