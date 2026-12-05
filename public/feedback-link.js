/* Adds a "Send feedback" link beside each game's link back to the game picker,
   reusing that link's own styling. Every game page loads it (kept in step by scripts/sync-page-includes.py). */
(() => {
  const game = location.pathname.split("/").filter(Boolean)[0] || "home";
  const href = "/feedback/?game=" + encodeURIComponent(game);
  const backToPicker = /^(?:←\s*)?(?:⌂\s*)?(?:all games(?: menu)?|games|game selector)$/i;

  const addBeside = link => {
    if (link.dataset.feedbackAdded || link.closest(".portfolio-shell, dialog, [role=dialog]")) return;
    const text = link.textContent.replace(/\s+/g, " ").trim();
    if (!backToPicker.test(text)) return;
    link.dataset.feedbackAdded = "true";
    const feedback = link.cloneNode(false);
    feedback.removeAttribute("id");
    feedback.dataset.feedbackAdded = "true";
    feedback.href = href;
    feedback.textContent = "Send feedback";
    feedback.setAttribute("aria-label", "Send feedback about this game");
    feedback.classList.add("nt-feedback-link");
    const share = link.cloneNode(false);
    share.removeAttribute("id");
    share.dataset.feedbackAdded = "true";
    share.dataset.ntShare = "";
    share.href = location.pathname;
    share.textContent = "Share";
    share.setAttribute("role", "button");
    share.setAttribute("aria-label", "Share this game");
    share.classList.add("nt-share-link");
    link.after(feedback, share);
  };

  const style = document.createElement("style");
  style.textContent = ".nt-feedback-link,.nt-share-link{white-space:nowrap}.cross-game-links,.setup-nav{flex-wrap:wrap}";
  document.head.append(style);

  const scan = root => root.querySelectorAll('a[href="/"]').forEach(addBeside);
  scan(document);
  // Some games draw their menus after load; watch briefly for new links.
  const observer = new MutationObserver(() => scan(document));
  observer.observe(document.body, { childList: true, subtree: true });
  setTimeout(() => observer.disconnect(), 15000);
})();
