/* The app's stand-in for /cloud-save.js (npm run build:app copies it over the site's file in www/ only). "Save across
   devices" signs in with Google or an email link, and neither works inside an Android WebView, so the app keeps saves
   on the phone (storage-bridge.js) and shows no cloud button. Same exports as the site's module, doing nothing. */
function startCloudSync() { return Promise.resolve(); }
function registerCloudSaveGame() {}
export { startCloudSync, registerCloudSaveGame };
