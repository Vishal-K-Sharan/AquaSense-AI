"""Responsive and interaction geometry checks against the production build."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROME") or None)
    page = browser.new_page()
    page.set_default_timeout(3500)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    loc = page.locator
    page.goto("http://localhost:3000")
    page.get_by_role("button", name="Pause demo", exact=True).click()
    widths = [320, 360, 390, 430, 768, 1024, 1280, 1440]
    def fits():
        return page.evaluate("""() => {
          const elements = document.querySelectorAll('nav,.heading,.dashboard,.recommendation,.metric,.panel,dialog[open]');
          return document.documentElement.scrollWidth <= innerWidth &&
            Array.from(elements).every(e => e.scrollWidth <= e.clientWidth+1);
        }""")
    count = 0
    for width in widths:
        page.set_viewport_size({"width": width, "height": 850})
        for lang in ["0", "1", "2"]:
            loc(".language select").select_option(lang)
            for scenario in ["dry", "wet", "healthy", "cloudy", "fault"]:
                loc(".heading select").select_option(scenario)
                assert fits(), (width, lang, scenario)
                assert page.evaluate("""() => Array.from(document.querySelectorAll('button,select')).filter(e=>e.getClientRects().length).every(e=>e.getBoundingClientRect().height>=44)"""), (width, lang, "touch targets")
                count += 1
            loc(".settings-button").click()
            expect(loc("dialog[open]")).to_be_visible()
            assert fits(), (width, lang, "settings")
            page.keyboard.press("Escape")
    print(f"{count} viewport/language/scenario combinations; all settings dialogs and 44px controls passed")
    for width in [320, 390, 768, 1440]:
        page.set_viewport_size({"width":width,"height":850})
        for lang in ["0","1","2"]:
            loc(".language select").select_option(lang)
            loc("nav .group button").nth(1).click()
            expect(loc(".provider-states")).to_be_visible()
            expect(loc(".provider-states .warning-dot")).to_have_count(2)
            assert fits(), (width,lang,"live")
            loc("nav .group button").nth(0).click()
    print("Live unavailable/configuration layouts: 12 combinations passed")
    page.close()
    offline = browser.new_page()
    external = []
    offline.on("request",lambda r: external.append(r.url) if r.url.startswith(("http:", "https:")) else None)
    offline.goto(Path("offline/index.html").resolve().as_uri())
    expect(offline.locator("article h2")).to_have_text("Irrigate")
    assert offline.locator(".field-image").evaluate("el=>getComputedStyle(el).backgroundImage.includes('data:image/webp')")
    assert not external, external
    assert not errors, errors
    print("Standalone photo embedded; no external HTTP requests or page errors")
    browser.close()
