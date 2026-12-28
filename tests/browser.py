"""Smoke tests. Requires Python Playwright and a Chromium executable."""
from pathlib import Path
from shutil import which
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright

html = Path(__file__).resolve().parents[1] / 'index.html'
errors = []
with sync_playwright() as pw, TemporaryDirectory() as folder:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport=dict(width=1280,height=900))
    page.set_default_timeout(5000)
    # Route only the built document. Every asset must be included in the file.
    def route(request):
        if request.request.url == 'http://localhost:3000/':
            request.fulfill(path=html,content_type='text/html')
        else:
            errors.append(request.request.url)
            request.abort()
    page.route('**/*',route)
    page.on('pageerror', lambda e:errors.append(str(e)))
    page.goto('http://localhost:3000/')
    loc=page.locator
    def click(action):
        loc(f'[data-a="{action}"]:visible').first.click()
    def change(key,value):
        el=loc(f'[data-key="{key}"]')
        el.fill(str(value))
        el.press('Tab')
    def dmg():
        return loc('.damage').inner_text()
    assert loc('.member').count()==5
    initial=dmg()
    click('lvl:0')
    assert initial!=dmg()
    click('lvl:5')
    assert initial==dmg()
    change('s.power',1000)
    assert initial!=dmg()
    click('tab:enemy')
    change('enemy.targets',3)
    click('tab:mods')
    change('mods.step',25)
    click('tab:hero')
    click('log')
    assert loc('.journal details').count()==27
    loc('.journal summary').first.click()
    click('close')
    click('order')
    loc('dialog [data-a="back:4"]').click()
    click('close')
    assert loc('.chosen .order').inner_text()=='4'
    click('catalog')
    assert loc('.choice').count()==194
    loc('#query').fill('Angelica')
    assert loc('.choice').count()==3
    click('equip:Angelica_1')
    click('burst:1')
    click('costumes')
    click('equip:Angelica_2')
    click('catalog')
    click('custom')
    loc('#cn').fill('Тестовый костюм')
    loc('#customRows .six input').first.fill('220')
    click('more')
    loc('.customRow').last.locator('select').first.select_option('matk')
    loc('#creator button.primary').click()
    assert 'Тестовый' in loc('.chosen').inner_text()
    click('changeCustom')
    loc('#cn').fill('Тестовый костюм 2')
    loc('#creator button.primary').click()
    click('save')
    loc('#buildName').fill('Проверка')
    loc('#saveForm button').click()
    stored=dmg()
    page.reload()
    assert stored==dmg()
    assert 'костюм 2' in loc('.chosen').inner_text()
    click('builds')
    with page.expect_download() as download:
        click('export')
    backup=Path(folder)/'builds.json'
    download.value.save_as(backup)
    click('close')
    click('reset')
    loc('#accept').click()
    assert dmg()==initial
    click('builds')
    loc('#restore').set_input_files(backup)
    loc('#accept').click()
    assert stored==dmg()
    click('remove')
    click('add:3')
    click('equip:Lathel_3')
    for width in [320,390,768,1024,1440]:
        page.set_viewport_size(dict(width=width,height=820))
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),width
    assert not errors, errors
    print('Browser smoke tests passed')
    browser.close()
