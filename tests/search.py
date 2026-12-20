"""Check production HTML and client navigation offline with Playwright and a mock Supabase build."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from xml.etree import ElementTree
from playwright.sync_api import sync_playwright

root = Path("dist").resolve()
urls = [loc.text for loc in ElementTree.parse(root/"sitemap.xml").findall(".//{*}loc")]
assert len(urls) >= 18 and len(set(urls)) == len(urls)
errors = []


def serve(route):
    url = urlsplit(route.request.url)
    if url.hostname != 'localhost':
        return route.abort()
    file = (root/url.path.lstrip('/')).resolve()
    if url.path == '/':
        file = root/'index.html'
    elif not file.is_file():
        file = Path(str(file)+'.html')
    assert file.is_relative_to(root)
    if file.is_file():
        return route.fulfill(path=file)
    return route.fulfill(path=root/'404.html', status=404)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROME_BIN", "/usr/bin/chromium"), args=['--no-sandbox'])
    for js in [False, True]:
        page = browser.new_page(java_script_enabled=js, viewport={"width": 390, "height": 844})
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.route("**/*", serve)
        page.set_default_timeout(5000)
        for url in urls:
            path = urlsplit(url).path
            response = page.goto("http://localhost"+path+"?utm_source=test")
            assert response.status == 200, path
            if js:
                page.locator("#guest-html").wait_for(state="detached")
            page.locator("h1").wait_for()
            assert page.locator("link[rel=canonical]").get_attribute("href") == url
            assert page.locator("meta[property='og:url']").get_attribute("content") == url
            assert page.locator("script[type='application/ld+json']").count() == 1
            assert page.locator("meta[name=robots]").get_attribute("content").startswith("index,")
            assert not page.evaluate("document.documentElement.scrollWidth > innerWidth + 1"), path
            if path == "/faq":
                page.locator('summary').first.click()
                assert page.locator('details p').first.is_visible()
                assert page.evaluate("""() => {
                    const graph = JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent)['@graph'];
                    const questions = graph.find(n => n['@type'] === 'FAQPage').mainEntity;
                    const items = Array.from(document.querySelectorAll('details'));
                    return items.length === questions.length && items.every((el,i) =>
                        el.querySelector('summary').textContent.trim() === questions[i].name &&
                        el.querySelector('p').textContent === questions[i].acceptedAnswer.text);
                }""")
            if path.endswith("/compare-mechanic-quotes") and js:
                page.get_by_label("Quote A ($)").fill("400.15")
                page.get_by_label("Quote B ($)").fill("450.10")
                page.get_by_text("Quote A is $49.95 lower.").wait_for()
                page.get_by_text("How estimates work", exact=True).first.click()
                page.locator('link[rel=canonical][href$="/how-it-works"]').wait_for(state="attached")
            if js and path == "/guides":
                page.set_viewport_size({"width": 1366, "height": 900})
                assert not page.evaluate("document.documentElement.scrollWidth > innerWidth")
                page.set_viewport_size({"width": 390, "height": 844})
        assert page.goto("http://localhost/does-not-exist").status == 404
        for path in ["/login", "/results", "/admin", "/vs/mycar"]:
            page.goto("http://localhost"+path)
            assert page.locator("meta[name=robots]").get_attribute("content").startswith("noindex")
            assert page.locator("link[rel=canonical],script[type='application/ld+json']").count() == 0
        print(len(urls), "public pages passed with JavaScript", js)
        page.close()
    browser.close()
assert not errors, errors
