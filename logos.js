// Tile artwork: a background and a drawn logo for each tile.
// Looked up by the tile's app package name, or by its special action
// (settings / googleHome / appList). Tiles not listed here just show their name.
// textLogo: true hides the name under the logo (the logo already says it).
// These are simple drawn stand-ins in each app's colors, not the official logos.

const LOGOS = {
  "com.google.android.youtube.tv": {
    bg: "linear-gradient(145deg, #ffffff, #e9e9e9)",
    dark: true,
    svg: `<svg viewBox="0 0 120 84"><rect x="4" y="6" width="112" height="72" rx="20" fill="#ff0000"/>
          <path d="M48 26 L82 42 L48 58 Z" fill="#fff"/></svg>`,
  },
  "com.netflix.ninja": {
    textLogo: true,   // the logo already spells the name, so the label is hidden
    bg: "linear-gradient(145deg, #1a1a1a, #000)",
    svg: `<svg viewBox="0 0 240 70"><text x="120" y="58" text-anchor="middle"
           font-size="72"
          letter-spacing="3" fill="#e50914">NETFLIX</text></svg>`,
  },
  "com.disney.disneyplus": {
    textLogo: true,   // the logo already spells the name, so the label is hidden
    bg: "radial-gradient(circle at 50% 120%, #1f6ff2, #0b1d4f 70%)",
    svg: `<svg viewBox="0 0 240 110"><path d="M30 78 Q120 0 214 66" stroke="#9fe3ff" stroke-width="4"
          fill="none" stroke-linecap="round"/><text x="120" y="96" text-anchor="middle"
           font-size="50" fill="#fff">Disney+</text></svg>`,
  },
  "com.amazon.amazonvideo.livingroom": {
    textLogo: true,   // the logo already spells the name, so the label is hidden
    bg: "linear-gradient(145deg, #1c9fe0, #0b3a66)",
    svg: `<svg viewBox="0 0 240 100"><text x="120" y="44" text-anchor="middle"
           font-size="44" fill="#fff">prime</text>
          <text x="120" y="80" text-anchor="middle" 
          font-size="30" fill="#fff">video</text>
          <path d="M70 88 Q120 104 170 86" stroke="#fff" stroke-width="5" fill="none"
          stroke-linecap="round"/></svg>`,
  },
  "com.wbd.stream": {
    textLogo: true,   // the logo already spells the name, so the label is hidden
    bg: "linear-gradient(135deg, #0031e8, #5c00f2 60%, #a000ff)",
    svg: `<svg viewBox="0 0 200 80"><text x="100" y="64" text-anchor="middle"
           font-size="78" fill="#fff">max</text></svg>`,
  },
  "com.spotify.tv.android": {
    bg: "linear-gradient(145deg, #1b1b1b, #000)",
    svg: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#1ed760"/>
          <g stroke="#000" fill="none" stroke-linecap="round">
          <path d="M24 38 Q52 28 78 42" stroke-width="8"/>
          <path d="M28 54 Q52 46 72 57" stroke-width="7"/>
          <path d="M31 68 Q51 62 67 71" stroke-width="6"/></g></svg>`,
  },
  settings: {
    bg: "linear-gradient(145deg, #ff8a00, #e52e71)",
    svg: `<svg viewBox="0 0 100 100"><g fill="#fff"><circle cx="50" cy="50" r="26"/>
          ${[0, 45, 90, 135, 180, 225, 270, 315].map(a =>
            `<rect x="43" y="10" width="14" height="22" rx="3" transform="rotate(${a} 50 50)"/>`).join("")}
          </g><circle cx="50" cy="50" r="11" fill="#e85a3f"/></svg>`,
  },
  googleHome: {
    bg: "linear-gradient(145deg, #00b4a0, #2d6cdf)",
    svg: `<svg viewBox="0 0 100 100"><path d="M14 50 L50 18 L86 50" stroke="#fff" stroke-width="9"
          fill="none" stroke-linejoin="round" stroke-linecap="round"/>
          <path d="M26 46 V84 H74 V46" fill="#fff"/><rect x="43" y="60" width="14" height="24" fill="#1f8fbf"/></svg>`,
  },
  appList: {
    bg: "linear-gradient(145deg, #8e2de2, #4a00e0)",
    svg: `<svg viewBox="0 0 100 100"><g fill="#fff">
          ${[0, 1, 2].map(r => [0, 1, 2].map(c =>
            `<rect x="${16 + c * 25}" y="${16 + r * 25}" width="18" height="18" rx="5"/>`).join("")).join("")}
          </g></svg>`,
  },
  peely: {
    bg: "linear-gradient(145deg, #c8102e, #5a0612)",
    svg: `<svg viewBox="0 0 100 100">
          <rect x="47" y="0" width="6" height="26" fill="#cfd3da"/>
          <path d="M30 26 h40 v10 q0 6 -6 6 h-28 q-6 0 -6 -6z" fill="#fff" stroke="#222" stroke-width="2"/>
          <path d="M34 42 q-4 10 2 16 M66 42 q4 10 -2 16" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>
          <rect x="30" y="60" width="40" height="30" rx="3" fill="#2a9d4b"/>
          <rect x="47" y="60" width="6" height="30" fill="#ffd60a"/>
          <rect x="30" y="70" width="40" height="5" fill="#ffd60a"/>
          <path d="M50 60 q-12 -10 -6 -14 q6 -2 6 14 q0 -16 6 -14 q6 4 -6 14z" fill="#ffd60a"/></svg>`,
  },
  myPc: {
    bg: "linear-gradient(145deg, #2b6cff, #0b1440)",
    svg: `<svg viewBox="0 0 120 100"><rect x="8" y="8" width="104" height="66" rx="7" fill="#fff"/>
          <rect x="16" y="16" width="88" height="50" rx="2" fill="#17306f"/>
          <path d="M52 29 L74 41 L52 53 Z" fill="#fff"/>
          <path d="M50 74 h20 l4 14 h-28 z" fill="#fff"/><rect x="36" y="87" width="48" height="7" rx="3.5" fill="#fff"/></svg>`,
  },
  refresh: {
    bg: "linear-gradient(145deg, #35b44a, #0c6b5c)",
    svg: `<svg viewBox="0 0 100 100"><path d="M78 33 A34 34 0 1 0 84 54" fill="none" stroke="#fff"
          stroke-width="10" stroke-linecap="round"/><path d="M86 14 V40 H60 Z" fill="#fff"/></svg>`,
  },
  shuffle: {
    bg: "linear-gradient(145deg, #ff4fa3, #ffb03a)",
    svg: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="#111"/>
          <circle cx="50" cy="50" r="31" fill="none" stroke="#333" stroke-width="2"/>
          <circle cx="50" cy="50" r="23" fill="none" stroke="#333" stroke-width="2"/>
          <circle cx="50" cy="50" r="14" fill="#fff"/><circle cx="50" cy="50" r="3" fill="#111"/></svg>`,
  },
};

function logoFor(tile) {
  if (tile.app && LOGOS[tile.app]) return LOGOS[tile.app];
  if (tile.logo && LOGOS[tile.logo]) return LOGOS[tile.logo];
  for (const key of ["settings", "googleHome", "appList", "shuffle", "myPc", "refresh"]) if (tile[key]) return LOGOS[key];
  return null;
}
