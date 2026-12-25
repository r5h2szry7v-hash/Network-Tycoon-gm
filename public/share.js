/* "Share" buttons for the game picker and every game.
   Any element with data-nt-share opens the phone's share sheet (Web Share API) with this page's title,
   pitch and link; where sharing isn't available it copies the link instead.
   Every tap is counted as share_click; native shares are counted by analytics.js; copied links are counted here as
   share (method: copy). Shared links carry utm_source=share, utm_medium=player and utm_campaign=<game>.
   Loaded on game pages (kept in step by scripts/sync-page-includes.py) and on the picker directly. */
(() => {
  if (window.ntShare) return;
  const meta = name => document.querySelector(`meta[property="${name}"]`)?.content || "";

  const shareUrl = () => {
    const canonical = document.querySelector('link[rel="canonical"]')?.href;
    const slug = location.pathname.split("/").filter(Boolean)[0];
    const url = new URL(canonical || location.origin + (slug && slug !== "privacy" && slug !== "feedback" ? "/" + slug + "/" : "/"));
    url.searchParams.set("utm_source", "share");
    url.searchParams.set("utm_medium", "player");
    url.searchParams.set("utm_campaign", slug && slug !== "privacy" && slug !== "feedback" ? slug : "home");
    return url.toString();
  };

  let toastTimer = 0, shareKind = "";
  window.ntShareKind = () => shareKind; // read by analytics.js to tag a native share
  const toast = message => {
    let node = document.getElementById("nt-share-toast");
    if (!node) {
      node = document.createElement("div");
      node.id = "nt-share-toast";
      node.setAttribute("role", "status");
      node.setAttribute("aria-live", "polite");
      document.body.append(node);
    }
    node.textContent = message;
    node.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => node.classList.remove("show"), 2400);
  };

  const copy = async url => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const field = document.createElement("textarea");
      field.value = url;
      field.setAttribute("readonly", "");
      field.style.cssText = "position:fixed;opacity:0;top:0;left:0";
      document.body.append(field);
      field.select();
      const ok = document.execCommand?.("copy");
      field.remove();
      if (!ok) { window.prompt("Copy this link to share:", url); return false; }
    }
    return true;
  };

  // `custom` (optional) replaces the pitch, e.g. a win: "I just cleared level 3 in Match Garden!"; `kind` tags the share;
  // `extra` adds to the link, e.g. "m=..." for a machine built in Tinker Factory.
  const share = async (custom, kind, extra) => {
    const link = new URL(shareUrl());
    for (const [key, value] of new URLSearchParams(extra || "")) link.searchParams.set(key, value);
    const url = link.toString();
    const title = meta("og:title") || document.title;
    const text = custom || meta("og:description") || "Free puzzle games you play in your browser.";
    shareKind = kind || "";
    window.ntTrack?.("share_click", { kind: shareKind || "page" });
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch (error) {
        if (error?.name === "AbortError") return; // the player closed the share sheet
      }
    }
    if (await copy(url)) {
      toast("Link copied! Send it to a friend.");
      window.ntTrack?.("share", shareKind ? { method: "copy", kind: shareKind } : { method: "copy" });
    }
  };
  window.ntShare = share;

  const style = document.createElement("style");
  style.textContent = "#nt-share-toast{position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));z-index:2147483000;" +
    "transform:translate(-50%,16px);max-width:min(90vw,360px);padding:12px 18px;border-radius:999px;background:#102b3a;color:#fff;" +
    "font:700 15px/1.3 'DM Sans',system-ui,sans-serif;text-align:center;box-shadow:0 10px 30px #0006;opacity:0;pointer-events:none;" +
    "transition:opacity .2s,transform .2s}#nt-share-toast.show{opacity:1;transform:translate(-50%,0)}" +
    "html[data-portfolio-motion=reduce] #nt-share-toast{transition:none}";
  document.head.append(style);

  document.addEventListener("click", event => {
    const trigger = event.target.closest?.("[data-nt-share]");
    if (!trigger) return;
    event.preventDefault();
    share(trigger.dataset.ntShareText, trigger.dataset.ntShareKind, trigger.dataset.ntShareExtra);
  });
})();
