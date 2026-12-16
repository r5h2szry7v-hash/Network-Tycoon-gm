"""Build the marketing landing pages at /play/<slug>/ from one template.

    python3 scripts/build-landing-pages.py           write public/play/*/index.html and their images
    python3 scripts/build-landing-pages.py --check   exit 1 if a page is out of step (run by build_site.py)

Each page is small and self-contained so it loads fast on a phone: inline CSS, no game code, one hero image
(WebP, 800 or 1200 px wide, made from the game's 1200x630 Open Graph art in public/og/), lazy thumbnails for
the other games, a title, description, canonical, Open Graph tags and schema.org VideoGame JSON-LD.
Edit GAMES or TEMPLATE here, run the script and commit what it changes. Copy rules: growth/brand.md.
"""
import html
import json
from io import BytesIO
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
SITE = "https://networktycoongames.com"
PUBLISHER = {"@type": "Organization", "@id": SITE + "/#org", "name": "Network Tycoon Games", "url": SITE + "/",
             "logo": SITE + "/icons/network-tycoon-512-v8.png"}

GAMES = [
    {"id": "flow", "slug": "great-flow-expedition", "route": "/flow/", "name": "Great Flow Expedition",
     "title": "Great Flow Expedition · Free Pipe Puzzle Game",
     "description": "Turn the pipes, press Flow! and watch the water race home. 500 free pipe puzzles with Mack and Pooch, right in your browser.",
     "pitch": "Turn the pipes, press Flow! and watch the water race home. Five hundred levels go from a gentle splash to a real brain-bender, with Mack and Pooch cheering you on.",
     "hook": "Turn the pipes. Press Flow! Watch it splash home.",
     "alt": "A sunny meadow with soft hills, the start of the Great Flow Expedition.",
     "genre": ["Puzzle", "Adventure"], "play": "Play Great Flow"},
    {"id": "match", "slug": "match-garden", "route": "/match/", "name": "Match Garden",
     "title": "Match Garden · Free Memory Matching Game",
     "description": "Flip two cards, find the pairs and beat the clock. A free memory matching game with Mack and Pooch that you play in your browser.",
     "pitch": "Flip two cards, find the pairs and beat the clock before the garden goes to sleep. Quick rounds make it easy to play one more.",
     "hook": "Flip two cards. Find the pair. Beat the clock.",
     "alt": "Mack and Pooch at a garden table, flipping purple flower cards to find a sunflower pair.",
     "genre": ["Puzzle", "Memory", "Card"], "play": "Play Match Garden"},
    {"id": "paws", "slug": "pawprint-pursuit", "route": "/paws/", "name": "Pawprint Pursuit",
     "title": "Pawprint Pursuit · Free Maze Chase Game",
     "description": "Dash through hedge mazes with Mack and Pooch, grab the treats and stay one step ahead of three sneaky cats. Free in your browser.",
     "pitch": "Dash through hedge mazes, grab every treat and stay one step ahead of three sneaky cats. Want it calmer? Puppy mode takes the hearts away.",
     "hook": "Grab the treats. Dodge the cats. Run, pup, run!",
     "alt": "Mack and Pooch racing through a hedge maze while cats peek over the hedges.",
     "genre": ["Maze", "Arcade"], "play": "Play Pawprint Pursuit"},
    {"id": "daily", "slug": "daily-puzzle-pack", "route": "/daily/", "name": "Daily Puzzle Pack",
     "title": "Daily Puzzle Pack · Six Free Puzzles Every Day",
     "description": "Six fresh puzzles every day: pipes, pairs, mazes and more. Earn medals, keep your streak and share your grid. Free in your browser.",
     "pitch": "Six fresh puzzles land every morning: pipes, pairs, mazes and more, all in one cozy pack. Earn a medal on each, keep your streak going and share your grid without spoilers.",
     "hook": "Six fresh puzzles a day. Keep the streak alive!",
     "alt": "Mack and Pooch at a sunny table with six illustrated puzzle cards.",
     "genre": ["Puzzle"], "play": "Play today's pack"},
]

