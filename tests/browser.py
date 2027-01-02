"""Run from the project root with Python, Playwright and Chromium installed."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright


def play(browser, url, mobile=False, blocked=False):
    page = browser.new_page(
        viewport={"width": 375, "height": 667} if mobile else {"width": 1280, "height": 720},
        has_touch=mobile, is_mobile=mobile, device_scale_factor=2 if mobile else 1,
    )
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("request", lambda r: errors.append(r.url) if ".mp3" in r.url else None)
    if blocked:
        page.add_init_script("""Object.defineProperty(window, 'localStorage', {
            get() { throw new Error('Storage disabled'); }
        })""")
    else:
        page.add_init_script("""if (!localStorage.getItem('mc.visits')) {
            localStorage.setItem('mc.stats','{"itemsCollected":null,"recentGames":[null]}');
            localStorage.setItem('mc.highscore','NaN');
        }""")

    # Force the fallback decoder on the mobile pass. Track start offsets without
    # sending audio to a physical device.
    page.add_init_script("""window.musicStarts = [];
        const start = AudioBufferSourceNode.prototype.start;
        AudioBufferSourceNode.prototype.start = function(...args) {
            if (this.loop) window.musicStarts.push(args[1] || 0);
            return start.apply(this,args);
        };
    """)
    if mobile:
        page.route("**/*.ogg", lambda route: route.fulfill(status=200,body="unsupported"))
    page.goto(url)
    page.set_default_timeout(7000)
    assert page.evaluate("Game.Music.current === null")
    page.wait_for_selector("#btn-start-prologue")
    assert page.evaluate("""() => document.querySelector('#boot-status').hidden &&
        document.querySelector('#boot-progress').value === 3 &&
        getComputedStyle(document.querySelector('#prologue-overlay')).backgroundImage.includes('han-river.webp')""")
    assert page.locator("#btn-start-prologue").bounding_box()["y"] < page.viewport_size["height"]-40
    page.click("#btn-start-prologue")
    page.wait_for_selector("#story[open]")
    page.wait_for_function("document.querySelector('#story-art img').naturalWidth > 0")
    assert page.inner_text("#story-count") == "1 / 4"
    assert page.locator("#overlay").is_hidden()
    assert page.locator("#story-back").is_disabled()
    skip = page.locator("#story-skip").bounding_box()
    art = page.locator("#story-art").bounding_box()
    assert 0 <= skip["y"] < art["y"]
    for selector in ["#story-skip", "#story-next", "#story-back"]:
        box = page.locator(selector).bounding_box()
        assert box["x"] >= 0 and box["x"] + box["width"] <= page.viewport_size["width"]
        assert box["y"] + box["height"] <= page.viewport_size["height"]
    if mobile:
        page.tap("#story-art")
        assert "먼저 퇴근" in page.inner_text("#story-line")
        page.tap("#story-skip")
    else:
        page.keyboard.press("ArrowRight")
        assert page.inner_text("#story-count") == "2 / 4"
        page.click("#story-back")
        assert page.inner_text("#story-count") == "1 / 4"
        for i in range(2,5):
            page.click("#story-next")
            assert page.inner_text("#story-count") == f"{i} / 4"
        assert "메인으로" in page.inner_text("#story-next")
        page.click("#story-next")
    page.wait_for_selector("#overlay")
    assert page.locator("#story").is_hidden()
    assert page.evaluate("Game.paused() && Game.elapsedMs() === 0 && !Game.isCountdownActive()")
    print("PASS comic", "mobile skip" if mobile else "desktop full story")
    page.wait_for_function("Game.Music.current === 'title-screen'")
    page.click("#btn-mute")
    assert page.evaluate("Game.Music.current === null")
    page.click("#btn-mute")
    page.wait_for_function("Game.Music.current === 'title-screen'")
    page.click('#overlay [data-view="daily"]')
    assert page.locator("#hub progress").count() == 3
    page.click('#hub [data-view="badges"]')
    assert page.locator("#hub .entry").count() == 14
    page.click('#hub [data-view="look"]')
    page.wait_for_function("Game.Music.current === 'village-shop'")
    page.click('#hub button:has-text("고양이 대리")')
    page.click('#hub button:has-text("민트")')
    assert page.evaluate("Game.Hub.cat && Game.Hub.suit === 'mint'")
    if mobile:
        page.click('#hub button:has-text("효과 줄이기")')
        assert page.evaluate("Game.FX.reduced")
    page.click("#close-hub")
    page.wait_for_function("Game.Music.current === 'title-screen'")
    page.click("#btn-tutorial")
    page.click("#btn-tutorial-next")
    assert "LV 3~7" in page.inner_text("#tutorial-buffs")
    assert page.locator("#tutorial-buffs canvas.item-icon").count() == 5
    assert page.evaluate("""() => [...document.querySelectorAll("#tutorial-buffs canvas")].every(c => {
        const bounds = c.getBoundingClientRect();
        return bounds.width === 44 && bounds.height === 44 &&
            c.getContext("2d").getImageData(0,0,88,88).data.some(v => v !== 0);
    })""")
    for i in range(4):
        if i:
            page.click("#btn-tutorial-next")
            assert page.locator(".debuff-page.active .item-icon").count() == 5
        assert page.evaluate("""() => {
            const viewport = document.querySelector(".tutorial-pages");
            viewport.scrollTop = viewport.scrollHeight;
            const list = viewport.querySelector(".active .tutorial-list");
            const last = list.lastElementChild.getBoundingClientRect();
            return list.scrollHeight <= list.clientHeight + 1 &&
                last.bottom <= viewport.getBoundingClientRect().bottom + 1 &&
                last.right <= viewport.getBoundingClientRect().right + 12;
        }""")
    assert page.evaluate("""() => Object.values(Game.DEBUFF_INFO).every((info,i) => {
        const row = document.querySelectorAll(".debuff-page .tutorial-item")[i];
        return info.icon && row.querySelector(".item-icon").textContent === info.icon &&
            row.innerText.includes(info.title) && row.innerText.includes(info.desc);
    })""")
    assert page.locator("#btn-tutorial-next").is_disabled()
    page.click("#btn-close-tutorial")
    print("PASS tutorial buff tokens, debuff icons and scrolling")
    page.click("#btn-start")
    if mobile:
        page.evaluate("window.dispatchEvent(new Event('blur'))")
        assert page.evaluate("Game.isCountdownActive()")
    page.wait_for_function("!Game.paused()")
    assert page.evaluate("Game.elapsedMs() < 500 && Game.ItemSystem.spawned === 0")
    page.wait_for_function("Game.Music.current === 'overworld-trail'")
    assert page.evaluate("window.musicStarts.at(-1) === 0")
    box = page.locator("#game").bounding_box()
    assert box["y"] + box["height"] <= page.viewport_size["height"] + 1
    if mobile:
        # Isolate browser gesture timing from random drops and the timed buff below.
        page.evaluate("Game.ItemSystem.nextSpawnAt = Infinity")
        page.touchscreen.tap(box["x"] + 15, box["y"] + box["height"] / 2)
        assert page.evaluate("Game.AgentSystem.agent.x === 38 && Game.InputSystem.pointerId === null")
    else:
        page.keyboard.down("ArrowLeft")
        page.wait_for_function("Game.AgentSystem.agent.x < 120")
        page.keyboard.up("ArrowLeft")
    if mobile:
        page.evaluate("window.dispatchEvent(new Event('blur'))")
        assert page.evaluate("!Game.paused()")
        before = page.evaluate("Game.elapsedMs()")
        page.set_viewport_size({"width": 375, "height": 650})
        # Swipe outside the canvas, where only the page scroll lock applies.
        session = page.context.new_cdp_session(page)
        for kind, y in [("touchStart", 360), ("touchMove", 260), ("touchEnd", None)]:
            session.send("Input.dispatchTouchEvent", {
                "type": kind, "touchPoints": [{"x": 6, "y": y}] if y else []
            })
        session.detach()
        page.wait_for_function("t => Game.elapsedMs() > t", arg=before)
        assert page.evaluate("""() => !Game.paused() && window.scrollY === 0 &&
            getComputedStyle(document.documentElement).touchAction === 'none' &&
            getComputedStyle(document.body).overflowY === 'hidden'""")
        print("Mobile swipe and resize passed at", page.evaluate("Game.elapsedMs()"), "ms")
    page.evaluate("""() => {
        Game.ItemSystem.drops.push({x: Game.AgentSystem.agent.x, y: 460, vy: 0, r: 18,
                                    alive: true, type: 'cash100'});
    }""")
    # Verify the normal catch before starting the buff. A 50,000 won catch
    # would level up and trigger a random debuff before the result assertion.
    page.wait_for_function("Game.ComboSystem.comboCount === 1")
    for kind in ["buff_insurance", "tax"]:
        page.evaluate("""type => Game.ItemSystem.drops.push({
            x: Game.AgentSystem.agent.x, y: 460, vy: 0, r: 18, alive: true, type
        })""", kind)
        page.wait_for_function("type => !Game.ItemSystem.drops.some(d => d.type === type)", arg=kind)
        assert page.evaluate("Game.BuffSystem.hasBuff(Game.BUFFS.INSURANCE)") == (kind == "buff_insurance")
    assert page.evaluate("Game.ComboSystem.comboCount === 1")
    page.evaluate("Game.ItemSystem.nextSpawnAt = Game.elapsedMs() + 400")
    page.evaluate("""() => {
        Game.BuffSystem.activateBuff(Game.BUFFS.STOCK_BOOM, 3500);
        Game.DebuffSystem.activeDebuffs.push({
            type: Game.DEBUFFS.MEETING_CALL, startTime: Game.elapsedMs(), duration: 3000
        });
    }""")
    page.wait_for_function("Game.ItemSystem.drops.some(d => d.stockBoomItem && d.type === 'cash50000')")
    assert page.evaluate("Game.ItemSystem.calculateScore('cash100', 1, false) === 50000")
    if mobile:
        page.evaluate("""() => {
            window.tapEvents = [];
            for (const type of ['pointerdown', 'pointerup', 'pointercancel', 'click']) {
                document.addEventListener(type, e => window.tapEvents.push([e.type, e.target.id]), true);
            }
        }""")
        page.tap("#btn-pause")
        print("Pause tap events", page.evaluate("window.tapEvents"))
    else:
        page.evaluate("window.dispatchEvent(new Event('blur'))")
    page.wait_for_selector("#overlay", timeout=1500)
    assert page.evaluate("Game.paused() && !Game.gameOver() && Game.BuffSystem.stockBoomActive")
    assert page.evaluate("!document.documentElement.classList.contains('touch-play')")
    assert page.evaluate("Game.Music.current === null")
    paused_at = page.evaluate("Game.elapsedMs()")
    page.click("#btn-start")
    page.wait_for_function("!Game.paused()")
    assert paused_at <= page.evaluate("Game.elapsedMs()") < paused_at + 500
    assert page.evaluate("Game.BuffSystem.stockBoomActive")
    assert page.evaluate("Game.DebuffSystem.activeDebuffs.length === 1")
    page.wait_for_function("Game.Music.current === 'overworld-trail'")
    assert page.evaluate("window.musicStarts.at(-1) > 0")
    page.evaluate("""() => {
        Game.ItemSystem.drops = Array.from({length: 6}, () => ({
            x: 180, y: 600, vy: 0, r: 18, alive: true, type: 'cash10'
        }));
    }""")
    page.wait_for_selector("#ov-stats")
    assert page.evaluate("!document.documentElement.classList.contains('touch-play')")
    assert page.evaluate("""() => new Promise(resolve => {
        const render = Game.RenderSystem.render;
        Game.RenderSystem.render = function(ctx, canvas, world, state) {
            Game.RenderSystem.render = render;
            render.call(this, ctx, canvas, world, state);
            resolve(world.shakeT <= Game.elapsedMs());
        };
    })""")
    page.wait_for_function("Game.Music.current === 'victory-lap'")
    result = page.inner_text("#ov-stats")
    assert "생존 시간" in result and "총 플레이: 1게임" in result, result
    page.click('#overlay [data-view="local"]')
    assert "100원" in page.inner_text("#hub-content")
    page.click("#close-hub")
    if blocked:
        assert "저장할 수 없어" in result
    else:
        assert page.evaluate("Number(localStorage.getItem('mc.highscore')) === 100"), result
        assert page.evaluate("JSON.parse(localStorage.getItem('mc.stats')).totalGames === 1")
        assert page.evaluate("localStorage.getItem('mc.starts') === '1'")
    page.click("#btn-start")
    page.wait_for_function("!Game.paused()")
    assert page.evaluate("Game.elapsedMs() < 500 && !Game.BuffSystem.stockBoomActive")
    page.evaluate("""() => {
        Game.ItemSystem.nextSpawnAt = Infinity;
        window.injectDrop = (type,y=460) => Game.ItemSystem.drops.push({
            x:Game.AgentSystem.agent.x, y, vy:0, r:18, alive:true, type
        });
        window.effect = (type,age) => Game.DebuffSystem.activeDebuffs = [
            {type,startTime:Game.elapsedMs()-age,duration:Game.DEBUFF_INFO[type].duration}
        ];
        injectDrop("buff_leave");
    }""")
    page.wait_for_function("Game.Challenges.protected")
    assert page.evaluate("Game.BuffSystem.activeBuffs[0].endTime - Game.elapsedMs() > 2600")
    assert page.inner_text("#buffs-display") == "연차 3초"
    assert page.locator("#banner").is_hidden()
    page.evaluate('injectDrop("cash100")')
    page.wait_for_function("Game.ComboSystem.comboCount === 1")
    page.evaluate('injectDrop("expense"); injectDrop("debt"); injectDrop("cash100",600)')
    page.wait_for_function("Game.ItemSystem.drops.length === 0")
    assert page.evaluate("Game.ComboSystem.comboCount === 1")
    assert "5" in page.inner_text("#hearts-count")
    page.evaluate('Game.BuffSystem.init(); injectDrop("buff_half")')
    page.wait_for_function("Game.Challenges.protected")
    assert page.evaluate("1100 < Game.BuffSystem.activeBuffs[0].endTime - Game.elapsedMs() && Game.BuffSystem.activeBuffs[0].endTime - Game.elapsedMs() <= 1500")
    page.evaluate('injectDrop("tax"); injectDrop("buff_insurance")')
    page.wait_for_function("Game.ItemSystem.drops.length === 0")
    assert page.evaluate("Game.BuffSystem.hasBuff(Game.BUFFS.INSURANCE)")
    assert "5" in page.inner_text("#hearts-count")
    page.evaluate('Game.BuffSystem.init(); effect(Game.DEBUFFS.REAL_ESTATE_BOOM, 960)')
    page.wait_for_function("Game.AgentSystem.agent.safeUntil > Game.elapsedMs()")
    page.evaluate('injectDrop("cash100",600)')
    page.wait_for_function("!Game.Challenges.protected")
    assert "4" in page.inner_text("#hearts-count")
    page.evaluate("Game.DebuffSystem.init()")
    for kind, lives in [("tax", 3), ("debt", 2), ("expense", 2)]:
        page.evaluate("kind => injectDrop(kind)", kind)
        page.wait_for_function("Game.ItemSystem.drops.length === 0")
        assert str(lives) in page.inner_text("#hearts-count")
    assert page.evaluate("Game.ComboSystem.comboCount === 0")
    page.evaluate('effect(Game.DEBUFFS.FIXED_EXPENSES, 500)')
    page.wait_for_function("Game.ItemSystem.drops.some(d => d.title === '유튜브')")
    page.evaluate('Game.ItemSystem.drops = []; Game.AgentSystem.agent.x=180; effect(Game.DEBUFFS.COFFEE_SHORTAGE,500)')
    if mobile:
        box = page.locator("#game").bounding_box()
        page.touchscreen.tap(box["x"]+15, box["y"]+box["height"]/2)
        page.wait_for_function("Game.AgentSystem.agent.x < 100")
    else:
        page.keyboard.down("ArrowRight")
        page.wait_for_function("Game.AgentSystem.agent.x > 250")
        page.keyboard.up("ArrowRight")
    assert page.evaluate("Game.Challenges.coffee")
    page.evaluate("Game.DebuffSystem.init()")
    assert page.evaluate("Game.FX.stage.level === 1")
    page.evaluate("Game.FX.setLevel(5)")
    page.wait_for_function("Game.Music.current === 'puzzle-room'")
    page.evaluate("Game.FX.setLevel(7)")
    page.wait_for_function("Game.Music.current === 'night-market'")
    page.evaluate("Game.ComboSystem.isFeverTime = true; Game.ComboSystem.feverTimeLeft = 7")
    page.wait_for_function("Game.Music.current === 'boss-rush'")
    page.evaluate('injectDrop("tax"); injectDrop("debt")')
    page.wait_for_function("Game.ItemSystem.drops.length === 0")
    assert "2" in page.inner_text("#hearts-count")
    print("Music PASS", "FLAC" if mobile else "OGG")
    if mobile:
        page.evaluate("""() => {
            Object.defineProperty(document, 'hidden', {configurable: true, value: true});
            document.dispatchEvent(new Event('visibilitychange'));
            delete document.hidden;
        }""")
    else:
        page.click("#btn-pause")
    assert page.evaluate("Game.paused() && !Game.gameOver()")
    page.click("#btn-start")
    page.wait_for_function("!Game.paused()")
    page.evaluate("""() => {
        Game.ComboSystem.isFeverTime = false;
        Game.ComboSystem.feverTimeLeft = 0;
        injectDrop("cash100");
        injectDrop("tax");
        injectDrop("tax");
    }""")
    page.wait_for_function("Game.gameOver()")
    assert "0" in page.inner_text("#hearts-count")
    # Initial 100 minus 3, 0, 4, 2, 2. No cash collected after a fatal tax.
    if not blocked:
        assert page.evaluate("JSON.parse(localStorage.getItem('mc.season')).rows[1].score === 89")
    print("PASS tax, debt, expense, protection, lethal hit and final score")
    # A new run starts at level 1, even after ending in a different scene.
    page.click("#btn-start")
    page.wait_for_function("!Game.paused()")
    assert page.evaluate("Game.FX.stage.level === 1")
    page.evaluate("""() => {
        Game.ItemSystem.nextSpawnAt = Infinity;
        Game.ComboSystem.isFeverTime = true;
        Game.ComboSystem.feverTimeLeft = 60;
    }""")
    # Lower thresholds one at a time and trigger the real collision/level-up path.
    for level, stage in enumerate([1, 3, 3, 5, 5, 7, 7, 7, 10], start=2):
        page.evaluate("""level => {
            Game.config.LEVEL_SCORE_THRESHOLDS[level - 1] = 1;
            if (level === 8) {
                injectDrop("buff_golden_time", 0);
                injectDrop("buff_golden_time");
            }
            injectDrop("cash10");
        }""", level)
        page.wait_for_function("Game.ItemSystem.drops.length === 0")
        assert page.evaluate("Game.FX.stage.level") == stage, level
        if level == 8:
            assert "5" in page.inner_text("#hearts-count")
    print("PASS level-based scenery and restart")
    if not blocked:
        page.reload()
        page.click("#btn-start-prologue")
        page.keyboard.press("Escape")
        page.wait_for_selector("#overlay")
        assert page.locator("#story").is_hidden()
        assert "100" in page.inner_text("#hi")
        assert page.evaluate("Game.Hub.cat && Game.Hub.suit === 'mint'")
        assert page.evaluate("JSON.parse(localStorage.getItem('mc.season')).rows[0].score === 100")
    assert not errors, errors
    print("PASS", page.viewport_size, "storage blocked" if blocked else "recovered storage")
    page.close()


if __name__ == "__main__":
    handler = partial(SimpleHTTPRequestHandler, directory=Path(__file__).resolve().parents[1])
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        url = f"http://127.0.0.1:{server.server_port}/"
        browser = pw.chromium.launch(executable_path=which("google-chrome"))
        try:
            play(browser, url)
            play(browser, url, mobile=True, blocked=True)
        finally:
            browser.close()
            server.shutdown()
