import { FAQS } from "./faq.js";
import { guides } from "./guides.js";

// Move this single origin when a custom domain is verified and redirects are ready.
export const origin = "https://servcheck.vercel.app";
const brand = "ServCheck";
/** @type {Map<string, {title:string, description:string, article?:boolean, tool?:boolean}>} */
export const pages = new Map([
  ["/", { title: "Mechanic Quote Checker Australia", description: "Compare a repair quote with an AI estimate for your vehicle, service and location in Australia. Explore worked examples and questions to ask your mechanic." }],
  ["/check-quote", { title: "Check a Car Repair Quote Online", description: "Enter your vehicle, service and GST-inclusive quote to compare Australian repair costs. Sign in to run an AI estimate for five credits.", tool: true }],
  ["/symptom-checker", { title: "Car Symptom Checker for Australian Drivers", description: "Describe a car noise, warning or other symptom. Get possible causes and questions for your mechanic. A report costs five credits and cannot confirm a fault.", tool: true }],
  ["/mechanic-signup", { title: "Apply as a Workshop or Mobile Mechanic", description: "Apply to join ServCheck in Australia. Prepare your business and service area details, check credential requirements and read the partner terms." }],
  ["/faq", { title: "Quote Checks, Credits and Privacy FAQs", description: "Find out how ServCheck estimates repair prices, what each check costs, who qualifies for introductory credits and how receipt uploads are handled." }],
  ["/privacy", { title: "Privacy Policy", description: "Read how ServCheck handles personal information, uploaded receipts and account data, including processing providers and privacy contact details." }],
  ["/terms", { title: "Terms of Service for Drivers", description: "Read the terms for using ServCheck, including AI estimates, account responsibilities, credits and the limits of vehicle information." }],
  ["/partner-terms", { title: "Terms for Mechanics and Workshop Partners", description: "Review the ServCheck partner terms covering mechanic accounts, credential checks, access to requests and workshop responsibilities." }],
  ["/how-it-works", { title: "How ServCheck Estimates Car Repair Costs", description: "See how AI estimates, Australian search results and scanned line items are checked. Understand price thresholds and the limits of a quote comparison." }],
  ["/guides", { title: "Car Repair and Servicing Guides Australia", description: "Read worked examples of Australian car repair quotes, labour charges, brake parts, diagnostic fees and invoice changes. Compare two totals for free." }],
]);
for (const guide of guides) pages.set("/guides/" + guide.slug, { ...guide, article: true });

export const imagePath = path => "/social/" + (path.slice(1).replaceAll("/", "-") || "home") + ".png";
const ref = id => ({ "@id": id });
function structured(path, page) {
  const url = origin + path;
  const site = origin + "/#website", org = origin + "/#organisation";
  const id = url + "#page";
  const doc = {
    "@type": path === "/faq" ? "FAQPage" : path === "/guides" ? "CollectionPage" : "WebPage",
    "@id": id, url, name: page.title, description: page.description,
    inLanguage: "en-AU", isPartOf: ref(site), publisher: ref(org)
  };
  const graph = [
    { "@type": "Organization", "@id": org, name: brand, url: origin + "/", logo: origin + "/icon-512.png", areaServed: "Australia" },
    { "@type": "WebSite", "@id": site, name: brand, url: origin + "/", publisher: ref(org), inLanguage: "en-AU" },
    doc
  ];
  if (path !== "/") {
    const trail = ["/", ...(page.article ? ["/guides"] : []), path];
    doc.breadcrumb = ref(url + "#breadcrumb");
    graph.push({ "@type": "BreadcrumbList", ...doc.breadcrumb, itemListElement: trail.map((p, i) => ({
      "@type": "ListItem", position: i + 1, name: p === "/" ? brand : pages.get(p).title, item: origin + p
    })) });
  }
  if (path === "/faq") doc.mainEntity = FAQS.flatMap(s => s.questions.map(({q,a}) => ({
    "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a }
  })));
  if (path === "/guides") doc.mainEntity = { "@type": "ItemList", itemListElement: guides.map((g,i) => ({
    "@type": "ListItem", position: i+1, name: g.title, url: origin + "/guides/" + g.slug
  })) };
  if (page.article) doc.mainEntity = {
    "@type": "Article", headline: page.title, description: page.answer, image: origin + imagePath(path),
    author: ref(org), publisher: ref(org), mainEntityOfPage: ref(id), inLanguage: "en-AU",
    ...(page.source && { citation: page.source.url })
  };
  if (page.tool) doc.mainEntity = {
    "@type": "WebApplication", name: brand + " — " + page.title, url, operatingSystem: "Any",
    applicationCategory: "UtilitiesApplication", description: page.description, provider: ref(org)
  };
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
}

const escape = s => s.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
export function headMarkup(path) {
  // Only allowlisted content is ever interpolated. Never use query strings or user data.
  const page = pages.get(path);
  if (!page) return '<title data-sc>ServCheck</title><meta data-sc name="robots" content="noindex, nofollow">';
  const title = page.title + " | " + brand;
  const url = origin + path;
  const image = origin + imagePath(path);
  const tags = {
    description: page.description, robots: "index, follow, max-image-preview:large, max-snippet:-1",
    "og:type": page.article ? "article" : "website", "og:site_name": brand, "og:locale": "en_AU",
    "og:title": title, "og:description": page.description, "og:url": url,
    "og:image": image, "og:image:width": "1200", "og:image:height": "630", "og:image:alt": title,
    "twitter:card": "summary_large_image", "twitter:title": title, "twitter:description": page.description,
    "twitter:image": image, "twitter:image:alt": title
  };
  return [
    `<title data-sc>${escape(title)}</title>`, `<link data-sc rel="canonical" href="${url}">`,
    ...Object.entries(tags).map(([name, value]) =>
      `<meta data-sc ${name.startsWith("og:") ? "property" : "name"}="${name}" content="${escape(value)}">`),
    `<script data-sc type="application/ld+json">${structured(path, page)}</script>`
  ].join("\n");
}
