"""Exercise the production UI and server with only upstream requests mocked."""
from pathlib import Path
import os, subprocess, time
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROME") or None)
    page = browser.new_page(viewport={"width":375,"height":830})
    page.set_default_timeout(3500)
    errors=[]
    page.on("pageerror", lambda error: errors.append(str(error)))
    loc=page.locator
    def click(name):
        page.get_by_role("button",name=name,exact=True).first.click()
    page.clock.install()
    page.goto(Path("offline/index.html").resolve().as_uri())
    expect(loc("article h2")).to_have_text("Irrigate")
    click("Pause demo")
    loc(".heading select").select_option("wet")
    expect(loc(".cards h2")).to_have_text(["72%","26°C","82%","78%"])
    page.clock.fast_forward(8000)
    expect(loc(".cards h2").first).to_have_text("72%")
    click("Resume demo")
    page.clock.fast_forward(6600)
    expect(loc(".cards h2").first).not_to_have_text("72%")
    click("Pause demo")
    click("Manual")
    click("Start")
    click("Manual")
    expect(loc("[role=status]")).to_have_text("Running")
    click("Stop")
    click("Field settings")
    loc("[name=soil]").fill("77")
    click("Close")
    click("Field settings")
    expect(loc("[name=soil]")).to_have_value("35")
    page.keyboard.press("Escape")
    click("Live")
    expect(loc("dialog[open]")).to_contain_text("Offline demo")
    click("Close")
    print("Offline demo, pause, resume, mode reselect, cancel and Live guidance passed")
    for missing in ["","1"]:
        server=subprocess.Popen(["node","tests/provider-fixture.js"],env={**os.environ,"NO_FORECAST":missing})
        try:
            for _ in range(40):
                try:
                    response=page.request.get("http://localhost:3101/api/dashboard",timeout=1000)
                    break
                except Exception:
                    time.sleep(.1)
            else:
                raise RuntimeError("Server did not respond")
            assert "fixture-read" not in response.text() and "fixture-weather" not in response.text()
            page.goto("http://localhost:3101")
            click("Connections")
            loc("dialog[open] .save").click()
            expect(loc(".cards h2").first).to_have_text("19%")
            expect(loc(".sub")).not_to_contain_text("Tomato")
            loc("summary").click()
            expect(loc("tbody tr")).to_have_count(2)
            expect(loc("tbody tr").first).to_contain_text("2431")
            if missing:
                expect(loc(".weather")).to_contain_text("24°C")
                expect(loc("article h2")).to_have_text("Advice paused")
                expect(loc("[role=status]")).to_have_text("Stopped")
                expect(loc(".heading")).to_contain_text("Invalid reading")
            else:
                expect(loc(".cards h2")).to_have_text(["19%","34°C","41%","18%"])
                expect(loc(".weather")).to_contain_text("24°C")
                expect(loc(".weather")).to_contain_text("10.8 km/h")
                expect(loc(".weather + p")).to_have_text("broken clouds")
                expect(loc(".slots div")).to_have_count(4)
                expect(loc("article h2")).to_have_text("Irrigate")
                click("Field settings")
                loc("[name=crop]").fill("Beans")
                loc("[name=type]").fill("Clay")
                loc("[name=soil]").fill("15")
                click("Save")
                expect(loc("article h2")).to_have_text("Don’t irrigate")
                click("Refresh")
                expect(loc(".heading")).to_contain_text("Connected")
                click("Demo")
                expect(loc(".sub")).to_contain_text("Tomato")
                click("Live")
                expect(loc(".sub")).to_contain_text("Beans")
                expect(loc("article h2")).to_have_text("Don’t irrigate")
            print("Browser through Express with fixture APIs passed", "missing forecast" if missing else "valid feeds")
        finally:
            server.terminate()
            server.wait()
    assert not errors, errors
    browser.close()
