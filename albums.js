// Album "profiles". Each time the menu opens, one is picked at random (never the
// same one twice in a row). It plays an intro, then the menu uses that album's
// cover as its moving background and its colours for the borders, glow and title.
//
//   cover    the picture (made by tools/make_albums.py from your HQ covers)
//   focus    where the intro zooms into, as [across, down] from 0 to 1
//   accent / accent2   bright colours for the title, borders and glow
//   dark     colour used to darken the background so the tiles stay readable
//   title    the title shown at the top
//   intro    OPTIONAL video to play instead of the zoom, e.g. "albums/videos/revolver-intro.mp4"
//   loop     OPTIONAL looping video to use as the background instead of the still cover
//   band     true = show the cartoon Sgt. Pepper band along the bottom

const ALBUMS = [
  { id: "please-please-me", name: "Please Please Me", focus: [0.45, 0.42],
    accent: "#f3e823", accent2: "#ff4040", dark: "#1e1a16",
    special: "ppm" },   // own intro (zoom into Paul) + the four leaning in from the edges: ppm.js
  { id: "with-the-beatles", name: "With the Beatles", focus: [0.17, 0.45],
    accent: "#f2f2f2", accent2: "#b0b0b0", dark: "#000000",
    special: "wtb", plainBg: true },  // crop to the black, faces fly into place: wtb.js
  { id: "hard-days-night", name: "A Hard Day's Night", focus: [0.5, 0.52],
    accent: "#8fbcff", accent2: "#ffffff", dark: "#0a1a38",
    special: "ahdn" },  // slide-puzzle intro: ahdn.js
  { id: "beatles-for-sale", name: "Beatles for Sale", focus: [0.38, 0.42],
    accent: "#f0b45a", accent2: "#e07a3a", dark: "#0a0d0a",
    special: "bfs" },   // focus-pull intro + falling leaves: bfs.js
  { id: "help", name: "Help!", focus: [0.5, 0.55],
    accent: "#4fb3ff", accent2: "#ff4848", dark: "#0b1e33",
    special: "help" },  // they parachute down and stand on the bottom: help.js
  { id: "rubber-soul", name: "Rubber Soul", focus: [0.22, 0.18],
    accent: "#e8833a", accent2: "#c9d16a", dark: "#08130b",
    special: "rs" },    // rubber-stretch intro, the lettering floats on the menu: rs.js
  { id: "revolver", name: "Revolver", focus: [0.24, 0.33],
    accent: "#ffffff", accent2: "#9a9a9a", dark: "#0d0d0d",
    special: "rev" },   // the drawing draws itself, a record spins on the menu: rev.js
  { id: "sgt-pepper", name: "Sgt. Pepper", focus: [0.5, 0.6],
    title: "Sgt. Pepper's Lonely Hearts TV",
    accent: "#ffd23f", accent2: "#ff4fa3", dark: "#2a0a3d",
    special: "sgt" },   // the band marches in, the crowd pops up behind them: sgt.js
  { id: "magical-mystery-tour", name: "Magical Mystery Tour", focus: [0.5, 0.52],
    accent: "#ffd23f", accent2: "#ff5a3c", dark: "#102a5c",
    special: "mmt" },   // star -> BEATLES in stars -> rainbow title, twinkles on the menu: mmt.js
  { id: "white-album", name: "The White Album", focus: [0.63, 0.6],
    accent: "#f4f4f4", accent2: "#c8c8c8", dark: "#2a2a2a",
    special: "white" }, // typewriter title + counting serial number: white.js
  { id: "yellow-submarine", name: "Yellow Submarine", focus: [0.45, 0.8],
    accent: "#ffd700", accent2: "#3ec1f0", dark: "#10324a",
    special: "ys", plainBg: true },   // the big sub sweeps by, portholes fly off: ys.js
  { id: "abbey-road", name: "Abbey Road", focus: [0.43, 0.6],
    accent: "#b3dbf1", accent2: "#9fd46a", dark: "#121a10",
    special: "abbey", bg: "albums/abbey-road-empty.jpg" },   // they walk off and back in: abbey.js
  { id: "let-it-be", name: "Let It Be", focus: [0.5, 0.55],
    accent: "#ff5a4a", accent2: "#f0d0a0", dark: "#050505",
    special: "lib" },   // film strip intro, a strip scrolls along the bottom: lib.js
];
