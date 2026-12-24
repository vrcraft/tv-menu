// Picks a random Beatles album each time the menu opens. Its cover is the background,
// and its colours are used for the title, borders and glow. Album list: albums.js.
//
// The intro video (beatlestvintro.mp4) is played by the TV app itself when the TV turns
// on, from a copy stored on the box. On the PC this file plays it from media/, which is
// never uploaded. index.html?nointro skips it, ?album=revolver picks an album.
// Loaded before app.js so the title is ready when the menu is built.

(function () {
  const stage = document.getElementById("stage");
  const root = document.documentElement;
  const params = new URLSearchParams(location.search);
  let current = null;

  function pickAlbum() {
    const forced = ALBUMS.find(a => a.id === params.get("album"));
    if (forced) return forced;
    let last = null;
    try { last = localStorage.getItem("lastAlbum"); } catch (e) {}
    const choices = ALBUMS.filter(a => a.id !== last);   // never the same one twice in a row
    return choices[Math.floor(Math.random() * choices.length)];
  }

  function show(a) {
    current = a;
    try { localStorage.setItem("lastAlbum", a.id); } catch (e) {}
    const cover = `albums/${a.id}.jpg`;
    root.style.setProperty("--accent", a.accent);
    root.style.setProperty("--accent2", a.accent2);
    root.style.setProperty("--dark", a.dark);

    MENU.title = a.title || `${a.name} TV`;
    document.getElementById("title").textContent = MENU.title;
    document.getElementById("emblem").src = cover;

    const bg = document.getElementById("albumbg");
    bg.src = cover;
    bg.style.objectPosition = `50% ${a.focus * 100}%`;
  }

  // The "Next album" tile: steps through the covers in release order.
  function next() {
    show(ALBUMS[(ALBUMS.indexOf(current) + 1) % ALBUMS.length]);
  }

  // ---------- intro video (PC preview only) ----------
  function playIntro() {
    const intro = document.getElementById("intro");
    const video = document.createElement("video");
    let finished = false;
    stage.classList.add("waiting");                      // tiles hold still until it ends
    intro.hidden = false;
    intro.appendChild(video);

    function finish() {
      if (finished) return;
      finished = true;
      removeEventListener("keydown", press, true);
      removeEventListener("pointerdown", press, true);
      video.pause();
      intro.remove();
      stage.classList.remove("waiting");
    }
    // Any button skips it. If the browser only allowed it muted, the first press turns
    // the sound on instead.
    function press(e) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (video.muted) { video.muted = false; video.currentTime = 0; return; }
      finish();
    }
    addEventListener("keydown", press, true);
    addEventListener("pointerdown", press, true);
    video.addEventListener("ended", finish);
    video.addEventListener("error", finish);             // no copy here: straight to the menu
    video.playsInline = true;
    video.src = "media/beatlestvintro.mp4";
    video.play().catch(err => {
      if (err.name !== "NotAllowedError") return finish();
      video.muted = true;
      video.play().catch(finish);
    });
  }

  window.Profile = { next };
  show(pickAlbum());
  if (!window.AndroidTV && !params.has("nointro")) playIntro();
})();
