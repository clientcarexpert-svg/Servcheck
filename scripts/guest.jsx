import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server.js";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import CustomerHome from "@/pages/CustomerHome";
import CheckQuote from "@/pages/CheckQuote";
import SymptomChecker from "@/pages/SymptomChecker";
import MechanicSignup from "@/pages/MechanicSignup";
import FAQ from "@/pages/FAQ";
import Terms from "@/pages/TermsOfService";
import Privacy from "@/pages/PrivacyPolicy";
import PartnerTerms from "@/pages/PartnerTerms";
import Guides from "@/pages/Guides";

const components = {
  "/": CustomerHome, "/check-quote": CheckQuote, "/symptom-checker": SymptomChecker,
  "/faq": FAQ, "/mechanic-signup": MechanicSignup, "/terms": Terms, "/privacy": Privacy,
  "/partner-terms": PartnerTerms, "/how-it-works": Guides, "/guides": Guides
};

export function render(path, page) {
  const Page = page.article ? Guides : components[path];
  const content = renderToStaticMarkup(
    <StaticRouter location={path}>
      <QueryClientProvider client={new QueryClient()}>
        <header style={{height:60}} className="bg-white border-b border-slate-100 flex items-center justify-between px-4">
          <a href="/" className="font-bold text-xl text-[#1a237e]">Serv<span className="text-[#f97316]">Check</span></a>
          <a href="/guides">Repair guides</a>
        </header>
        <main>
          {Page === Guides ? <Guides guide={page.article ? page : null} method={path === "/how-it-works"} /> : <Page />}
        </main>
        <noscript><p>Enable JavaScript for interactive tools and account access. <a href="/guides">Read the repair guides</a></p></noscript>
      </QueryClientProvider>
    </StaticRouter>
  );
  // Framer Motion starts enter animations hidden. Static documents have no animation clock.
  return content.replace(/style="([^"]*)"/g, (_, css) => 'style="' + css
    .replace(/(^|;)opacity:0(?=;|$)/g, '$1opacity:1')
    .replace(/transform:translate[XY]\([^)]+\)/g, 'transform:none') + '"');
}
