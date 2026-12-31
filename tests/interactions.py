"""Interaction regressions. Run python tests/interactions.py [chromium webkit firefox]."""

import json
import sys
from pathlib import Path
from shutil import which
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright


HTML = Path(__file__).resolve().parents[1] / "index.html"
URL = "http://localhost:3000/"


def exercise(browser, folder):
    errors = []
    context = browser.new_context(viewport={"width": 1280, "height": 900}, reduced_motion="no-preference")
    context.set_default_timeout(10000)
    context.set_default_navigation_timeout(45000)
    context.on("page", lambda p: p.on("pageerror", lambda exc: errors.append(str(exc))))

    def offline(route):
        if route.request.url == URL:
            route.fulfill(path=HTML, content_type="text/html")
        else:
            errors.append(route.request.url)
            route.abort()

    context.route("**/*", offline)
    page = context.new_page()
    page.goto(URL)
    loc, js = page.locator, page.evaluate

    def click(action):
        loc(f'[data-a="{action}"]:visible').first.click()

    def close():
        loc("dialog[open] .dialogHead button").click()

    def choose(key, value):
        el = loc(f'[data-key="{key}"]')
        el.focus()
        el.select_option(value)
        assert js("document.activeElement.dataset.key") == key, key

    def number(target):
        return int("".join(target.text_content().split()))

    def no_overflow():
        assert js("document.documentElement.scrollWidth <= innerWidth")

    def motion(action):
        return js("""action => {
          handle(action);
          return document.getAnimations().map(anim => anim.animationName || anim.id);
        }""", action)

    # Database preview and the actual party must agree, without sharing edits.
    click("catalog")
    loc("#query").fill("Rafina")
    assert loc(".choice").count() == 4
    loc("#query").fill("Рафина")
    assert loc(".choice").count() == 4
    loc("#query").fill("Lockdown System")
    assert loc(".choice").count() == 1
    click("record:Rafina_4")
    assert "Geared Patroller" in loc(".dialogHead").inner_text()
    assert "6 SP" in loc("#record .gold").first.inner_text()
    assert "Range 9" in loc("#record .gold").first.inner_text()
    assert "Before Hit" in loc(".recordEffects").inner_text()
    assert "MATK Reduction" in loc(".recordEffects").inner_text()
    click("previewBurst:0")
    assert "Vulnerability" not in loc(".recordEffects").inner_text()
    assert "3 SP" in loc("#record .gold").first.inner_text()
    close()
    click("backLibrary")
    click("settings:0")
    click("pickAll")
    loc("#query").fill("patroller")
    click("equip:Rafina_4")
    loc('[data-key="s.power"]').fill("1000")
    loc('[data-key="s.cr"]').fill("0")
    click("calc")
    for i in range(1, 5):
        choose("play." + str(i), "off")
    click("tab:enemy")
    choose("enemy.element", "none")
    loc('[data-key="enemy.def"]').fill("0")
    click("tab:plan")
    assert number(loc(".damage")) == 11040
    click("settings:0")
    click("burst:3")
    click("calc")
    assert number(loc(".damage")) == 20700
    click("teamLog")
    assert loc(".journal details").count() == 4
    loc(".journal summary").first.click()
    details = loc(".journal details[open] .kv").first.inner_text()
    assert "180% + 3 × 60% = 360%" in details, details
    for term in ["ATK Reduction", "MATK Reduction", "Vulnerability"]:
        assert term in details, details
    close()
    click("turn:1")
    assert loc('[data-key="play.0"] option[value="Rafina_4"]').is_disabled()
    click("turn:0")
    click("settings:0")
    click("pickAll")
    click("equip:Granhildr_1")
    click("calc")
    loc("#incomingRules summary").click()
    loc('[data-key="turnTaken.0"]').fill("2")
    loc('[data-key="turnReceived.0"]').fill("500")
    assert js("battle.turns[0].rows.filter(h=>h.label==='Counter').length") == 2
    click("turn:1")
    assert loc('[data-key="turnTaken.0"]').input_value() == "0"
    click("copyTurn")
    assert loc('[data-key="turnTaken.0"]').input_value() == "2"
    loc('[data-key="turnTaken.0"]').fill("1")
    page.reload()
    loc("#incomingRules summary").click()
    assert js("battle.turns.map(t=>t.rows.filter(h=>h.label==='Counter').length)") == [2, 1]
    assert loc('[data-key="turnReceived.0"]').input_value() == "500"
    for w in [320, 390, 768, 1280]:
        page.set_viewport_size(dict(width=w, height=800))
        no_overflow()
        assert loc("#incomingRules").evaluate("el=>el.scrollWidth <= el.clientWidth + 1")
    click("resetIncoming")
    assert loc('[data-key="turnTaken.0"]').input_value() == "0"
    click("turn:0")
    assert loc('[data-key="turnTaken.0"]').input_value() == "2"
    click("settings:0")
    click("pickAll")
    click("equip:Morpeah_1")
    click("calc")
    click("tab:board")
    choose("pattern", "full")
    loc("#summonCenters summary").click()
    choose("summonAnchor.0", "cell5")
    choose("summonAnchor.1", "cell0")
    assert js("battle.party[0].area.perSummon") == [[1, 5, 9], [0, 1, 2]]
    page.reload()
    assert js("battle.party[0].area.perSummon") == [[1, 5, 9], [0, 1, 2]]
    click("tab:board")
    click("brush:empty")
    click("zone:5")
    assert js("frame().summonCenters[0].cells") == [-1, 0]
    choose("pattern", "guild")
    assert js("!frame().summonCenters")
    click("reset")
    loc("#accept").click()
    print("  Rafina, Burst, hit formulas and per-turn responses passed", flush=True)

    # Scope is local to results. The left panel always describes the team.
    assert "mark-turn" in motion("turn:9")
    team = [number(row) for row in loc(".roundLine > b").all()]
    assert len(team) == 10
    for i in [0, 1, 2, 3, 4]:
        choose("view", "p" + str(i))
        personal = [number(row) for row in loc(".roundLine > b").all()]
        assert personal != team
        assert personal == js("i=>battle.turns.map(t=>Math.round(t.party[i].avg))", i)
        assert abs(sum(personal) - number(loc(".damage"))) <= 5
        assert js("document.querySelector('.roundLine.current').dataset.a") == "turnLog:9"
    loc(".roundLine").first.click()
    assert "Loen" in loc(".logScope").inner_text()
    assert loc(".journal summary").count() > 0
    assert not loc(".journal .inner").count()
    loc(".journal summary").first.click()
    loc(".journal .hitEquation").wait_for()
    assert loc(".journal .inner").count() == 1
    assert "Track and Field Team" in loc(".journal .inner").inner_text()
    loc('dialog [data-a="turnLog:2"]').click()
    assert "Loen" in loc(".logScope").inner_text()
    close()
    click("teamLog")
    assert "Весь отряд" in loc(".logScope").inner_text()
    close()
    click("inspect:4")
    assert loc('[data-key="view"]').input_value() == "team"
    assert [number(row) for row in loc(".roundLine > b").all()] == team
    assert "damage-share" in motion("inspect:2")
    click("inspect:2")
    print("  Results, hit journal and chart scope passed", flush=True)

    # The per-turn edit survives a reload. Copy and deletion can be undone.
    click("turn:1")
    click("keepBasic:4")
    assert js("st.plan.moves[4][1]") == "basic"
    assert loc('.actionLine[data-actor="4"] .fallback').count() == 0
    choose("play.2", "off")
    click("copyTurn")
    assert js("st.plan.moves[2][1]") == "auto"
    loc("#toast button").click()
    assert js("st.plan.moves[2][1]") == "off"
    page.reload()
    assert js("selectedTurn") == 1
    assert loc('[data-key="play.2"]').input_value() == "off"
    click("tab:hero")
    click("remove:2")
    assert loc(".member.empty").count() == 1
    loc("#toast button").click()
    assert js("st.plan.moves[2][1]") == "off"
    click("remove:2")
    click("calc")
    state = js("JSON.stringify(st)")
    click("add:2")
    close()
    assert js("tab") == "plan" and js("JSON.stringify(st)") == state
    assert loc(".actionPortrait span").all_text_contents() == ["1", "2", "3", "4"]
    click("order")
    assert loc(".orderRow").count() == 4
    loc(".orderRow").last.press("ArrowUp")
    close()
    assert js("frame().order") == [0, 1, 4, 3, 2]
    click("tab:board")
    assert "mark-zone" in motion("zone:1")
    assert sorted(loc(".unit[data-occupied=true] span").all_text_contents()) == ["1", "2", "3", "4"]
    page.emulate_media(reduced_motion="reduce")
    assert not motion("turn:0")
    assert not motion("zone:1")
    assert not motion("inspect:1")
    assert js("tab") == "board"
    click("inspect:1")
    assert not loc(".turnMarker").is_visible()
    print("  Focus, turns, undo, order, board and reduced motion passed", flush=True)

    # A query addresses the same cached card with fields in either order.
    click("catalog")
    for w, h in [(320, 240), (390, 844), (760, 340), (1280, 900)]:
        page.set_viewport_size(dict(width=w, height=h))
        page.wait_for_function("() => Math.abs(visualViewport.width-innerWidth)<2")
        loc("#query").fill("Wings OLIVIER")
        assert loc(".choice").count() == 2  # Fallen Wings and Faithful Wings
        loc("#query").fill("Fallen OLIVIER")
        assert loc(".choice").count() == 1
        assert loc(".choice").get_attribute("data-a") == "record:Olivier_1"
        assert "1 персонаж" in loc("#count").text_content()
        no_overflow()
        loc("#queryClear").click()
        assert loc(".choice").count() == len(json.loads((HTML.parent / "src/catalog.json").read_text()))
        loc("#query").fill("B rank helena")
        assert loc(".choice").count() == 1
        loc("#query").press("Escape")
        assert loc("#query").input_value() == ""
    js("window.sampleCard=document.querySelector('[data-a=\"record:Olivier_1\"]')")
    loc("#query").fill("Fallen Olivier")
    assert js("window.sampleCard === document.querySelector('.choice')")
    loc("#query").press("Enter")
    assert loc('[role="img"].shape').is_visible()
    loc('[data-a="previewLevel:2"]').focus()
    page.keyboard.press("Enter")
    assert js("document.activeElement.dataset.a") == "previewLevel:2"
    close()
    loc("#queryClear").click()
    loc("#choices").evaluate("el=>el.scrollTop=500")
    loc("#filterToggle").click()
    assert js("$('choices').scrollTop") > 0
    click("backLibrary")

    # A new effect must not inherit the previous effect's edited coefficients.
    click("tab:hero")
    click("add:2")
    click("custom")
    assert loc("#ch").input_value() == ""
    loc("#ch").fill("Test Hero")
    loc("#cn").fill("Test Costume")
    grades = loc(".customRow .six input")
    grades.first.fill("70")
    grades.last.fill("220")
    loc("#creator button.primary").click()
    click("changeCustom")
    grades.first.fill("95")
    assert grades.nth(1).input_value() == "70"
    assert grades.last.input_value() == "220"
    click("more")
    assert [e.input_value() for e in loc(".customRow").last.locator(".six input").all()] == ["100"] * 6
    loc("#creator button.primary").click()
    assert js("custom[0].levels.map(l=>l.V0)") == [95, 70, 70, 70, 70, 220]
    loc("#coeff summary").click()
    loc('[data-key="edit.0.value"]').fill("155")
    loc('[data-key="edit.0.value"]').press("Tab")
    assert loc("#manualNote").is_visible()
    click("clearEdit")
    assert not loc("#manualNote").is_visible()
    loc('[data-key="edit.1.value"]').fill("182")
    loc('[data-key="edit.1.value"]').press("Tab")
    click("save")
    loc("#saveForm button").click()
    click("changeCustom")
    loc("#cn").fill("T" * 60)
    loc("#cs").fill("Q" * 55)
    loc(".customRow").first.locator("button.mini").click()
    loc("#creator button.primary").click()
    assert js("current().changes[0].value") == 182
    assert js("saved[0].state.team[2].changes[0].value") == 182
    page.set_viewport_size(dict(width=320, height=610))
    no_overflow()
    click("calc")
    click("turn:1")
    no_overflow()
    page.reload()
    assert js("saved[0].state.team[2].changes[0].value") == 182
    page.set_viewport_size(dict(width=1280, height=900))
    # Invalid numeric input in an otherwise valid export must be rejected.
    before = js("localStorage.getItem(storageKey)")
    broken = json.loads(before)
    broken["st"]["team"][2]["changes"]["0"]["hits"] = 0.5
    click("builds")
    loc("#restore").set_input_files({
        "name": "invalid.json", "mimeType": "application/json",
        "buffer": json.dumps(broken).encode(),
    })
    page.wait_for_function("document.querySelector('#toast').textContent.includes('Не удалось')")
    assert js("localStorage.getItem(storageKey)") == before
    assert not loc("#accept").count()
    close()
    print("  Catalog, search, preview and custom costumes passed", flush=True)

    # An unreadable or newer backup must survive ordinary use and reload.
    bad = '{"version":42,"saved":["previous"]}'
    js("s=>localStorage.setItem(storageKey,s)", bad)
    page.reload()
    assert loc("#storageNotice").is_visible()
    click("turn:3")
    assert js("localStorage.getItem(storageKey)") == bad
    with page.expect_download() as download:
        click("backup")
    path = Path(folder) / "original.json"
    download.value.save_as(path)
    assert path.read_text() == bad
    click("replaceStorage")
    close()
    assert js("localStorage.getItem(storageKey)") == bad
    click("replaceStorage")
    loc("#accept").click()
    assert not loc("#storageNotice").is_visible()
    assert js("JSON.parse(localStorage.getItem(storageKey)).selectedTurn") == 3

    # Do not claim a saved build has reached persistent storage if the write failed.
    js("""() => {
      window.originalSet = Storage.prototype.setItem;
      Storage.prototype.setItem = () => { throw new DOMException('Full','QuotaExceededError'); };
    }""")
    click("save")
    loc("#buildName").fill("Temporary")
    loc("#saveForm button").click()
    assert "только в этой вкладке" in loc("#toast").text_content()
    assert loc("#storageNotice").is_visible()
    assert not js("JSON.parse(localStorage.getItem(storageKey)).saved.length")
    with page.expect_download() as download:
        loc('#storageNotice [data-a="export"]').click()
    download.value.save_as(path)
    assert json.loads(path.read_text())["saved"][0]["name"] == "Temporary"
    js("() => { Storage.prototype.setItem = window.originalSet; }")
    click("retryStorage")
    assert not loc("#storageNotice").is_visible()
    assert js("JSON.parse(localStorage.getItem(storageKey)).saved[0].name") == "Temporary"
    other = context.new_page()
    other.goto(URL)
    other.locator('#turnNav [data-a="turn:6"]').click()
    click("turn:1")
    assert js("JSON.parse(localStorage.getItem(storageKey)).selectedTurn") == 6
    assert "другой вкладке" in loc("#storageNotice").text_content()
    other.close()
    print("  Unreadable session, quota failure, JSON recovery and concurrent tabs passed", flush=True)
    assert not errors, errors[:4]
    context.close()


if __name__ == "__main__":
    with sync_playwright() as pw, TemporaryDirectory() as folder:
        for name in sys.argv[1:] or ["chromium"]:
            options = {"executable_path": which("chromium")} if name == "chromium" else {}
            browser = getattr(pw, name).launch(**options)
            print(name, browser.version, flush=True)
            try:
                exercise(browser, folder)
            finally:
                browser.close()
    print("Interaction regressions passed")
