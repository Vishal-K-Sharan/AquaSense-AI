"""Exercise every interactive control and client failure/freshness behavior."""
import os
from playwright.sync_api import sync_playwright, expect, Error

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROME") or None)
    page=browser.new_page(viewport={"width":390,"height":844})
    page.set_default_timeout(5000)
    page.clock.install()
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    loc=page.locator
    title=loc("article h2")
    pump=loc("[role=status]")
    def click(name):page.get_by_role("button",name=name,exact=True).first.click()
    def scene(name):loc(".heading select").select_option(name)
    def settings():click("Field settings");expect(loc("dialog[open]")).to_be_visible()
    def reopen():settings()
    page.goto("http://localhost:3000")
    click("Pause demo")
    expect(title).to_have_text("Irrigate")
    for key,advice,state in [
        ("dry","Irrigate","Running"),("wet","Don’t irrigate","Stopped"),
        ("healthy","Don’t irrigate","Stopped"),("cloudy","Don’t irrigate","Stopped"),
        ("fault","Advice paused","Stopped")]:
        scene(key);expect(title).to_have_text(advice);expect(pump).to_have_text(state)
    click("Manual")
    expect(loc(".pump-action")).to_be_disabled()
    scene("dry");expect(loc(".pump-action")).to_be_enabled()
    click("Start");expect(pump).to_have_text("Running")
    click("Manual");expect(pump).to_have_text("Running")
    click("Stop");expect(pump).to_have_text("Stopped")
    click("Automatic");expect(pump).to_have_text("Running")
    click("Automatic");expect(pump).to_have_text("Running")
    click("Resume demo");page.clock.fast_forward(6501)
    expect(loc(".metric-soil h2")).not_to_have_text("22%")
    click("Pause demo");v=loc(".metric-soil h2").inner_text()
    page.clock.fast_forward(14000);expect(loc(".metric-soil h2")).to_have_text(v)
    scene("dry")
    for key,label in [("soil","Soil moisture"),("temp","Field temperature"),("humidity","Field humidity")]:
        loc(".history select").select_option(key);expect(loc(".plot svg")).to_have_attribute("aria-label",label)
    loc("summary").click();expect(loc("tbody tr")).to_have_count(13)
    loc("summary").click();expect(loc("details")).not_to_have_attribute("open","")
    print("Five scenes, auto/manual/start/stop including disabled state, pause/resume and history controls PASS",flush=True)

    settings()
    loc("[name=soil]").fill("22")
    loc("[name=rain]").fill("9")
    click("Save");expect(title).to_have_text("Don’t irrigate")
    settings();loc("[name=soil]").fill("23")
    click("Save");expect(title).to_have_text("Irrigate")
    settings();click("Reset");click("Save")
    settings()
    for field,value in [("soil","0"),("soil","101"),("soil","35.5"),("rain","0"),("rain","100.5"),("crop","   "),("type","")]:
        loc("dialog[open] input[name="+field+"]").fill(value)
        click("Save")
        expect(loc("dialog[open]")).to_be_visible()
        assert not loc("dialog[open] form").evaluate("f=>f.checkValidity()"),(field,value)
        click("Reset")
    loc("dialog[open] input[name=soil]").fill("23")
    loc("dialog[open] input[name=rain]").fill("8")
    click("Save");expect(title).to_have_text("Don’t irrigate")
    reopen();expect(loc("dialog[open] input[name=rain]")).to_have_value("8")
    loc("dialog[open] input[name=rain]").fill("99");click("Close")
    reopen();expect(loc("dialog[open] input[name=rain]")).to_have_value("8")
    loc("dialog[open] input[name=rain]").fill("99");page.keyboard.press("Escape")
    loc(".alerts .tools button").nth(1).click()
    expect(loc("dialog[open] input[name=rain]")).to_have_value("8")
    loc("dialog[open] input[name=crop]").fill("X"*32)
    loc("dialog[open] input[name=type]").fill("Y"*32)
    loc("dialog[open] input[name=soil]").fill("100")
    loc("dialog[open] input[name=rain]").fill("1")
    click("Save")
    page.set_viewport_size({"width":320,"height":844})
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    page.reload();reopen();expect(loc("dialog[open] input[name=soil]")).to_have_value("100")
    click("Reset");click("Save");expect(title).to_have_text("Irrigate")
    for lang in ["1","2","0"]:
        loc(".language select").select_option(lang)
        page.reload();expect(loc(".language select")).to_have_value(lang)
    click("Connections");expect(loc(".connection-dialog[open]")).to_be_visible()
    click("Close");expect(loc(".connection-dialog[open]")).to_have_count(0)
    click("Connections");loc(".connection-dialog[open] .save").click()
    expect(loc(".provider-states")).to_contain_text("Setup required")
    loc(".live-toolbar button").last.click();expect(loc(".connection-dialog[open]")).to_be_visible()
    click("Close");loc(".alerts .tools button").first.click()
    loc(".connection-dialog[open] .save").click()
    expect(loc(".provider-states")).to_contain_text("Setup required")
    assert page.request.get("http://localhost:3000/.env").status==404
    assert page.request.post("http://localhost:3000/api/pump",data={"on":True}).status==404
    print("Both settings/connection entry points, save/reset/cancel/Escape, invalid fields, limit extremes, persistence and language navigation PASS",flush=True)

    click("Demo")
    page.set_viewport_size({"width":390,"height":844})
    base=page.evaluate("Date.now()")
    def valid(age=0,weather_age=0,forecast_offset=100000):
        f=dict(time=base-age,soil=20,temp=34,humidity=40,history=[])
        w=dict(time=base-weather_age,city="Fixture",temp=22,humidity=50,wind=8,slots=[dict(time=base+forecast_offset,pop=10)])
        return dict(now=base,field=f,weather=w)
    response={"body":valid(age=119500),"status":200}
    calls=[]
    def mock(route):
        calls.append(1)
        if response["status"]!=200:route.fulfill(status=response["status"],body="error")
        elif "raw" in response:route.fulfill(status=200,content_type="application/json",body=response["raw"])
        else:route.fulfill(json=response["body"])
    page.route("**/api/dashboard",mock)
    click("Live");expect(title).to_have_text("Irrigate")
    click("Manual");click("Start");expect(pump).to_have_text("Running")
    page.clock.set_system_time(base-3600000)
    page.clock.fast_forward(2000)
    expect(title).to_have_text("Advice paused")
    expect(pump).to_have_text("Stopped")
    expect(loc(".pump-action")).to_be_disabled()
    expect(loc(".provider-states")).to_contain_text("ThingSpeak · Out of date")
    response["body"]=valid()
    click("Refresh");expect(title).to_have_text("Irrigate")
    expect(pump).to_have_text("Stopped")
    click("Automatic");expect(pump).to_have_text("Running")
    for body in [valid(weather_age=5399500), valid(forecast_offset=500)]:
        response["body"]=body
        click("Refresh");expect(title).to_have_text("Irrigate")
        page.clock.fast_forward(2000)
        expect(title).to_have_text("Advice paused");expect(pump).to_have_text("Stopped")
        expect(loc(".provider-states")).to_contain_text("OpenWeather · Out of date")
    response["body"]=valid()
    click("Refresh");expect(title).to_have_text("Irrigate")
    page.evaluate("""() => { const read=Date.now.bind(Date); window.qaOffset=130000; Date.now=()=>read()+window.qaOffset }""")
    page.clock.fast_forward(1000)
    expect(title).to_have_text("Advice paused")
    page.evaluate("window.qaOffset=0")
    page.clock.fast_forward(1500)
    expect(title).to_have_text("Advice paused")
    click("Refresh");expect(title).to_have_text("Irrigate")
    print("Telemetry, weather and forecast expiry, wall-clock changes without fresh data, and manual recovery PASS",flush=True)

    repeated=valid()
    repeated["field"]["history"]=[{**repeated["field"],"soil":19,"raw":2000},{**repeated["field"],"soil":20,"raw":2001}]
    response["body"]=repeated
    click("Refresh");expect(title).to_have_text("Irrigate")
    loc(".history select").select_option("soil")
    expect(loc(".plot polygon")).to_have_attribute("visibility","hidden")
    expect(loc(".ticks span")).to_have_count(1)
    loc("summary").click();expect(loc("tbody tr")).to_have_count(2)
    expect(loc("tbody tr").first).to_contain_text("2001")
    loc("summary").click()
    print("Repeated timestamps: no misleading chart fill, one time tick, complete ADC table PASS",flush=True)

    bad=valid();bad["field"]["history"]=[None]
    for body in [bad,{**valid(),"field":None},{**valid(),"weather":{**valid()["weather"],"city":{"corrupt":True}}},{"now":None},None]:
        response["body"]=body
        click("Refresh")
        expect(title).to_have_text("Advice paused");expect(pump).to_have_text("Stopped")
        expect(loc("main")).to_be_visible()
        expect(loc(".last-check")).not_to_contain_text("—")
    response["raw"]="{broken"
    click("Refresh");expect(loc(".provider-states")).to_contain_text("Invalid reading")
    response.pop("raw")
    response["status"]=503
    click("Refresh");expect(loc(".provider-states")).to_contain_text("Unavailable")
    response["status"]=200;response["body"]=valid()
    click("Refresh");expect(title).to_have_text("Irrigate")
    calls_before=len(calls)
    with page.expect_response("**/api/dashboard"):
        page.clock.fast_forward(31000)
    assert len(calls)==calls_before+1,(len(calls),calls_before)
    expect(title).to_have_text("Irrigate")
    click("Demo");expect(loc(".mode-badge")).to_have_text("Simulated data")
    page.unroute("**/api/dashboard")
    pending=[]
    page.route("**/api/dashboard",lambda r:pending.append(r))
    click("Live")
    expect(loc(".live-toolbar button").first).to_be_disabled()
    page.clock.fast_forward(12000)
    expect(loc(".provider-states")).to_contain_text("Unavailable")
    expect(loc(".live-toolbar button").first).to_be_enabled()
    with page.expect_request("**/api/dashboard"):
        click("Refresh")
    expect(loc(".live-toolbar button").first).to_be_disabled()
    click("Demo")
    if pending:
        try:pending[-1].fulfill(json=valid())
        except Error:pass
    for route in pending:
        try:route.abort()
        except Error:pass
    page.unroute_all(behavior="ignoreErrors")
    expect(loc(".mode-badge")).to_have_text("Simulated data")
    expect(loc(".metric-soil h2")).to_have_text("22%")
    assert not errors,errors
    print("Malformed data/JSON, backend 503, refresh, timed poll, client timeout, delayed response isolation and zero page errors PASS",flush=True)
    browser.close()
