// A native link handles popup blocking, modifier keys, and browsers that open a new tab.
document.querySelector("#daily-open")?.addEventListener("click", event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
  const popup = window.open(event.currentTarget.href, "_blank", "popup,width=1100,height=900");
  if (popup) {
    popup.opener = null;
    event.preventDefault();
  }
});
