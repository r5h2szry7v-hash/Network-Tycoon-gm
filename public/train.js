// The train (home story): a short ride between the places of the story. The painted train rolls across the screen, the page fades to the
// painted view of where it is going, and that place opens. With motion reduced, or no feel kit, it simply goes there.
//   ride(href, title, to)   the ride (to: "town", "harbor" or "mountain")
//   choose(button, stops)   a small picture map of the other places, once there are two or more: stops [{place, name, href, now}]
// Joined here so the offline list leaves these big paintings online only (scripts/build-precache.py).
const VIEW = {town: "/images/town/", harbor: "/images/harbor/", mountain: "/images/mountain/"};
const isDark = () => document.documentElement.classList.contains("dark-mode"), view = (to, shape) => `url(${VIEW[to] || VIEW.harbor}backdrop-${shape}-${isDark() ? "night" : "day"}.webp)`;
const CSS = `.nt-ride{position:fixed;inset:0;z-index:2147482600;overflow:hidden;background:#4fa8f0 var(--tall) center bottom/cover;animation:nt-ride-in .35s ease-out both}@media (orientation:landscape){.nt-ride{background-image:var(--wide)}}
.nt-ride img{position:absolute;left:0;top:88%;width:min(150vw,900px);transform:translate(100vw,-92%);filter:drop-shadow(0 14px 12px #1c264d66);animation:nt-ride-go 1.9s cubic-bezier(.35,.1,.6,1) both}
.nt-ride p{position:absolute;left:0;right:0;top:12%;margin:0;padding:0 20px;text-align:center;color:#fff;font:400 clamp(2rem,9vw,3.4rem)/1.05 'Lilita One',Outfit,system-ui,sans-serif;text-shadow:0 3px 0 #1b4a8a,0 8px 18px #0006}
@keyframes nt-ride-in{from{opacity:0}}@keyframes nt-ride-go{to{transform:translate(-110%,-92%)}}`;
export function ride(href, title, to) {
  const J = window.NTJuice; if (!J || J.reduced()) return location.assign(href); if (document.querySelector(".nt-ride")) return;
  const el = document.createElement("div"); el.className = "nt-ride"; el.setAttribute("role", "status"); el.style.setProperty("--tall", view(to, "tall")); el.style.setProperty("--wide", view(to, "wide")); el.innerHTML = `<style>${CSS}</style><p>${title}</p><img src="/images/town/festival/train.webp" alt="">`; document.body.append(el);
  J.play?.("shine"); setTimeout(() => location.assign(href), 1750);
}
const MAP = `.nt-stops{width:min(92vw,440px);max-height:88vh;overflow:auto;box-sizing:border-box;padding:20px;border:4px solid #fff;border-radius:30px;background:linear-gradient(180deg,#fffdf6,#ffeccb);box-shadow:inset 0 -6px 0 #e8b86a,0 18px 44px #000a;color:#4a2c0c;font-family:'DM Sans',system-ui,sans-serif;text-align:center}.nt-stops::backdrop{background:#0a0f2bb8}
.nt-stops h2{margin:0 0 14px;font:400 1.9rem/1.05 'Lilita One',Outfit,system-ui,sans-serif}.nt-stops a{position:relative;display:block;height:132px;margin:0 0 14px;border:4px solid #fff;border-radius:22px;background:var(--v) 50% 62%/cover;box-shadow:0 5px 0 #d8a45a,0 10px 18px #2a1a0a33;text-decoration:none}.nt-stops a:focus-visible{outline:4px solid #2a72d8;outline-offset:3px}.nt-stops a span{position:absolute;left:10px;bottom:10px;padding:6px 14px 8px;border-radius:14px;background:#1b2f6bd9;color:#fff;font:400 1.25rem/1 'Lilita One',Outfit,system-ui,sans-serif}.nt-stops a i{position:absolute;right:10px;top:10px;padding:5px 11px 6px;border-radius:99px;background:#ffd23a;color:#4a2c0c;font:800 .8rem/1 'DM Sans',system-ui,sans-serif}
.nt-stops .nt-candy{min-height:50px}html.dark-mode .nt-stops{border-color:#ffffff59;background:linear-gradient(180deg,#3d3656,#29233a);box-shadow:inset 0 -6px 0 #15111f,0 18px 44px #000c;color:#fff1da}html.dark-mode .nt-stops a{border-color:#ffffff8c;box-shadow:0 5px 0 #15111f}`;
export function choose(button, stops) {
  if (document.querySelector(".nt-stops")) return; const d = document.createElement("dialog"); d.className = "nt-stops"; d.setAttribute("aria-labelledby", "nt-stops-title");
  d.innerHTML = `<style>${MAP}</style><h2 id="nt-stops-title">Where to?</h2>${stops.map(s => `<a href="${s.href}" data-place="${s.place}" style="--v:${view(s.place, "wide")}"><span>${s.name}</span>${s.now ? "<i>The story</i>" : ""}</a>`).join("")}<button class="nt-candy cream" type="button">Stay here</button>`;
  d.addEventListener("click", e => { const a = e.target.closest("a"); if (e.target === d || e.target.closest("button")) return d.close(); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); const s = stops.find(s => s.place === a.dataset.place); d.close(); ride(s.href, "To " + s.name.replace(/^The/, "the") + "!", s.place); });
  d.addEventListener("close", () => { d.remove(); button.focus({preventScroll: true}); }); document.body.append(d); d.showModal(); window.NTJuice?.play?.("flip");
}
// The Back button can bring the page back as it was left, with the ride still on it.
addEventListener("pageshow", e => { if (e.persisted) document.querySelector(".nt-ride")?.remove(); });
