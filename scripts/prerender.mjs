import { strict as assert } from "node:assert";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { pages, headMarkup, origin } from "../src/lib/search.js";
import { COMPETITORS } from "../src/lib/competitors.js";
import { guestRenderer } from "./renderer.mjs";
import { makeCards } from "./cards.mjs";

const template = readFileSync("dist/index.html", "utf8");
const render = await guestRenderer();
const app = readFileSync("src/App.jsx", "utf8").replace(/\{\/\*[\s\S]*?\*\/\}/g, "");
const routes = new Set([
  ...Array.from(app.matchAll(/<Route\s+path="(\/[^"]*)"/g), match => match[1]),
  ...COMPETITORS.map(c => "/vs/" + c.slug),
  ...Array.from(pages).filter(([, p]) => p.article).map(([path]) => path)
]);
const paths = [...pages.keys()];
const titles = new Set(), descriptions = new Set(), links = new Map();
const put = (file, text) => {
  mkdirSync(dirname("dist/" + file), {recursive: true});
  writeFileSync("dist/" + file, text);
};
function writeRoute(path, body = "") {
  const html = template.replace('<meta name="sc-head" />', () => headMarkup(path))
    .replace('<div id="root"></div>', () => (body ? `<div id="guest-html">${body}</div>` : "") + '<div id="root"></div>');
  assert.equal(html.match(/<title\b/g)?.length, 1, path);
  if (!pages.has(path)) {
    assert(html.includes("noindex") && !html.includes('rel="canonical"') && !html.includes("ld+json"), path);
  } else {
    const page = pages.get(path);
    assert.equal(html.match(/<h1\b/g)?.length, 1, path);
    assert(html.includes(`rel="canonical" href="${origin + path}"`), path);
    assert(!html.includes("noindex") && !html.includes("https://servcheck.com.au"), path);
    assert(!titles.has(page.title) && !descriptions.has(page.description), path);
    titles.add(page.title);
    descriptions.add(page.description);
    const graph = JSON.parse(html.match(/type="application\/ld\+json">(.+?)<\/script>/)[1])["@graph"];
    assert(graph.some(node => node.url === origin + path), path);
    const targets = [...body.matchAll(/href="(\/[^"?#]*)[^"]*"/g)].map(m => m[1]);
    for (const target of targets) assert(routes.has(target), "Missing route " + target + " from " + path);
    links.set(path, targets);
  }
  put((path === "/" ? "index" : path.slice(1)) + ".html", html);
}
for (const path of routes) writeRoute(path, pages.has(path) ? render(path, pages.get(path)) : "");
writeRoute("/404", '<main><h1>Page not found</h1><a href="/">Return to ServCheck</a></main>');

const reachable = new Set(["/"]);
for (const path of reachable) for (const target of links.get(path) || []) if (pages.has(target)) reachable.add(target);
for (const path of paths) assert(reachable.has(path) && routes.has(path), "Unlinked page " + path);
put("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`);
put("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map(path => `  <url><loc>${origin + path}</loc></url>`).join("\n")}
</urlset>\n`);
const entries = list => list.map(p => `- [${pages.get(p).title}](${origin + p}) — ${pages.get(p).description}`).join("\n");
put("llms.txt", `# ServCheck

> Australian car repair quote comparison and workshop preparation. Prices in the guides are illustrative. AI estimates vary by scope and location and cannot establish overcharging or diagnose a vehicle.

## Tools and methodology

${entries(["/", "/how-it-works", "/check-quote", "/symptom-checker", "/faq", "/mechanic-signup"])}

## Driver guides

${entries(paths.filter(path => path.startsWith("/guides")))}

## Policies

${entries(["/privacy", "/terms", "/partner-terms"])}
`);
await makeCards(pages);
console.log(`Verified ${paths.length} public pages and ${routes.size - paths.length} non-indexed app routes.`);
