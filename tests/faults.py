"""Actual local Express/browser fault matrix. Only provider HTTP responses are mocked."""
import os, subprocess, time
from playwright.sync_api import sync_playwright, expect

# case: expected field status, forecast status, retained history rows, current weather visible
expect.set_options(timeout=15000)
CASES={
    "sensor401":("denied","ok",0,True),
    "sensor403":("denied","ok",0,True),
    "sensor404":("notfound","ok",0,True),
    "sensor500":("offline","ok",0,True),
    "sensorNetwork":("offline","ok",0,True),
    "sensorTimeout":("offline","ok",0,True),
    "sensorBadJson":("invalid","ok",0,True),
    "sensorEmpty":("missing","ok",0,True),
    "sensorNull":("invalid","ok",1,True),
    "sensorMissing":("invalid","ok",1,True),
    "sensorInvalid":("invalid","ok",1,True),
    "sensorBadTimestamp":("invalid","ok",1,True),
    "sensorOrder":("invalid","ok",2,True),
    "sensorStale":("stale","ok",2,True),
    "sensorFuture":("invalid","ok",1,True),
    "weather401":("ok","denied",2,False),
    "weatherStale":("ok","stale",2,False),
    "weatherMissing":("ok","invalid",2,False),
    "weatherMalformed":("ok","invalid",2,False),
    "forecast429":("ok","quota",2,True),
    "forecast500":("ok","offline",2,True),
    "forecastBadJson":("ok","invalid",2,True),
    "forecastExpired":("ok","stale",2,True),
    "forecastMissing":("ok","invalid",2,True),
    "forecastGap":("ok","invalid",2,True),
    "forecastWrongCity":("ok","invalid",2,True),
    "forecastEmpty":("ok","invalid",2,True),
    "zero":("ok","ok",2,True),
    "boundary57":("ok","ok",2,True),
}
LABEL={"ok":"Connected","denied":"Check access key","notfound":"Check city or channel","offline":"Unavailable","invalid":"Invalid reading","missing":"No data","stale":"Out of date","quota":"Request limit reached"}
BASE="http://127.0.0.1:3102"
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROME") or None)
    page=browser.new_page(viewport={"width":390,"height":844})
    page.set_default_timeout(14000)
    errs=[]
    page.on("pageerror",lambda e:errs.append(str(e)))
    loc=page.locator
    def click(name):page.get_by_role("button",name=name,exact=True).first.click()
    for case,(fs,ws,rows,weather_visible) in CASES.items():
        server=subprocess.Popen(["node","tests/fault-provider.js"],env={**os.environ,"QA_CASE":case},stdout=subprocess.DEVNULL)
        try:
            for _ in range(50):
                try:
                    if page.request.get(BASE+"/",timeout=500).ok:break
                except Exception:time.sleep(.08)
            else:raise RuntimeError("QA server unavailable")
            page.goto(BASE)
            page.evaluate("localStorage.clear()")
            page.reload()
            started=time.monotonic()
            click("Live")
            expect(loc(".provider-states")).to_contain_text("ThingSpeak · "+LABEL[fs])
            if case=="sensorTimeout":
                elapsed=time.monotonic()-started
                assert 6.5<=elapsed<14,elapsed
                print(f"Timeout returned after {elapsed:.1f} s",flush=True)
            expect(loc(".provider-states")).to_contain_text("OpenWeather · "+LABEL[ws])
            expect(loc(".weather")).to_have_count(int(weather_visible))
            is_ok=fs==ws=="ok"
            if not is_ok:
                expect(loc("article h2")).to_have_text("Advice paused")
                expect(loc("[role=status]")).to_have_text("Stopped")
                click("Manual")
                expect(loc(".pump-action")).to_be_disabled()
            else:
                if case=="zero":
                    expect(loc(".cards h2")).to_have_text(["0%","0°C","0%","0%"])
                    expect(loc("article h2")).to_have_text("Irrigate")
                else:
                    click("Field settings")
                    loc("[name=crop]").fill("Tomato")
                    loc("[name=type]").fill("Loam")
                    loc("[name=rain]").fill("57")
                    click("Save")
                    expect(loc(".metric-pop h2")).to_have_text("57%")
                    expect(loc("article h2")).to_have_text("Don’t irrigate")
                assert is_ok
            if fs!="ok":
                expect(loc(".metric-soil h2")).to_have_text("—%")
                expect(loc(".metric-temp h2")).to_have_text("—°C")
                expect(loc(".metric-humidity h2")).to_have_text("—%")
            if ws!="ok":
                expect(loc(".metric-pop h2")).to_have_text("—%")
                expect(loc(".slots")).to_have_count(0)
            if rows:
                loc("summary").click()
                expect(loc("tbody tr")).to_have_count(rows)
            else:expect(loc(".history .plot")).to_have_count(0)
            response=page.request.get(BASE+"/api/dashboard",timeout=12000)
            assert response.ok
            assert "qa-sensor-key" not in response.text() and "qa-weather-key" not in response.text()
            assert response.headers.get("cache-control")=="no-store"
            if fs in ("invalid","missing","offline","denied","notfound"):assert response.json()["field"]["error"]==fs
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
            print(case,"PASS",flush=True)
        finally:
            server.terminate()
            server.wait()
    assert not errs, errs
    browser.close()
print(f"{len(CASES)} actual browser-to-Express fixture cases passed.",flush=True)
