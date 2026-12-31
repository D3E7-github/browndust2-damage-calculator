"""Smoke tests. Requires Python Playwright and a Chromium executable."""
import json
from pathlib import Path
from shutil import which
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright

html = Path(__file__).resolve().parents[1] / 'index.html'
errors = []
with sync_playwright() as pw, TemporaryDirectory() as folder:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport=dict(width=1280,height=900))
    page.set_default_timeout(10000)
    page.set_default_navigation_timeout(45000)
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
    assert loc('.member').count()==0
    initial=dmg()
    # Reproduce the reported party, including the SP refund before Fallen Wings.
    click('settings:1')
    click('pickAll')
    click('equip:Olivier_1')
    assert not loc('[data-key="s.extraSP"]').count()
    click('calc')
    click('order')
    loc('.orderRow[data-slot="1"]').drag_to(loc('.orderRow[data-slot="4"]'))
    click('close')
    assert '1 + 5 SP' in loc('.rampage').inner_text()
    assert '750% MATK' in loc('.rampage').inner_text()
    assert loc('.actionLine strong').last.inner_text()=='29 410'
    assert '15 → 0' in loc('.turnNumbers').inner_text()
    loc('.rampage [data-term="Rampage"]').hover()
    assert 'Буйство' in loc('#termTip').inner_text()
    loc('#spRules summary').click()
    loc('[data-key="plan.rampage"]').select_option('planned')
    assert '1 + 2 SP' in loc('.rampage').inner_text()
    assert '15 → 3' in loc('.turnNumbers').inner_text()
    page.reload()
    assert '1 + 2 SP' in loc('.rampage').inner_text()
    click('turn:1')
    assert not loc('.rampage').count()
    click('reset')
    loc('#accept').click()
    click('settings:4')
    assert loc('.member').count()==5
    assert not loc('#turnNav').is_visible()
    assert not loc('.member[draggable=true]').count()
    click('lvl:0')
    click('calc')
    assert initial!=dmg()
    click('tab:hero')
    click('lvl:5')
    click('calc')
    assert initial==dmg()
    click('tab:hero')
    change('s.power',1000)
    click('calc')
    assert initial!=dmg()
    click('tab:enemy')
    change('enemy.targets',3)
    click('tab:mods')
    change('mods.step',25)
    click('log')
    assert loc('.journal details').count()==27
    loc('.journal summary').first.click()
    click('close')
    click('order')
    loc('.orderRow[data-slot="4"]').drag_to(loc('.orderRow[data-slot="3"]'))
    click('close')
    click('tab:plan')
    assert loc('.actionLine').nth(3).get_attribute('data-actor')=='4'
    click('catalog')
    assert loc('.choice').count()==len(json.loads((html.parent/'src/catalog.json').read_text()))
    before=page.evaluate('JSON.stringify(localStorage)')
    assert page.evaluate('''() => {
      const bad = [];
      for (const btn of document.querySelectorAll('#choices .choice')) {
        btn.click();
        const record=document.querySelector('#record');
        if (!record?.querySelector('.shape .origin') || /undefined|NaN|Infinity/.test(record.textContent)) bad.push(btn.dataset.a);
        document.querySelector('dialog').close();
      }
      return bad;
    }''')==[]
    assert before==page.evaluate('JSON.stringify(localStorage)')
    for width,height in [(1280,720),(390,740),(320,215),(740,320),(360,560)]:
        page.set_viewport_size(dict(width=width,height=height))
        for expanded in [False,True]:
            page.wait_for_timeout(80)
            y=loc('#query').bounding_box()['y']
            loc('.choice').last.focus()
            page.evaluate('window.scrollTo(0,document.documentElement.scrollHeight)')
            loc('#choices').evaluate('el=>el.scrollTop=el.scrollHeight')
            assert loc('#query').bounding_box()['y']==y,(width,height,expanded)
            assert loc('#query').evaluate('el=>{let r=el.getBoundingClientRect();return r.bottom<=innerHeight && document.elementFromPoint(r.x+2,r.y+5)===el}')
            assert loc('#choices').bounding_box()['height']>=34
            loc('#filterToggle').click()
    page.set_viewport_size(dict(width=1280,height=900))
    loc('#filterToggle').click()
    loc('#effectFilter').select_option('rampage')
    assert loc('.choice').count()==1
    click('record:Olivier_1')
    loc('#skillSource summary').click()
    assert '250%' in loc('#skillSource').inner_text()
    click('previewLevel:0')
    assert '170%' in loc('#skillSource').inner_text()
    assert 'Rampage' in loc('.recordEffects').inner_text()
    click('close')
    loc('#clearFilters').click()
    loc('#filterToggle').click()
    loc('#query').fill('Angelica')
    assert loc('.choice').count()==3
    before=page.evaluate('JSON.stringify(localStorage)')
    click('record:Angelica_1')
    click('previewLevel:0')
    loc('#record [data-preview]').first.click()
    click('previewBurst:1')
    assert loc('#record .shape').is_visible()
    click('close')
    assert loc('#query').input_value()=='Angelica'
    assert before==page.evaluate('JSON.stringify(localStorage)')
    click('backLibrary')
    click('tab:hero')
    click('pickAll')
    click('equip:Angelica_1')
    click('burst:1')
    click('costumes')
    click('equip:Angelica_2')
    click('pickAll')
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
    click('makeDefault')
    click('save')
    loc('#buildName').fill('Проверка')
    loc('#saveForm button').click()
    click('calc')
    stored=dmg()
    page.reload()
    assert stored==dmg()
    click('tab:hero')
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
    # A malformed import must leave the working build untouched.
    bad=json.loads(backup.read_text())
    bad['st']['plan']['frames'][0]['order']=[0,0,2,3,4]
    before=page.evaluate('JSON.stringify(localStorage)')
    loc('#restore').set_input_files(dict(name='bad.json', mimeType='application/json',buffer=json.dumps(bad).encode()))
    page.wait_for_function("document.querySelector('#toast').textContent.includes('Не удалось')")
    assert page.evaluate('JSON.stringify(localStorage)')==before
    assert not loc('#accept').count()
    loc('#restore').set_input_files(backup)
    loc('#accept').click()
    assert stored==dmg()
    click('tab:hero')
    click('remove')
    click('add:4')
    click('equip:Lathel_3')
    for width in [320,390,768,1024,1440]:
        page.set_viewport_size(dict(width=width,height=820))
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),width
    # Each turn keeps its own visual order, position, primary target and costume.
    click('reset')
    loc('#accept').click()
    click('tab:hero')
    term=loc('.stats [data-term="Crit DMG"]').first
    term.hover()
    assert 'Критический урон' in loc('#termTip').inner_text()
    assert 'Множитель' in loc('#termTip code').inner_text()
    page.mouse.move(10,10)
    term.focus()
    assert loc('#termTip').is_visible()
    page.keyboard.press('Escape')
    assert not loc('#termTip').is_visible()
    click('calc')
    click('turn:9')
    assert loc('.roundLine').count()==10
    click('turn:1')
    click('order')
    assert not loc('dialog [data-a^="back:"],dialog [data-a^="forward:"]').count()
    def order():
        return loc('.orderRow').evaluate_all('els=>els.map(el=>Number(el.dataset.slot))')
    first=loc('.orderRow[data-slot="0"]')
    last=loc('.orderRow[data-slot="4"]')
    last.focus()
    page.keyboard.press('ArrowUp')
    assert order()==[0,1,2,4,3]
    page.keyboard.press('ArrowDown')
    assert order()==[0,1,2,3,4]
    a=first.bounding_box()
    b=last.bounding_box()
    page.mouse.move(a['x']+42,a['y']+28)
    page.mouse.down()
    page.mouse.move(b['x']+42,b['y']+28,steps=6)
    assert loc('.orderRow.dragging').count()==1
    page.keyboard.press('Escape')
    page.mouse.up()
    assert loc('dialog').is_visible()
    assert order()==[0,1,2,3,4]
    assert loc('.orderRow.dragging').count()==0
    first.drag_to(last)
    assert order()==[1,2,3,4,0]
    first.drag_to(loc('.orderRow[data-slot="1"]'))
    assert order()==[0,1,2,3,4]
    last.drag_to(loc('.orderRow[data-slot="3"]'))
    assert order()==[0,1,2,4,3]
    click('close')
    click('turn:0')
    assert loc('.actionLine').last.get_attribute('data-actor')=='4'
    click('turn:1')
    assert loc('.actionLine').last.get_attribute('data-actor')=='3'
    click('tab:board')
    click('unit:0')
    assert loc('[data-cell="0"].selected').count()==1
    click('brush:aim')
    click('zone:5')
    assert loc('[data-a="zone:5"].mainTarget').count()==1
    click('brush:weak')
    change('brush.n',150)
    click('zone:5')
    click('tab:plan')
    assert loc('[data-key="play.4"] option[value="Loen_2"]').is_disabled()
    loc('[data-key="play.4"]').select_option('Loen_1')
    click('settings:4')
    click('lvl:2')
    assert 'Last Hope' in loc('.chosen').inner_text()
    click('calc')
    assert loc('.actionLine').nth(3).get_attribute('data-actor')=='4'
    click('turn:0')
    click('tab:board')
    assert loc('[data-cell="9"].selected').count()==1
    assert '+150%' in loc('[data-a="zone:5"]').inner_text()
    assert loc('[data-a="zone:5"].mainTarget').count()==0
    click('turn:1')
    assert loc('[data-cell="0"].selected').count()==1
    assert loc('[data-a="zone:5"].mainTarget').count()==1
    click('turn:2')
    click('tab:plan')
    click('copyTurn')
    assert loc('[data-key="play.4"]').input_value()=='basic'
    assert loc('.actionLine').nth(3).get_attribute('data-actor')=='4'
    click('tab:board')
    click('unit:3')
    click('turn:1')
    assert loc('[data-cell="0"].selected').count()==1
    stored=dmg()
    page.reload()
    assert stored==dmg()
    click('turn:1')
    click('settings:4')
    assert 'Last Hope' in loc('.chosen').inner_text()
    assert loc('.chosen .grade').inner_text()=='+2'
    click('calc')
    click('log')
    loc('.journal summary').first.click()
    assert 'Средний DMG' in loc('.hitEquation').first.inner_text()
    loc('.journal [data-term="Chain"]').first.hover()
    assert 'Цепочка' in loc('#termTip').inner_text()
    click('close')
    click('tab:board')
    loc('[data-key="pattern"]').select_option('guild')
    assert loc('.boss').count()==25
    for width in [320,390,768,1024,1440]:
        page.set_viewport_size(dict(width=width,height=820))
        for panel in ['board','plan','hero','enemy','mods']:
            click('tab:'+panel)
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),(width,panel)
            if panel=='hero': click('calc')
    click('tab:hero')
    click('remove:4')
    assert loc('.dropMember').count()==4
    click('calc')
    click('turn:0')
    click('tab:hero')
    assert loc('.dropMember').count()==4
    click('pick:0')
    # Only the list scrolls. A short viewport simulates the resized window with a keyboard.
    for action in ['pickAll','choose','costumes']:
        click(action)
        for width,height in [(1280,780),(390,640),(740,320),(320,215)]:
            page.set_viewport_size(dict(width=width,height=height))
            loc('#query').focus()
            page.wait_for_timeout(80)
            before=loc('#query').bounding_box()
            loc('#choices .choice').last.focus()
            loc('#choices').evaluate('el=>el.scrollTop=el.scrollHeight')
            after=loc('#query').bounding_box()
            assert before['y']==after['y'] and 0<=after['y']<height-after['height'],(action,before,after)
            assert loc('#query').evaluate('(el)=>document.elementFromPoint(el.getBoundingClientRect().x+2,el.getBoundingClientRect().y+10)===el')
            assert loc('dialog').evaluate('(el)=>el.scrollTop===0')
        click('close')
    page.set_viewport_size(dict(width=390,height=780))
    for i in range(4):
        click('remove:'+str(i))
    assert loc('.empty').count()==5
    click('calc')
    assert dmg()=='0'
    click('tab:hero')
    click('add:0')
    click('equip:Kry_1')
    assert loc('.dropMember').count()==1
    page.reload()
    click('tab:hero')
    assert loc('.dropMember').count()==1
    # Catalog filters apply to one costume, even in the grouped hero picker.
    click('reset')
    loc('#accept').click()
    click('tab:hero')
    click('choose')
    loc('#filterToggle').click()
    loc('#attackFilter').select_option('magic')
    loc('#roleFilter').select_option('support')
    loc('#effectFilter').select_option('matk')
    assert loc('[data-a="equip:Helena_2"]').count()==1
    assert loc('[data-a="equip:Helena_1"]').count()==0
    loc('#elFilter').select_option('fire')
    assert loc('[data-a="equip:Helena_2"]').count()==0
    loc('#clearFilters').click()
    assert loc('.choice').count()==88
    loc('#query').fill('Fire Execution')
    assert loc('.choice').count()==1
    loc('#rarityFilter').select_option('5')
    loc('#areaFilter').select_option('5')
    loc('#hitsFilter').select_option('5')
    loc('#targetFilter').select_option('skip')
    loc('#spFilter').select_option('3')
    assert loc('[data-a="equip:Liatris_2"]').count()==1
    loc('#query').fill('')
    loc('#clearFilters').click()
    page.set_viewport_size(dict(width=320,height=215))
    page.wait_for_timeout(120)
    top=loc('#query').bounding_box()['y']
    for panel in ['#pickerFilters','#choices']:
        loc(panel).evaluate('el=>el.scrollTop=el.scrollHeight')
        assert loc('#query').bounding_box()['y']==top
    page.set_viewport_size(dict(width=1280,height=900))
    loc('#query').fill('Fire Execution')
    click('equip:Liatris_2')
    click('calc')
    click('tab:board')
    assert not loc('[data-a="arena:practice"]').count()
    a=loc('[data-cell="9"]')
    b=loc('[data-cell="0"]')
    a.drag_to(b)
    assert 'Liatris' in b.get_attribute('aria-label')
    click('turn:9')
    assert loc('.roundLine').count()==10
    click('tab:plan')
    assert all(int(el.inner_text().split()[0])<=20 for el in loc('.roundLine small').all())
    mobile=browser.new_page(viewport=dict(width=360,height=640),has_touch=True,is_mobile=True)
    mobile.route('**/*',route)
    mobile.on('pageerror', lambda e:errors.append(str(e)))
    mobile.goto('http://localhost:3000/')
    mobile.locator('[data-a="tab:hero"]').click()
    mobile.locator('.stats [data-term="Crit Rate"]').first.tap()
    assert 'Шанс критического удара' in mobile.locator('#termTip').inner_text()
    rect=mobile.locator('#termTip').bounding_box()
    assert rect['x']>=0 and rect['x']+rect['width']<=360
    mobile.locator('[data-a="calc"]').first.tap()
    mobile.locator('[data-a="order"]:visible').first.tap()
    start=mobile.locator('.orderRow').last.bounding_box()
    end=mobile.locator('.orderRow').first.bounding_box()
    cdp=mobile.context.new_cdp_session(mobile)
    def touch(event,frac):
        pts=[] if event=='touchEnd' else [dict(x=start['x']+49,y=start['y']+28+(end['y']-start['y'])*frac)]
        cdp.send('Input.dispatchTouchEvent',dict(type=event,touchPoints=pts))
    touch('touchStart',0)
    for i in range(1,9):
        touch('touchMove',i/8)
    touch('touchEnd',1)
    assert mobile.locator('.orderRow').first.get_attribute('data-slot')=='4'
    mobile.locator('dialog .primary').tap()
    mobile.reload()
    assert mobile.locator('.actionLine').first.get_attribute('data-actor')=='4'
    mobile.close()
    assert not errors, errors
    print('Browser smoke tests passed')
    browser.close()
