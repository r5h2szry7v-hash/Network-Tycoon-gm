import os
os.makedirs("scripts/og/out", exist_ok=True)
from playwright.sync_api import sync_playwright
B="http://127.0.0.1:8768"
with sync_playwright() as pw:
    b=pw.chromium.launch(args=["--no-sandbox"])
    for g in ["home","flow","match","rescue","starlight","tangle","tinker","paws","tycoon"]:
        ctx=b.new_context(viewport={"width":390,"height":780},device_scale_factor=2,is_mobile=True,has_touch=True,service_workers="block")
        ctx.add_init_script("try{sessionStorage.setItem('nt-intro-seen','1')}catch(e){}")
        p=ctx.new_page(); errs=[]; p.on("pageerror",lambda e: errs.append(str(e)[:120]))
        p.route("**/*",lambda r: r.abort() if "127.0.0.1" not in r.request.url else r.continue_())
        p.goto(B+("/" if g=="home" else f"/{g}/")); p.add_style_tag(content="[data-cloud-login],.cloud-home-login{visibility:hidden!important}"); p.wait_for_timeout(2200)
        p.screenshot(path=f"scripts/og/out/shot_{g}.png")
        print(g, "errors:", errs, "feedback links:", p.locator("a.nt-feedback-link, a.footer-feedback, a.portfolio-shell__feedback").count())
        ctx.close()
    b.close()
