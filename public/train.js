// The harbor train (home story): a short ride between the home town and Pip's harbor. The painted train rolls across the screen, the page
// fades to the painted harbor behind it, and the other town opens. With motion reduced, or no feel kit, it simply goes there.
// Joined here so the offline list leaves these big paintings online only, like the rest of the harbor (scripts/build-precache.py).
const VIEW = "/images/harbor/";
const CSS = `.nt-ride{position:fixed;inset:0;z-index:2147482600;overflow:hidden;background:#4fa8f0 url(${VIEW}backdrop-tall-day.webp) center bottom/cover;animation:nt-ride-in .35s ease-out both}@media (orientation:landscape){.nt-ride{background-image:url(${VIEW}backdrop-wide-day.webp)}}html.dark-mode .nt-ride{background-image:url(${VIEW}backdrop-tall-night.webp)}@media (orientation:landscape){html.dark-mode .nt-ride{background-image:url(${VIEW}backdrop-wide-night.webp)}}
.nt-ride img{position:absolute;left:0;top:88%;width:min(150vw,900px);transform:translate(100vw,-92%);filter:drop-shadow(0 14px 12px #1c264d66);animation:nt-ride-go 1.9s cubic-bezier(.35,.1,.6,1) both}
.nt-ride p{position:absolute;left:0;right:0;top:12%;margin:0;padding:0 20px;text-align:center;color:#fff;font:400 clamp(2rem,9vw,3.4rem)/1.05 'Lilita One',Outfit,system-ui,sans-serif;text-shadow:0 3px 0 #1b4a8a,0 8px 18px #0006}
@keyframes nt-ride-in{from{opacity:0}}@keyframes nt-ride-go{to{transform:translate(-110%,-92%)}}`;
export function ride(href, title) {
  const J = window.NTJuice; if (!J || J.reduced()) return location.assign(href); if (document.querySelector(".nt-ride")) return;
  const el = document.createElement("div"); el.className = "nt-ride"; el.setAttribute("role", "status"); el.innerHTML = `<style>${CSS}</style><p>${title}</p><img src="/images/town/festival/train.webp" alt="">`; document.body.append(el);
  J.play?.("shine"); setTimeout(() => location.assign(href), 1750);
}
// The Back button can bring the page back as it was left, with the ride still on it.
addEventListener("pageshow", e => { if (e.persisted) document.querySelector(".nt-ride")?.remove(); });
