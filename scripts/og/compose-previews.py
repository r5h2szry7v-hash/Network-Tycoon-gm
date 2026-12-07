import json
from playwright.sync_api import sync_playwright
GAMES = {
 "home": ("Eight games, one place to play", "Free, family-friendly games: pipe puzzles, memory matching, puppy mazes and more.", "#f28c30"),
 "flow": ("Great Flow Expedition", "Turn colorful pipes, restore storybook places, and uncover the source of the Great Flow.", "#3fb5a0"),
 "match": ("Match Garden", "Flip bright cards, find the pairs, and grow your collection.", "#e86a8f"),
 "paws": ("Pawprint Pursuit", "Dash through twisty mazes with the pups, collect treats, and outwit three mischievous cats.", "#f2b134"),
 "rescue": ("Critter Rescue", "Read the clues, uncover a safe trail, and guide three little friends home.", "#7cc36e"),
 "starlight": ("Starlight Tracer", "Trace glowing constellations and drift through new starfields at your own pace.", "#8f8cf2"),
 "tangle": ("Twinkle Tangle", "Mack and Pooch tangled the festival lights! Drag the lanterns until no strands cross.", "#b8456b"),
 "tinker": ("Tinker Factory", "Choose curious parts and build a chain reaction that brings each tiny workshop to life.", "#e0884a"),
 "tycoon": ("Network Tycoon", "Grow a tiny network into a thriving broadband empire and keep the whole town connected.", "#4aa3e0"),
}
cookie = open("scripts/og/cookie.svg").read()
TPL = """<!doctype html><html><head><link rel="stylesheet" href="/fonts/fonts.css"><style>
html,body{margin:0}body{width:1200px;height:630px;overflow:hidden;background:#071a36;font-family:'DM Sans',sans-serif;color:#ffe9c7;position:relative}
.glow{position:absolute;right:-120px;top:-160px;width:760px;height:760px;border-radius:50%;background:radial-gradient(circle,ACCENT55 0%,transparent 62%)}
.left{position:absolute;left:72px;top:0;bottom:0;width:600px;display:flex;flex-direction:column;justify-content:center}
.brand{display:flex;align-items:center;gap:14px;font:800 26px/1 'Outfit',sans-serif;color:#ffe9c7;letter-spacing:.01em}
.brand svg{width:64px;height:64px}
h1{margin:30px 0 18px;font:900 TITLESIZE/1.02 'Outfit',sans-serif;color:#fff6e6;letter-spacing:-.01em}
p{margin:0;font:500 30px/1.35 'DM Sans',sans-serif;color:#ffe9c7;opacity:.92}
.pill{display:inline-block;margin-top:34px;padding:12px 22px;border-radius:999px;background:#f28c30;color:#071a36;font:800 24px/1 'DM Sans',sans-serif;align-self:flex-start}
.phone{position:absolute;right:86px;top:44px;width:300px;height:600px;border-radius:38px;overflow:hidden;border:8px solid #13294d;box-shadow:0 30px 60px #0008, 0 0 0 2px ACCENT88;background:#fff}
.phone img{width:100%;display:block}
</style></head><body><div class="glow"></div><div class="left"><div class="brand">COOKIE<span>Network Tycoon Games</span></div><h1>TITLE</h1><p>DESC</p><span class="pill">Free · Play in your browser</span></div><div class="phone"><img src="SHOT"></div></body></html>"""
with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--no-sandbox"])
    p = b.new_page(viewport={"width":1200,"height":630})
    p.route("**/og-shot/*", lambda r: r.fulfill(path="scripts/og/out/shot_"+r.request.url.rsplit("/",1)[1]+".png", content_type="image/png"))
    for g,(title,desc,accent) in GAMES.items():
        size = "84px" if len(title) <= 16 else "70px"
        html = TPL.replace("ACCENT",accent).replace("COOKIE",cookie).replace("TITLESIZE",size).replace("TITLE",title).replace("DESC",desc).replace("SHOT","/og-shot/"+g)
        p.goto("http://127.0.0.1:8768/offline.html"); p.set_content(html, wait_until="networkidle"); p.wait_for_timeout(300)
        p.screenshot(path=f"scripts/og/out/{g}.jpg", type="jpeg", quality=86)
        print(g)
    b.close()