TEMPLATE = """<!doctype html>
<html lang="en">
<head><script src="/color-mode.js"></script>
<script src="/analytics.js"></script>
<!-- Google Tag Manager -->
<script>(function(w,d,s,l,i){{w[l]=w[l]||[];w[l].push({{'gtm.start':new Date().getTime(),event:'gtm.js'}});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!=='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);}})(window,document,'script','dataLayer','GTM-TS2V39LR');</script>
<!-- End Google Tag Manager -->
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{description}">
<link rel="canonical" href="{url}">
<meta name="theme-color" content="#fff4dc" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#14203a" media="(prefers-color-scheme: dark)">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Network Tycoon Games">
<meta property="og:title" content="{name} · Network Tycoon Games">
<meta property="og:description" content="{description}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}/og/{id}.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{alt}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{name} · Network Tycoon Games">
<meta name="twitter:description" content="{description}">
<meta name="twitter:image" content="{SITE}/og/{id}.jpg">
<link rel="icon" type="image/svg+xml" href="/favicon.svg?v=biscuit-7"><link rel="icon" type="image/png" sizes="32x32" href="/favicon-32-v8.png"><link rel="apple-touch-icon" sizes="180x180" href="/icons/apple-touch-icon-v8.png">
<link rel="preload" as="image" href="/play/img/{id}-800.webp" imagesrcset="/play/img/{id}-800.webp 800w, /play/img/{id}-1200.webp 1200w" imagesizes="(min-width: 760px) 720px, calc(100vw - 32px)" fetchpriority="high">
<script type="application/ld+json">{jsonld}</script>
<style>
:root{{--ink:#2b2140;--muted:#6a5d78;--card:#fffdf8;--line:#f0e2c6;--orange:#f08a1c;--orange-dark:#c96608;--sky-a:#fff4dc;--sky-b:#ffe2b8;--chip:#fff1d6}}
html.dark-mode{{--ink:#f3ecff;--muted:#c3b8d8;--card:#1d2945;--line:#2e3c5e;--chip:#26355a;--sky-a:#14203a;--sky-b:#1c2c4c}}
*{{box-sizing:border-box}}html{{color-scheme:light}}html.dark-mode{{color-scheme:dark}}
body{{margin:0;min-height:100vh;background:radial-gradient(ellipse at 15% -10%,#fffaf0 0,transparent 55%),linear-gradient(180deg,var(--sky-a),var(--sky-b));color:var(--ink);font:400 17px/1.5 ui-rounded,"SF Pro Rounded","Segoe UI",system-ui,-apple-system,sans-serif;-webkit-text-size-adjust:100%}}
html.dark-mode body{{background:radial-gradient(ellipse at 15% -10%,#2a3d66 0,transparent 55%),linear-gradient(180deg,var(--sky-a),var(--sky-b))}}
a{{color:inherit}}.wrap{{max-width:760px;margin:0 auto;padding:max(12px,env(safe-area-inset-top)) 16px calc(28px + env(safe-area-inset-bottom))}}
.brand{{display:inline-flex;align-items:center;gap:8px;padding:6px 14px 6px 6px;border-radius:999px;background:var(--card);box-shadow:0 4px 14px #5a3a0618;text-decoration:none;font-weight:800;font-size:15px;letter-spacing:-.2px}}
.brand img{{width:34px;height:34px}}
.hero{{margin:14px 0 0;background:var(--card);border-radius:28px;overflow:hidden;box-shadow:0 18px 40px #5a3a0624,inset 0 0 0 1px var(--line)}}
.hero img{{display:block;width:100%;height:auto;aspect-ratio:1200/630;background:#f3d9a8}}
.copy{{padding:18px 20px 22px}}h1{{margin:0 0 8px;font-size:clamp(28px,7.4vw,42px);line-height:1.08;letter-spacing:-1px}}
.pitch{{margin:0 0 18px;color:var(--muted);font-size:18px}}
.play{{display:flex;align-items:center;justify-content:center;gap:10px;min-height:64px;padding:14px 24px;border-radius:999px;background:linear-gradient(180deg,#ffa63d,var(--orange));color:#fff;text-decoration:none;font-weight:900;font-size:22px;letter-spacing:-.3px;box-shadow:inset 0 2px 0 #ffffff6b,inset 0 -4px 0 var(--orange-dark),0 10px 22px #f08a1c55;transition:transform .15s}}
.play:hover{{transform:translateY(-2px)}}.play:active{{transform:translateY(1px)}}.play:focus-visible,.more a:focus-visible,.brand:focus-visible{{outline:3px solid #6b4de0;outline-offset:3px}}
.play svg{{width:26px;height:26px;fill:currentColor}}
.facts{{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 0;padding:0;list-style:none;font-size:14px;font-weight:700;color:var(--muted)}}.facts li{{padding:5px 12px;border-radius:999px;background:var(--chip)}}
h2{{margin:28px 4px 12px;font-size:20px;letter-spacing:-.3px}}
.more{{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px;margin:0;padding:0;list-style:none}}
.more a{{display:block;height:100%;border-radius:20px;overflow:hidden;background:var(--card);box-shadow:0 8px 20px #5a3a0618,inset 0 0 0 1px var(--line);text-decoration:none}}
.more img{{display:block;width:100%;height:auto;aspect-ratio:1200/630;background:#f3d9a8}}.more b{{display:block;padding:10px 14px 0;font-size:17px}}.more span{{display:block;padding:2px 14px 12px;color:var(--muted);font-size:14px;line-height:1.35}}
.all{{display:inline-block;margin:16px 4px 0;font-weight:800}}
footer{{margin:26px 4px 0;font-size:13px;color:var(--muted)}}footer a{{margin-right:14px}}
html[data-portfolio-motion=reduce] .play{{transition:none}}@media (prefers-reduced-motion:reduce){{.play{{transition:none}}}}
</style>
<script src="/update-manager.js" defer></script></head>
<body>
<!-- Google Tag Manager (noscript) -->
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-TS2V39LR" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
<!-- End Google Tag Manager (noscript) -->
<div class="wrap">
<a class="brand" href="/"><img src="/images/brand/biscuit-bitten-256.webp" width="34" height="34" alt="">Network Tycoon Games</a>
<main class="hero">
<img src="/play/img/{id}-800.webp" srcset="/play/img/{id}-800.webp 800w, /play/img/{id}-1200.webp 1200w" sizes="(min-width: 760px) 720px, calc(100vw - 32px)" width="1200" height="630" alt="{alt}" fetchpriority="high">
<div class="copy">
<h1>{name}</h1>
<p class="pitch">{pitch}</p>
<a class="play" href="{route}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 8 5.5z"/></svg>{play}</a>
<ul class="facts"><li>Free</li><li>No download</li><li>Phones, tablets and computers</li></ul>
</div>
</main>
<h2>More games with Mack and Pooch</h2>
<ul class="more">
{more}
</ul>
<a class="all" href="/">See all the games</a>
<footer><a href="/privacy/">Privacy</a><a href="/feedback/?game=play">Send feedback</a></footer>
</div>
</body>
</html>
"""

