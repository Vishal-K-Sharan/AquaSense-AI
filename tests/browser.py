"""Run against the local production server with an empty .env."""
import os
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME') or None)
    page = browser.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto('http://localhost:3000')
    page.set_default_timeout(3000)
    loc = page.locator
    title = loc('article h2')
    state = loc('[role=status]')
    def click(label):
        page.get_by_role('button', name=label, exact=True).first.click()
    for width in (320, 375, 768, 1280):
        page.set_viewport_size(dict(width=width, height=850))
        for lang in ('2','1','0'):
            loc('.language select').select_option(lang)
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), (width, lang)
            if width==375 and lang=='0' and os.getenv('SCREEN'):
                page.screenshot(path='/tmp/mobile.png',full_page=True)
    print('4 viewport widths × 3 languages pass')
    page.set_viewport_size(dict(width=375,height=850))
    click('Pause demo')
    for key, text, pump in [('dry','Irrigate','Running'), ('wet','Don’t irrigate','Stopped'), ('healthy','Don’t irrigate','Stopped'), ('cloudy','Don’t irrigate','Stopped'), ('fault','Advice paused','Stopped'),('dry','Irrigate','Running')]:
        loc('.heading select').select_option(key)
        expect(title).to_have_text(text)
        expect(state).to_have_text(pump)
        expected={"dry":["22%","34°C","38%","8%"],"wet":["72%","26°C","82%","78%"],"healthy":["54%","28°C","57%","12%"]}
        if key in expected:
            expect(loc(".cards h2")).to_have_text(expected[key])
    click('Manual')
    click('Start')
    expect(state).to_have_text('Running')
    click('Stop')
    expect(state).to_have_text('Stopped')
    click('Automatic')
    loc('.history select').select_option('humidity')
    expect(loc('.plot svg')).to_have_attribute('aria-label','Field humidity')
    loc('.history select').select_option('temp')
    loc('summary').click()
    expect(loc('tbody tr')).to_have_count(13)
    click('Field settings')
    loc('[name=soil]').fill('20')
    click('Save')
    expect(title).to_have_text('Don’t irrigate')
    page.reload()
    expect(title).to_have_text('Don’t irrigate')
    click('Field settings')
    click('Reset')
    click('Save')
    expect(title).to_have_text('Irrigate')
    print('Scenarios, pump, chart and stored settings pass')
    click('Live')
    expect(title).to_have_text('Advice paused')
    expect(loc('.heading')).to_contain_text('Setup required')
    expect(loc('article')).not_to_contain_text('22%')
    click('Demo')
    page.clock.install()
    calls = []
    def mock(route):
        calls.append(1)
        now=1800000000000
        field=dict(soil=15,temp=28,humidity=41,time=now,history=[])
        weather=dict(temp=19,humidity=50,time=now,city='Fixture',wind=8,slots=[dict(time=now+1500000,pop=9)])
        if len(calls)==1:
            route.fulfill(json=dict(now=now,field=field,weather=weather))
        else:
            route.fulfill(status=503,body='down')
    page.route('**/api/dashboard',mock)
    click('Live')
    expect(title).to_have_text('Irrigate')
    expect(loc('.cards')).to_contain_text('28°C')
    expect(loc('.weather')).to_contain_text('19°C')
    page.clock.fast_forward(31000)
    expect(title).to_have_text('Advice paused')
    expect(state).to_have_text('Stopped')
    assert len(calls)==2
    click('Demo')
    expect(title).to_have_text('Irrigate')
    assert not errors, errors
    print('Unconfigured backend, mocked live refresh, outage and recovery pass')
    browser.close()
