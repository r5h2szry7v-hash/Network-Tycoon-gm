/* Save keeper for the Android app (the website never loads this file). Android can wipe a WebView's localStorage, so
   inside the app every localStorage write and remove is mirrored into Capacitor Preferences (the app's own native
   storage), and when the page finds localStorage wiped it copies the saves back before any game script runs. Save
   formats are unchanged: the same keys and the same strings, just kept in two places.
   - A marker key (nt-app-storage-ready) says localStorage is intact. If it's missing (first launch, or a wipe), this
     script stops the page from loading further, restores from Preferences, sets the marker and reloads, so no game
     ever starts on empty storage and overwrites a good save.
   - Tests switch it on with window.NTAppTest and pass a stand-in for Preferences as window.NTAppPrefs. */
(() => {
  const C = window.Capacitor, native = !!C?.isNativePlatform?.();
  if (!native && !window.NTAppTest) return;
  const P = window.NTAppPrefs || C.Plugins?.Preferences || C.registerPlugin("Preferences");
  const MARK = "nt-app-storage-ready";
  let ls;
  try { ls = window.localStorage; ls.getItem(MARK); } catch { return; }
  const S = Storage.prototype, get = S.getItem, set = S.setItem, remove = S.removeItem, clear = S.clear, key = S.key;
  const later = promise => { promise?.catch?.(error => console.warn("App save mirror:", error)); };
  const ready = () => get.call(ls, MARK) === "1";
  const keys = () => { const out = []; for (let i = 0; i < ls.length; i++) { const k = key.call(ls, i); if (k !== null && k !== MARK) out.push(k); } return out; };

  // Mirror every write. Each Preferences call is queued natively in order, so the last write wins, as in localStorage.
  S.setItem = function (k, v) { set.call(this, k, v); if (this === ls && String(k) !== MARK && ready()) later(P.set({key: String(k), value: String(v)})); };
  S.removeItem = function (k) { remove.call(this, k); if (this === ls && String(k) !== MARK && ready()) later(P.remove({key: String(k)})); };
  S.clear = function () { clear.call(this); if (this === ls) { set.call(ls, MARK, "1"); later(P.clear()); } };
  if (window.NTAppTest) window.NTAppStorage = {wipe: () => clear.call(ls)};
  if (ready()) { try { sessionStorage.removeItem("nt-app-restore-tries"); } catch {} return; }

  // localStorage was wiped (or this is the first launch): stop here, restore, then load the page again.
  const tries = Number(sessionStorage.getItem("nt-app-restore-tries") || 0);
  if (tries > 2) { set.call(ls, MARK, "1"); return; } // never loop: play on with what there is
  sessionStorage.setItem("nt-app-restore-tries", String(tries + 1));
  window.NTAppRestoring = true;
  document.documentElement.style.background = "#123C8C"; // the launch screen's blue, so the moment before the reload doesn't flash white
  window.stop();
  (async () => {
    try {
      const saved = (await P.keys()).keys || [];
      for (const k of saved) {
        if (k === MARK || get.call(ls, k) !== null) continue; // a value still in localStorage is the newest one
        const {value} = await P.get({key: k});
        if (value !== null && value !== undefined) set.call(ls, k, value);
      }
      // Anything in localStorage that Preferences doesn't have yet (saves from before the bridge) is mirrored now.
      const have = new Set(saved);
      for (const k of keys()) if (!have.has(k)) await P.set({key: k, value: get.call(ls, k)});
    } catch (error) {
      console.warn("App save restore:", error);
    }
    set.call(ls, MARK, "1");
    location.reload();
  })();
})();
