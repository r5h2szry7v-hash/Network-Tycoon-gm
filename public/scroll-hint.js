// Scroll hint: when the page, or an open panel that scrolls on its own, hides more below the fold, a small "More" pill with a
// bobbing arrow waits just above any bar pinned to the bottom (Daily Pack's Play button, Tinker's part tray). It leaves for good
// once that area is scrolled, taps pass straight through it to the game, and it stays away while a dialog covers the page. Rescans after taps.
// Loaded by public/juice.js after the page has loaded; brings its own styles so the first frame carries none of it.
const doc = document.documentElement;
const style = document.createElement("style");
style.textContent = `.nt-scroll-hint{position:fixed;z-index:2147482990;left:50%;bottom:16px;display:flex;align-items:center;gap:6px;padding:5px 12px 6px 13px;border:1.5px solid #ffffffd0;border-radius:999px;background:#2b1a46b8;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);color:#fff;font:400 .88rem/1 'Lilita One','Outfit',system-ui,sans-serif;letter-spacing:.03em;text-shadow:0 1px 0 #0006;box-shadow:0 4px 12px #0003;opacity:0;pointer-events:none;transform:translate(-50%,8px);transition:opacity .3s,transform .3s}
.nt-scroll-hint.on{opacity:1;transform:translate(-50%,0);transition-delay:.5s}
.nt-scroll-hint i{width:7px;height:7px;margin-top:-4px;border:solid currentColor;border-width:0 2.5px 2.5px 0;border-radius:1px;transform:rotate(45deg)}
.nt-scroll-hint.on i{animation:nt-scroll-bob 1.3s ease-in-out .8s 4}
@keyframes nt-scroll-bob{0%,100%{translate:0 0}50%{translate:0 4px}}
html.dark-mode .nt-scroll-hint{background:#0e1630cc;border-color:#ffffff70}
html[data-portfolio-motion=reduce] .nt-scroll-hint,html[data-portfolio-motion=reduce] .nt-scroll-hint i{animation:none;transition:opacity .2s;transform:translate(-50%,0)}
@media (prefers-reduced-motion:reduce){html:not([data-portfolio-motion=full]) .nt-scroll-hint i{animation:none}}`;
document.head.append(style);
const root = document.scrollingElement || doc, seen = new WeakSet(); let pill = null, target = null, start = 0, wait = 0;
const isRoot = el => el === root || el === document.body || el === doc;
// How far the area can still scroll down.
const left = el => isRoot(el) ? root.scrollHeight - innerHeight - root.scrollTop : el.scrollHeight - el.clientHeight - el.scrollTop;
const under = (x, y) => (document.elementsFromPoint?.(x, y) || []).filter(e => e !== pill && !pill?.contains(e));
const pinned = el => /fixed|sticky/.test(getComputedStyle(el).position);
// The top of the fixed or sticky bars near the bottom of the area (a Play button, a part tray), so the pill can rest above
// them. Probes upward from the bottom edge; a bar must reach within 100px of the edge, and full-screen backdrops don't count.
const barTop = (x, bottom, area) => { let top = bottom; for (let y = bottom - 4; y > bottom - innerHeight * .35; y -= 22) for (let e of under(x, y).filter(e => area === document.body || area.contains(e))) for (; e && e !== area && e !== document.body; e = e.parentElement) if (pinned(e)) { const r = e.getBoundingClientRect(); if (r.top > bottom - innerHeight * .4 && r.bottom > bottom - 100 && r.top < y + 1) top = Math.min(top, r.top); } return top; };
// A full-screen layer (a dialog's backdrop, a guide) over the middle of the page: the page itself then gets no hint.
const covered = () => { for (let e = under(innerWidth / 2, innerHeight / 2)[0]; e && e !== document.body; e = e.parentElement) if (pinned(e)) { const r = e.getBoundingClientRect(); if (r.width >= innerWidth * .9 && r.height >= innerHeight * .7) return true; } return false; };
// Panels that scroll on their own, are on screen and are not under something else.
const panels = () => [...document.body.querySelectorAll("*")].filter(el => {
  if (el.clientHeight < 160 || el.scrollHeight - el.clientHeight < 120 || seen.has(el) || el === pill) return false;
  if (!/auto|scroll/.test(getComputedStyle(el).overflowY)) return false;
  const r = el.getBoundingClientRect(); if (!r.width || r.top > innerHeight - 100 || r.bottom < 100) return false;
  const hit = under(r.left + r.width / 2, Math.min(r.bottom, innerHeight) - 24)[0]; return !!hit && el.contains(hit); });
const hide = () => { target = null; pill?.classList.remove("on"); };
// Picks the area that needs the pill (an open panel first, then the page) and places the pill at its bottom edge.
const scan = () => {
  const p = panels().filter(el => left(el) > 60).pop(), area = p || (!seen.has(root) && left(root) > 120 && root.scrollTop < 40 && !covered() ? root : null);
  if (!area) return hide();
  if (!pill) { pill = document.createElement("div"); pill.className = "nt-scroll-hint"; pill.setAttribute("aria-hidden", "true"); pill.innerHTML = "<span>More</span><i></i>"; document.body.append(pill); }
  const r = isRoot(area) ? {left: 0, width: innerWidth, bottom: innerHeight} : area.getBoundingClientRect(), x = r.left + r.width / 2, bottom = Math.min(r.bottom, innerHeight);
  pill.style.left = x + "px"; pill.style.bottom = (innerHeight - barTop(x, bottom, isRoot(area) ? document.body : area) + 10) + "px";
  if (target !== area) { target = area; start = isRoot(area) ? root.scrollTop : area.scrollTop; pill.classList.remove("on"); void pill.offsetWidth; }
  pill.classList.add("on");
};
const later = (ms = 350) => { clearTimeout(wait); wait = setTimeout(scan, ms); };
// Scrolling the area the pill points at retires it; any other scroll just moves things, so look again.
addEventListener("scroll", e => { const a = target, el = e.target === document ? root : e.target; if (a && (isRoot(a) ? isRoot(el) : el === a) && (isRoot(a) ? root.scrollTop : a.scrollTop) - start > 40) { seen.add(a); hide(); } later(); }, {capture: true, passive: true});
for (const ev of ["click", "keyup", "resize", "orientationchange"]) addEventListener(ev, () => later(ev === "click" ? 450 : 350), {passive: true});
later(300);
