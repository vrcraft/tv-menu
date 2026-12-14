// Connects the menu to Android.
//
// On the onn box, the app wrapper (built later) provides window.AndroidTV
// with launchApp / openUrl / openSettings. On the PC there is no Android,
// so a tile just reports what it *would* do.

window.TV = {
  onBox: typeof window.AndroidTV !== "undefined",

  // Runs a tile's action. Returns a message to show when previewing on the PC.
  run(tile) {
    if (this.onBox) {
      if (tile.app) AndroidTV.launchApp(tile.app);
      else if (tile.url) AndroidTV.openUrl(tile.url);
      else if (tile.settings) AndroidTV.openSettings();
      else if (tile.googleHome) return this.call("openGoogleHome");
      else if (tile.homeSetup) return this.call("openAccessibilitySettings");
      return null;
    }
    if (tile.app) return `Would open ${tile.label} (${tile.app})`;
    if (tile.url) return `Would open ${tile.url}`;
    if (tile.settings) return "Would open Settings";
    if (tile.googleHome) return "Would open Google TV's home screen";
    if (tile.homeSetup) return "Would open Settings > Accessibility";
    return `${tile.label} has no action yet`;
  },

  // Calls a newer app feature, or explains that the app needs updating.
  call(fn, ...args) {
    if (typeof AndroidTV[fn] !== "function") {
      return "Update the TV Menu app to use this (reinstall it with Downloader)";
    }
    AndroidTV[fn](...args);
    return null;
  },
};
