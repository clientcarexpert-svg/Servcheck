import { useState, useEffect, useRef } from "react";
import SEOHead from "../components/SEOHead";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, HelpCircle } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

const FAQS = [
  {
    category: "About ServCheck",
    questions: [
      {
        q: "What is ServCheck?",
        a: "ServCheck is an Australian-built platform that takes the guesswork out of car ownership. We help everyday drivers check if a mechanic's quote is fair, track their car's full service history in a digital logbook, find trusted local mechanics, and know exactly what their car is worth before they buy or sell. It's everything you wish you had the last time a mechanic handed you a $2,400 invoice and said \"trust me, mate.\"",
      },
      {
        q: "Why does ServCheck exist?",
        a: "A quote can cover different parts, labour or warranties. We make it easier to compare like with like and ask for the details before authorising work.",
      },
      {
        q: "How does ServCheck work?",
        a: "Choose your vehicle, work and location. Enter the GST-inclusive total. ServCheck compares it with an indicative AI range. Check the inclusions with a workshop.",
      },
      {
        q: "What does ServCheck offer?",
        a: "You can check a quote, record service history, explore possible vehicle symptoms, estimate a used car price or ask a participating repairer for a quote where available.",
      },
      {
        q: "Who is ServCheck for?",
        a: "ServCheck is for every Australian who owns or is about to own a car. Whether you're a first-time buyer trying not to get burned, a parent managing the family car's servicing, a tradie keeping a ute on the road, or a senior who's tired of being talked down to by workshops — ServCheck gives you the data and confidence to make the right call. We're independent. We don't take kickbacks from workshops. We work for the driver.",
      },
      {
        q: "Is ServCheck free to use?",
        a: "A quote check costs five credits. Eligible first accounts on a device receive five credits. Additional packs cost $4.99 for two checks or $9.99 for six.",
      },
      {
        q: "Is ServCheck available across all of Australia?",
        a: "All eight Australian states and territories are supported. Evidence for your suburb and vehicle can vary.",
      },
      {
        q: "How is ServCheck different from Google reviews or asking around?",
        a: "Reviews describe experiences. An AI estimate helps you compare the work and ask for an itemised breakdown.",
      },
      {
        q: "Who built ServCheck?",
        a: "ServCheck was built in Australia by a small independent Australian business that wanted to make car repair costs easier to understand. We're not a workshop chain. We're not owned by an insurer or a dealer group. We're a consumer-side tool — built for drivers, funded by drivers (through subscriptions and credits), and accountable to drivers.",
      },
      {
        q: "How do I get in touch?",
        a: "We'd love to hear from you. Whether you've spotted a dodgy quote, want to suggest a feature, or you're a mechanic who wants to join the directory — head to the Partner Signup page or use the in-app feedback options in Settings. Every message gets read.",
      },
    ],
  },
  {
    category: "Checking Your Quote",
    questions: [
      {
        q: "How accurate is the quote analysis?",
        a: "Accuracy varies with the vehicle, parts and job description. We have no independently established accuracy percentage. Compare a second written quote for the same scope.",
      },
      {
        q: "What services can I check?",
        a: "You can check virtually any car service — logbook services, brake replacements, tyre changes, transmission work, air conditioning regas, suspension repairs, engine diagnostics, and more. If your mechanic quoted it, you can check it.",
      },
      {
        q: "What information do I need to check a quote?",
        a: "You'll need your car's make, model, year, the service type you've been quoted for, the quoted price, and your state. Optionally, adding your suburb and odometer reading gives you more accurate results.",
      },
      {
        q: "What do the verdicts mean?",
        a: "Within range includes both endpoints. We flag a quote at least 25% above the upper estimate as well above, or at least 15% below the lower estimate as well below. These are product thresholds, not legal rules.",
      },
      {
        q: "What is the Market Variance Indicator?",
        a: "The main check compares your amount with an AI range. Any score shown with an older check is indicative only.",
      },
    ],
  },
  {
    category: "Credits",
    questions: [
      {
        q: "How do credits work?",
        a: "Each quote check costs five credits. An eligible first account on a device receives five. You can buy packs or earn bonus credits when eligible.",
      },
      {
        q: "How do I earn free credits?",
        a: "An eligible receipt through Upload to Earn adds two credits, up to twice per month. Eligible referrals can also earn credits.",
      },
      {
        q: "Do credits expire?",
        a: "No, your credits do not expire. They stay in your account until you use them.",
      },
    ],
  },
  {
    category: "Digital Logbook",
    questions: [
      {
        q: "What is the Digital Logbook?",
        a: "Keep service dates, amounts, odometer readings and parts in one place. Check entries against your invoices. This is a personal record.",
      },
      {
        q: "Can I upload a receipt to auto-fill the logbook?",
        a: "Yes. Use the scan option in a new logbook entry and check the extracted fields before saving. The separate Upload to Earn option can add eligible receipts to your logbook.",
      },
      {
        q: "Is my receipt data private?",
        a: "Cover names, addresses, plates and payment information first. Scans use storage and AI processing. Upload to Earn attempts to delete its source file after processing. Other uploads can remain in storage. Service and reward records may be retained. See the privacy notice.",
      },
    ],
  },
  {
    category: "Mechanics & Directory",
    questions: [
      {
        q: "How do I find a trusted mechanic near me?",
        a: "Search by suburb or state. Coverage varies. Directory listings and paid placement do not certify workmanship. Check the credentials for your job.",
      },
      {
        q: "What is a mobile mechanic?",
        a: "A mobile mechanic travels to your location. Confirm the scope, call-out charge, qualifications and any report in writing before booking.",
      },
      {
        q: "Can I list my workshop on ServCheck?",
        a: "Use mechanic signup to apply for job access. We check credentials separately from paid placement. A directory listing by itself does not unlock jobs.",
      },
    ],
  },
  {
    category: "Data Sources",
    questions: [
      {
        q: "Where does ServCheck's pricing data come from?",
        a: "AI estimates comparable Australian repair costs using your vehicle, service and area. It may use web search when available. The result is not an audited average of local invoices or an official price schedule.",
      },
    ],
  },
  {
    category: "Privacy & Trust",
    questions: [
      {
        q: "Is my data safe with ServCheck?",
        a: "Uploads may contain personal details and may be processed by AI. Remove identifying details first. See our Privacy Policy for providers and contact options.",
      },
      {
        q: "Are the community prices real?",
        a: "Treat community prices as user reports. Confirm the work, date, parts and vehicle before comparing.",
      },
    ],
  },
];

function FAQItem({ q, a, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-slate-100 last:border-0">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between gap-4 py-4 text-left group"
      >
        <span className="font-semibold text-sm text-slate-800 group-hover:text-[#1a237e] transition-colors leading-snug">
          {q}
        </span>
        <ChevronDown className={`h-4 w-4 flex-shrink-0 text-slate-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <p className="text-sm text-slate-600 leading-relaxed pb-4">{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const FAQ_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQS.flatMap(section =>
    section.questions.map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    }))
  ),
};

function slugify(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export default function FAQ() {
  const location = useLocation();
  const aboutRef = useRef(null);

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
      <SEOHead
        title="Frequently Asked Questions | ServCheck Australia"
        description="Got questions about ServCheck? Learn how quote checks work, how credits are earned, what the Digital Logbook does, and how to find trusted mechanics near you."
        path="/faq"
        schema={FAQ_SCHEMA}
      />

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
                <p className="text-xs font-bold uppercase tracking-widest text-slate-500">{section.category}</p>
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
        <p className="text-blue-200 text-sm mb-4">Check your quote now — it only takes 60 seconds.</p>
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
