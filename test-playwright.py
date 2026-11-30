"""Playtest Ember Clash in headless Chromium: console errors, full match flow,
and the four staged screenshot shots (?shot=). Saves to /tmp/fg-shots/."""
import sys, time, json
from playwright.sync_api import sync_playwright

BASE = "http://localhost:8080"
OUT = "/tmp/fg-shots"

errors = []
def on_console(msg):
    if msg.type in ("error", "warning"):
        errors.append(f"{msg.type}: {msg.text}")
def on_pageerror(exc):
    errors.append(f"pageerror: {exc}")

def shot_name(page, name):
    page.screenshot(path=f"{OUT}/{name}", type="jpeg", quality=88)

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 1280, "height": 720})
    page.on("console", on_console)
    page.on("pageerror", on_pageerror)

    # 1. Title screen
    page.goto(BASE, wait_until="networkidle")
    page.wait_for_timeout(1200)
    shot_name(page, "check-title.jpg")
    state = page.evaluate("window.__game ? window.__game.state : 'n/a'")
    print("title state:", state)

    # 2. Start a 2P match with keys, play it
    page.keyboard.press("1")
    page.keyboard.press("Enter")
    page.wait_for_timeout(1600)  # intro + FIGHT!
    print("after intro state:", page.evaluate("window.__game.state"))
    # P1 walks right toward P2 and attacks
    page.keyboard.down("d")
    page.wait_for_timeout(900)
    page.keyboard.up("d")
    page.keyboard.press("f")
    page.wait_for_timeout(300)
    page.keyboard.press("g")
    page.wait_for_timeout(600)
    hp1, hp2 = page.evaluate("[window.__game.p1.hp, window.__game.p2.hp]")
    print("hp after attacks:", hp1, hp2)
    shot_name(page, "check-fight.jpg")

    # Let P1 keep attacking until a round ends (cap 40s)
    for _ in range(60):
        page.keyboard.down("d")
        page.wait_for_timeout(200)
        page.keyboard.up("d")
        page.keyboard.press("f")
        page.wait_for_timeout(150)
        st = page.evaluate("window.__game.state")
        if st in ("roundEnd", "matchEnd"):
            break
    print("end state:", page.evaluate("window.__game.state"),
          "rounds:", page.evaluate("[window.__game.p1.roundsWon, window.__game.p2.roundsWon]"))
    shot_name(page, "check-end.jpg")
    page.close()

    # 3. Staged shots
    for shot, name in [("title", "1-title.jpg"), ("fight", "2-fight.jpg"),
                        ("special", "3-special.jpg"), ("ko", "4-ko.jpg")]:
        pg = browser.new_page(viewport={"width": 1280, "height": 720})
        pg.on("console", on_console)
        pg.on("pageerror", on_pageerror)
        pg.goto(f"{BASE}/?shot={shot}&seed=1", wait_until="networkidle")
        try:
            pg.wait_for_function("window.__shotReady === true", timeout=15000)
            ready = True
        except Exception:
            ready = False
        print(f"shot {shot}: ready={ready} state={pg.evaluate('window.__game.state')}")
        pg.wait_for_timeout(150)
        pg.screenshot(path=f"{OUT}/{name}", type="jpeg", quality=88)
        pg.close()

    browser.close()

print("console issues:", json.dumps(errors, indent=1) if errors else "NONE")