MORE = '<li><a href="/play/{slug}/"><img src="/play/img/{id}-400.webp" width="400" height="210" alt="" loading="lazy" decoding="async"><b>{name}</b><span>{hook}</span></a></li>'


# The page for one game, as text.
def page(game):
    url = f"{SITE}/play/{game['slug']}/"
    jsonld = {"@context": "https://schema.org", "@type": "VideoGame", "@id": SITE + game["route"] + "#game",
              "name": game["name"], "url": SITE + game["route"], "mainEntityOfPage": url, "description": game["description"],
              "image": f"{SITE}/og/{game['id']}.jpg", "genre": game["genre"], "gamePlatform": "Web browser",
              "applicationCategory": "GameApplication", "operatingSystem": "Any", "playMode": "SinglePlayer", "inLanguage": "en",
              "isAccessibleForFree": True, "isFamilyFriendly": True,
              "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"}, "publisher": PUBLISHER}
    esc = {k: html.escape(v, quote=True) if isinstance(v, str) else v for k, v in game.items()}
    more = "\n".join(MORE.format(**{k: html.escape(v) if isinstance(v, str) else v for k, v in other.items()})
                     for other in GAMES if other is not game)
    return TEMPLATE.format(SITE=SITE, url=url, more=more, jsonld=json.dumps(jsonld, separators=(",", ":"), ensure_ascii=False).replace("</", "<\\/"), **esc)


# The WebP sizes each page uses, made from public/og/<id>.jpg: 1200 and 800 for the hero, 400 for a thumbnail.
def images(game):
    from PIL import Image
    source = Image.open(PUBLIC / "og" / f"{game['id']}.jpg").convert("RGB")
    out = {}
    for width, quality in ((1200, 80), (800, 78), (400, 74)):
        img = source if width == source.width else source.resize((width, round(width * source.height / source.width)), Image.LANCZOS)
        buf = BytesIO()
        img.save(buf, "WEBP", quality=quality, method=6)
        out[PUBLIC / "play" / "img" / f"{game['id']}-{width}.webp"] = buf.getvalue()
    return out


def main():
    check = "--check" in sys.argv
    stale = []
    for game in GAMES:
        target = PUBLIC / "play" / game["slug"] / "index.html"
        text = page(game)
        if not target.is_file() or target.read_text() != text:
            stale.append(target.relative_to(ROOT))
            if not check:
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_text(text)
        if check:
            missing = [f"public/play/img/{game['id']}-{w}.webp" for w in (400, 800, 1200) if not (PUBLIC / "play" / "img" / f"{game['id']}-{w}.webp").is_file()]
            stale += missing
        else:
            for path, data in images(game).items():
                path.parent.mkdir(parents=True, exist_ok=True)
                if not path.is_file() or path.read_bytes() != data:
                    path.write_bytes(data)
    if check and stale:
        sys.exit("Landing pages are out of step: " + ", ".join(map(str, stale)) + "\nRun python3 scripts/build-landing-pages.py and commit.")
    print(f"{'Updated' if stale and not check else 'Checked'} {len(GAMES)} landing pages")


if __name__ == "__main__":
    main()
