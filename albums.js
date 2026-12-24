// The 13 album covers. One is picked at random each time the menu opens and used as the
// background. Its colours are used for the title, borders and glow.
//
//   focus    which part of the square cover shows on the wide screen: 0 = top, 1 = bottom
//   accent / accent2   bright colours for the title, borders and glow
//   dark     colour used to darken the cover so the tiles stay readable
//   title    OPTIONAL title for the top of the menu (otherwise "<name> TV")

const ALBUMS = [
  { id: "please-please-me", name: "Please Please Me", focus: 0.42,
    accent: "#f3e823", accent2: "#ff4040", dark: "#1e1a16" },
  { id: "with-the-beatles", name: "With the Beatles", focus: 0.45,
    accent: "#f2f2f2", accent2: "#b0b0b0", dark: "#000000" },
  { id: "hard-days-night", name: "A Hard Day's Night", focus: 0.52,
    accent: "#8fbcff", accent2: "#ffffff", dark: "#0a1a38" },
  { id: "beatles-for-sale", name: "Beatles for Sale", focus: 0.42,
    accent: "#f0b45a", accent2: "#e07a3a", dark: "#0a0d0a" },
  { id: "help", name: "Help!", focus: 0.55,
    accent: "#4fb3ff", accent2: "#ff4848", dark: "#0b1e33" },
  { id: "rubber-soul", name: "Rubber Soul", focus: 0.18,
    accent: "#e8833a", accent2: "#c9d16a", dark: "#08130b" },
  { id: "revolver", name: "Revolver", focus: 0.33,
    accent: "#ffffff", accent2: "#9a9a9a", dark: "#0d0d0d" },
  { id: "sgt-pepper", name: "Sgt. Pepper", focus: 0.6,
    title: "Sgt. Pepper's Lonely Hearts TV",
    accent: "#ffd23f", accent2: "#ff4fa3", dark: "#2a0a3d" },
  { id: "magical-mystery-tour", name: "Magical Mystery Tour", focus: 0.52,
    accent: "#ffd23f", accent2: "#ff5a3c", dark: "#102a5c" },
  { id: "white-album", name: "The White Album", focus: 0.6,
    accent: "#f4f4f4", accent2: "#c8c8c8", dark: "#2a2a2a" },
  { id: "yellow-submarine", name: "Yellow Submarine", focus: 0.8,
    accent: "#ffd700", accent2: "#3ec1f0", dark: "#10324a" },
  { id: "abbey-road", name: "Abbey Road", focus: 0.6,
    accent: "#b3dbf1", accent2: "#9fd46a", dark: "#121a10" },
  { id: "let-it-be", name: "Let It Be", focus: 0.55,
    accent: "#ff5a4a", accent2: "#f0d0a0", dark: "#050505" },
];
