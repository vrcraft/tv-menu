// What's on the menu. Add, remove or reorder rows and tiles here.
//
// Each tile has a label and ONE action:
//   app: "package.name"   opens an installed Android app
//   url: "https://..."    opens a web page in the box's browser
//   settings: true        opens the Android TV settings
//   shuffle: true         switches to the next album in release order (plays its intro)
//   appList: true         shows every installed app and its package name
//   googleHome: true      opens Google TV's own home screen (Home goes back to
//                         this menu once you open another app)
//   homeSetup: true       opens Settings > Accessibility to turn on the Home
//                         button helper ("TV Menu Home button")
//   myPc: true            shows the PC's screen through Moonlight (Home comes back here)
//   refresh: true         loads the newest menu (use this instead of Force stop, which
//                         makes Android switch the Home button helper off)
//   update: true          downloads and installs the newest TV Menu app
//   page: "folder/index.html"  opens a page that lives next to the menu (Back returns here)
//   logo: "name"          uses that drawing from logos.js
//
// The app package names are the usual Google TV ones. They get checked
// against what's really installed once the onn box is here.

window.MENU = {
  title: "The Beatles TV",   // each album in albums.js sets its own title

  rows: [
    {
      title: "Apps",
      tiles: [
        { label: "Peely Claw",  page: "peely/index.html", logo: "peely" },
        { label: "My PC",       myPc: true },
        { label: "YouTube",     app: "com.google.android.youtube.tv" },
        { label: "Netflix",     app: "com.netflix.ninja" },
        { label: "Disney+",     app: "com.disney.disneyplus" },
        { label: "Prime Video", app: "com.amazon.amazonvideo.livingroom" },
        { label: "Max",         app: "com.wbd.stream" },
        { label: "Spotify",     app: "com.spotify.tv.android" },
      ],
    },
    {
      title: "System",
      tiles: [
        { label: "Settings",          settings: true },
        { label: "Google TV Home",    googleHome: true },
        { label: "Installed apps",    appList: true },
        { label: "Next album",        shuffle: true },
        { label: "Refresh menu",      refresh: true },
        // Home button setup / Update app tiles removed: the Home helper is set up
        // over the cable (adb), and app updates go over the cable too. See README notes.
      ],
    },
  ],
};
