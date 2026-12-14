// Beatles for Sale special.
//
// Intro: a camera focus pull. The cover starts completely blurry (like the
// out-of-focus leaves on it), the focus hunts back and forth, snaps sharp on
// their faces, then the cover grows into the menu's drifting background.
//
// Menu: small autumn leaves keep drifting down in front of everything.

(function () {
  const W = 1920, H = 1080;
  const BG_SIZE = 2000;                                 // the menu background cover is 2000px (style.css #albumbg img)
  const LEAVES = 16;
  const COLOURS = ["#c8641e", "#e08a2c", "#a8471a", "#d9a441", "#8a3b14", "#e9b65a"];

  const layer = document.getElementById("leaves");
  let timers = [], anims = [], skipNow = null;
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const track = a => (anims.push(a), a);

  function clear() {
    timers.forEach(clearTimeout); timers = [];
    anims.forEach(a => { try { a.cancel(); } catch (e) {} }); anims = [];
    skipNow = null;
    layer.hidden = true;
    layer.innerHTML = "";
  }

  // ---------- falling leaves ----------
  const LEAF = '<svg viewBox="0 0 40 60"><path d="M20 2 C34 14 38 34 20 58 C2 34 6 14 20 2 Z" fill="currentColor"/>' +
               '<path d="M20 6 L20 56" stroke="rgba(0,0,0,.35)" stroke-width="2" fill="none"/></svg>';
  function startLeaves() {
    if (!layer.hidden && layer.childElementCount) return;   // already falling
    layer.hidden = false;
    for (let i = 0; i < LEAVES; i++) {
      const fall = document.createElement("div");
      fall.className = "leaf";
      const size = 16 + Math.random() * 18;
      const dur = 11 + Math.random() * 10;
      fall.style.left = Math.random() * W + "px";
      fall.style.animationDuration = dur + "s";
      fall.style.animationDelay = -Math.random() * dur + "s";   // already mid-fall when the menu appears
      const sway = document.createElement("div");
      sway.className = "leaf-sway";
      sway.style.animationDuration = 2.5 + Math.random() * 2.5 + "s";
      sway.style.animationDelay = -Math.random() * 4 + "s";
      sway.style.width = size + "px";
      sway.style.color = COLOURS[i % COLOURS.length];
      sway.innerHTML = LEAF;
      fall.appendChild(sway);
      layer.appendChild(fall);
    }
  }

  // ---------- the intro ----------
  function play(intro, cb) {
    clear();
    let done = false;
    const end = () => {
      if (done) return;
      done = true;
      timers.forEach(clearTimeout); timers = [];
      anims.forEach(a => { try { a.cancel(); } catch (e) {} }); anims = [];
      skipNow = null;
      startLeaves();
      cb.done();
    };
    skipNow = end;

    intro.classList.add("bfs");
    const cover = document.createElement("img");
    cover.className = "bfs-cover";
    cover.src = "albums/beatles-for-sale.jpg";
    cover.alt = "";
    cover.style.opacity = "0";
    intro.appendChild(cover);

    const look = (s, blur, op = 1) => ({ transform: `translate(-50%, -50%) scale(${s})`,
                                         filter: `blur(${blur}px)`, opacity: op });
    later(end, 9000);                                   // cover too slow to load: skip to the menu
    const go = () => {
      if (done) return;
      timers.forEach(clearTimeout); timers = [];
      // focus hunts: blurry -> nearly -> blurry again -> snaps sharp
      track(cover.animate([
        { ...look(1.12, 34, 0), offset: 0 },
        { ...look(1.12, 34, 1), offset: 0.12 },
        { ...look(1.09, 12, 1), offset: 0.38, easing: "ease-in-out" },
        { ...look(1.10, 22, 1), offset: 0.55, easing: "ease-in" },
        { ...look(1.02, 3, 1), offset: 0.78, easing: "cubic-bezier(.2,1.6,.4,1)" },
        { ...look(1.0, 0, 1), offset: 1 },
      ], { duration: 2600, fill: "forwards" }));
      // hold sharp, then grow into the menu's background cover and fade into it
      const t = 2600 + 700, blend = 1400, ease = "cubic-bezier(.45,0,.3,1)";
      track(cover.animate([look(1, 0, 1), look(BG_SIZE / 1080, 2, 0)],
                          { duration: blend, delay: t, easing: ease, fill: "forwards" }));
      track(intro.animate([{ backgroundColor: "rgba(0,0,0,1)" }, { backgroundColor: "rgba(0,0,0,0)" }],
                          { duration: blend, delay: t, easing: ease, fill: "forwards" }));
      later(cb.reveal, t + blend * 0.35);
      later(startLeaves, t + blend * 0.3);
      later(end, t + blend);
    };
    cover.onload = () => (cover.decode ? cover.decode().catch(() => {}) : Promise.resolve()).then(go);
    cover.onerror = end;
    if (cover.complete && cover.naturalWidth) cover.onload();

    return { skip: () => skipNow && skipNow() };
  }

  window.BFS = { play, clear };
})();
