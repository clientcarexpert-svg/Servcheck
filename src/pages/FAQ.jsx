import { useEffect } from "react";
import { motion } from "framer-motion";
import { ChevronDown, HelpCircle } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

import { FAQS } from "@/lib/faq";

function FAQItem({ q, a, defaultOpen = false }) {
  return (
    <details open={defaultOpen} className="group border-b border-slate-100 last:border-0">
      <summary className="cursor-pointer flex items-center justify-between gap-4 py-4 list-none font-semibold text-sm text-slate-800">
        {q}
        <ChevronDown className="h-4 w-4 shrink-0 text-slate-500 transition-transform group-open:rotate-180" />
      </summary>
      <p className="text-sm text-slate-600 leading-relaxed pb-4">{a}</p>
    </details>
  );
}

function slugify(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export default function FAQ() {
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      const id = location.hash.slice(1);
      const el = document.getElementById(id);
      if (el) {
        setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
      }
    }
  }, [location.hash]);

  const openAbout = location.hash === "#about-servcheck";

  return (
    <div className="max-w-2xl mx-auto px-4 py-10 sm:py-14">

      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-10 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-slate-200 bg-white text-xs font-semibold text-slate-500 uppercase tracking-wide mb-5">
          <HelpCircle className="h-3.5 w-3.5 text-slate-400" /> Help Centre
        </div>
        <h1 className="font-heading font-black text-4xl text-[#1a237e] mb-3 leading-tight">
          Frequently Asked<br />
          <span className="text-[#f97316]">Questions</span>
        </h1>
        <p className="text-slate-500 text-base leading-relaxed max-w-md mx-auto">
          Everything you need to know about ServCheck — how it works, credits, privacy, and more.
        </p>
      </motion.div>

      {/* FAQ Sections */}
      <div className="space-y-6">
        {FAQS.map((section, si) => {
          const sectionId = slugify(section.category);
          const isAboutSection = sectionId === "about-servcheck";
          return (
            <motion.div
              key={section.category}
              id={sectionId}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: si * 0.07 }}
              className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden scroll-mt-20"
            >
              <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50">
                <h2 className="text-xs font-bold uppercase tracking-widest text-slate-500">{section.category}</h2>
              </div>
              <div className="px-5">
                {section.questions.map(({ q, a }) => (
                  <FAQItem key={q} q={q} a={a} defaultOpen={isAboutSection && openAbout} />
                ))}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* CTA */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="mt-10 rounded-2xl bg-gradient-to-br from-[#1a237e] to-[#1565c0] p-6 text-center"
      >
        <p className="font-heading font-bold text-white text-lg mb-1">Still have questions?</p>
        <p className="text-blue-200 text-sm mb-4"><Link className="underline" to="/how-it-works">How estimates work</Link> · <Link className="underline" to="/guides">Car repair guides</Link></p>
        <Link
          to="/check-quote"
          className="inline-flex items-center gap-2 bg-[#f97316] hover:bg-[#ea6c0a] text-white font-heading font-bold text-sm px-6 py-3 rounded-xl transition-colors"
        >
          Check My Quote
        </Link>
      </motion.div>
    </div>
  );
}
