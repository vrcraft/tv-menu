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
      else if (tile.myPc) return this.myPc();
      else if (tile.refresh) { AndroidTV.reload(); return "Getting the newest menu..."; }
      else if (tile.homeSetup) return this.call("openAccessibilitySettings");
      else if (tile.update) return this.call("selfUpdate");
      return null;
    }
    if (tile.app) return `Would open ${tile.label} (${tile.app})`;
    if (tile.url) return `Would open ${tile.url}`;
    if (tile.settings) return "Would open Settings";
    if (tile.googleHome) return "Would open Google TV's home screen";
    if (tile.myPc) return "Would show this PC's screen (Moonlight)";
    if (tile.refresh) { location.reload(); return null; }
    if (tile.homeSetup) return "Would open Settings > Accessibility";
    if (tile.update) return "Would download and install the newest TV Menu app";
    return `${tile.label} has no action yet`;
  },

  // Goes straight to the PC's desktop. Older versions of the app can't do that,
  // so they open Moonlight's list of PCs instead.
  myPc() {
    if (typeof AndroidTV.openPc === "function") return AndroidTV.openPc() || null;
    AndroidTV.launchApp("com.limelight");
    return null;
  },

  // Calls a newer app feature, or explains that the app needs updating.
  call(fn, ...args) {
    if (typeof AndroidTV[fn] !== "function") {
      return "Update the TV Menu app to use this (reinstall it with Downloader)";
    }
    const result = AndroidTV[fn](...args);
    return typeof result === "string" && result ? result : null;
  },
};
