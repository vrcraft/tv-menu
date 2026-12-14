// Picks a random album profile each time the menu opens, plays its intro
// (zoom into the cover, or a video if one is set), then shows the menu with that
// album's cover moving in the background. Album list and colours: albums.js.
// Loaded before app.js so the title and timings are ready when the menu is built.

(function () {
  const INTRO_MS = 4200;          // length of the zoom intro
  const stage = document.getElementById("stage");
  const root = document.documentElement;

  function pickAlbum() {
    // for testing: index.html?album=revolver always picks that album
    const forced = new URLSearchParams(location.search).get("album");
    const match = forced && ALBUMS.find(a => a.id === forced);
    if (match && !pickAlbum.used) { pickAlbum.used = true; return match; }
    let last = null;
    try { last = localStorage.getItem("lastAlbum"); } catch (e) {}
    const choices = ALBUMS.filter(a => a.id !== last);
    const album = choices[Math.floor(Math.random() * choices.length)];
    try { localStorage.setItem("lastAlbum", album.id); } catch (e) {}
    return album;
  }

  function coverOf(a) { return a.cover || `albums/${a.id}.jpg`; }

  // ---------- look: colours, title, background ----------
  function applyLook(a) {
    root.style.setProperty("--accent", a.accent);
    root.style.setProperty("--accent2", a.accent2);
    root.style.setProperty("--dark", a.dark);
    root.style.setProperty("--fx", a.focus[0] * 100 + "%");
    root.style.setProperty("--fy", a.focus[1] * 100 + "%");

    const title = a.title || `${a.name} TV`;
    MENU.title = title;
    const titleEl = document.getElementById("title");
    if (titleEl) titleEl.textContent = title;

    // emblem next to the title: the drum for Sgt. Pepper, otherwise the cover itself
    const emblem = document.getElementById("drum");
    emblem.src = a.id === "sgt-pepper" ? "img/drum.png" : coverOf(a);
    emblem.classList.toggle("cover", a.id !== "sgt-pepper");

    document.getElementById("band").hidden = !a.band;
    if (window.PPM) PPM.clear();                        // Please Please Me's leaning Beatles go away
    if (window.WTB) WTB.clear();                        // With the Beatles' faces go away
    if (window.BFS) BFS.clear();                        // Beatles for Sale's leaves stop
    if (window.HELP) HELP.clear();                      // Help!'s four go away
    Object.values(window.SPECIALS || {}).forEach(s => s.clear());   // the later albums (fab.js)

    const bg = document.getElementById("albumbg");
    bg.innerHTML = "";
    let media;
    if (a.loop) {
      media = document.createElement("video");
      Object.assign(media, { src: a.loop, autoplay: true, muted: true, loop: true, playsInline: true });
      media.classList.add("video");
    } else if (!a.plainBg) {
      media = document.createElement("img");
      media.src = a.bg || coverOf(a);                   // bg: a different picture behind the menu
      media.alt = "";
    }
    if (media) bg.appendChild(media);
  }

  // ---------- intro ----------
  let introDone = null;
  let introGen = 0;          // each intro gets a number; leftovers from an older one do nothing

  function playIntro(a) {
    const gen = ++introGen;
    const intro = document.getElementById("intro");
    if (introDone) introDone();                         // drop the previous intro's skip handler
    intro.innerHTML = "";
    intro.hidden = false;
    intro.className = "";
    intro.removeAttribute("style");
    let finished = false;
    let timer;

    function finish() {
      if (finished || gen !== introGen) return;
      finished = true;
      clearTimeout(timer);
      intro.classList.add("out");                       // fade to the menu
      stage.classList.remove("waiting");                // let the tiles slide in
      setTimeout(() => {
        if (gen !== introGen) return;                   // a newer intro has started: leave it alone
        intro.hidden = true;
        intro.innerHTML = "";
      }, 900);
      if (introDone) introDone();
    }

    let skipIntro = finish;

    const special = { ppm: window.PPM, wtb: window.WTB, ahdn: window.AHDN, bfs: window.BFS, help: window.HELP }[a.special]
                    || (window.SPECIALS || {})[a.special];
    if (special) {
      // Albums with their own intro: Please Please Me (ppm.js), With the Beatles (wtb.js),
      // A Hard Day's Night (ahdn.js), Beatles for Sale (bfs.js), Help! (help.js), and the
      // rest through SPECIALS: rs.js, rev.js, sgt.js, mmt.js, white.js, ys.js, abbey.js, lib.js
      const ctl = special.play(intro, {
        reveal() { if (gen === introGen) stage.classList.remove("waiting"); },
        done() {
          if (finished || gen !== introGen) return;
          finished = true;
          clearTimeout(timer);
          stage.classList.remove("waiting");
          intro.hidden = true;
          intro.innerHTML = "";
          intro.className = "";
          intro.removeAttribute("style");
          if (introDone) introDone();
        },
      });
      skipIntro = ctl.skip;
      timer = setTimeout(ctl.skip, 20000);              // never get stuck
    } else if (a.intro) {
      const v = document.createElement("video");
      Object.assign(v, { src: a.intro, autoplay: true, muted: true, playsInline: true });
      v.addEventListener("ended", finish);
      v.addEventListener("error", finish);
      intro.appendChild(v);
      timer = setTimeout(finish, 30000);                // never get stuck
    } else {
      const img = document.createElement("img");
      img.alt = "";
      img.style.transformOrigin = `${a.focus[0] * 100}% ${a.focus[1] * 100}%`;
      intro.appendChild(img);
      // Start the zoom only once the cover is loaded, so it never plays on a blank screen.
      timer = setTimeout(finish, 8000);                 // cover too slow to load: skip the intro
      let started = false;
      const go = () => {
        if (started || finished || gen !== introGen) return;
        started = true;
        clearTimeout(timer);
        intro.classList.add("zoom");
        timer = setTimeout(finish, INTRO_MS - 900);     // fade starts as the zoom ends
      };
      img.addEventListener("load", () => (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(go));
      img.addEventListener("error", finish);
      img.src = coverOf(a);
    }

    // any remote button skips the intro (and doesn't also move the menu)
    function skip(e) {
      e.preventDefault();
      e.stopImmediatePropagation();
      skipIntro();
    }
    window.addEventListener("keydown", skip, true);
    introDone = () => window.removeEventListener("keydown", skip, true);
  }

  let current = null;

  function start(a) {
    current = a;
    stage.classList.add("waiting");                     // tiles hold still until the intro ends
    applyLook(a);
    playIntro(a);
  }

  // The "Next album" tile: steps through the albums in release order (the order in
  // albums.js), wrapping from Let It Be back to Please Please Me. Opening the menu
  // still picks a random one.
  function shuffle() {
    if (window.Menu && Menu.resetTiles) Menu.resetTiles();
    const i = ALBUMS.indexOf(current);
    const next = ALBUMS[(i + 1) % ALBUMS.length];
    try { localStorage.setItem("lastAlbum", next.id); } catch (e) {}
    start(next);
  }

  window.Profile = { shuffle };
  start(pickAlbum());
})();
