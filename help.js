// Help! special.
//
// Intro: builds the cover. A blank white page appears, the logos and red HELP!
// stamp in one by one, then George, John, Paul and Ringo parachute down (swaying
// under their capes) into their exact spots. Once the cover is complete the paper
// melts away and the four hop down to stand on the bottom of the menu, faces
// always clear of the title, clock and tiles.
//
// Cut-outs come from tools/cut_help.py (albums/help/*.png).

(function () {
  const W = 1920, H = 1080;
  const ORDER = ["george", "john", "paul", "ringo"];
  const PIECES = {                                     // size on the cover + head box inside the picture
    george: { w: 365, h: 420, head: [155, 0, 220, 95] },
    john:   { w: 328, h: 439, head: [135, 30, 198, 105] },
    paul:   { w: 284, h: 474, head: [58, 82, 114, 146] },
    ringo:  { w: 201, h: 440, head: [75, 52, 132, 116] },
  };
  const SIZES = [1.0, 0.9, 0.8, 0.72, 0.65, 0.58, 0.5]; // biggest size where all four faces stay clear
  const T = { fall: 2700, gap: 520 };                   // dropAll(..., true): parachute onto the menu

  const band = document.getElementById("helpband");
  let timers = [], anims = [], skipNow = null;
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const track = a => (anims.push(a), a);

  function clear() {
    timers.forEach(clearTimeout); timers = [];
    anims.forEach(a => { try { a.cancel(); } catch (e) {} }); anims = [];
    skipNow = null;
    band.hidden = true;
    band.innerHTML = "";
  }

  // ---------- spots along the bottom ----------
  const overlaps = (a, b, pad = 0) =>
    a[0] < b[2] + pad && b[0] < a[2] + pad && a[1] < b[3] + pad && b[1] < a[3] + pad;

  function makeSpots() {
    const menu = window.PPM ? PPM.menuRects() : [];
    for (const size of SIZES) {                         // all four the same size: the biggest that fits
      for (let attempt = 0; attempt < 80; attempt++) {
        const out = [];
        let ok = true;
        for (const name of ORDER) {
          const p = PIECES[name];
          const w = p.w * size, h = p.h * size;
          let spot = null;
          for (let tries = 0; tries < 60 && !spot; tries++) {
            const x = 10 + Math.random() * (W - w - 20), y = H - h;
            const head = [x + p.head[0] * size, y + p.head[1] * size, x + p.head[2] * size, y + p.head[3] * size];
            const body = [x + w * 0.25, y + h * 0.2, x + w * 0.75, H];      // arms may overlap, bodies not
            if (menu.some(m => overlaps(m, head))) continue;
            if (out.some(o => overlaps(o.body, body, 8))) continue;
            spot = { name, x, y, w, h, body };
          }
          if (!spot) { ok = false; break; }
          out.push(spot);
        }
        if (ok) return out;
      }
    }
    return null;
  }

  // ---------- the four on the menu ----------
  function figure(s) {
    const pos = document.createElement("div");
    pos.className = "help-b";
    Object.assign(pos.style, { width: s.w + "px", height: s.h + "px",
                               transform: `translate(${s.x}px, ${s.y}px)` });
    const sway = document.createElement("div");
    sway.className = "help-sway";
    const img = document.createElement("img");
    img.src = `albums/help/${s.name}.png`;
    img.alt = "";
    sway.appendChild(img);
    pos.appendChild(sway);
    band.appendChild(pos);
    return { pos, sway, img };
  }

  function dropAll(spots, animate) {
    band.innerHTML = "";
    band.hidden = false;
    spots.forEach((s, i) => {
      const f = figure(s);
      f.img.style.animationDelay = `${-i * 1.1}s`;
      if (!animate) return;
      const delay = i * T.gap;
      const rnd = (a, b) => a + Math.random() * (b - a);
      const drift = rnd(-60, 60);
      track(f.pos.animate([
        { transform: `translate(${s.x + drift}px, ${-s.h - 40}px)` },
        { transform: `translate(${s.x - drift * 0.4}px, ${s.y * 0.45}px)`, offset: 0.5 },
        { transform: `translate(${s.x}px, ${s.y}px)` },
      ], { duration: T.fall, delay, easing: "cubic-bezier(.25,.1,.45,1)", fill: "backwards" }));
      const side = Math.random() < 0.5 ? -1 : 1;
      track(f.sway.animate([
        { transform: `rotate(${14 * side}deg)` },
        { transform: `rotate(${-11 * side}deg)`, offset: 0.25 },
        { transform: `rotate(${8 * side}deg)`, offset: 0.5 },
        { transform: `rotate(${-4 * side}deg)`, offset: 0.75 },
        { transform: "rotate(0deg)" },
      ], { duration: T.fall, delay, easing: "ease-in-out", fill: "backwards" }));
      // landing bump
      track(f.pos.animate([
        { transform: `translate(${s.x}px, ${s.y}px) scale(1, 1)` },
        { transform: `translate(${s.x}px, ${s.y + s.h * 0.05}px) scale(1.04, 0.95)`, offset: 0.4 },
        { transform: `translate(${s.x}px, ${s.y}px) scale(1, 1)` },
      ], { duration: 320, delay: delay + T.fall, easing: "ease-out", composite: "replace" }));
    });
  }

  // ---------- the intro: build the cover, then drop to the menu ----------
  const BOXES = {                                      // where each Beatle is on the cover (cut_help.py)
    george: [0, 456], john: [287, 438], paul: [604, 406], ringo: [873, 442],
  };
  const STAMPS = [                                     // pieces of the cover that stamp in: l, t, r, b
    [16, 56, 296, 186],                                // Parlophone / EMI box
    [296, 52, 878, 118],                               // THE BEATLES
    [890, 62, 1048, 106],                              // stereo
    [18, 180, 298, 252],                               // HELP!
  ];
  const IT = { white: 350, stamp: 330, stampGap: 300, fall: 1700, fallGap: 430, hold: 550, drop: 1150 };

  function play(intro, cb) {
    clear();
    let done = false, spots = null;
    const finish = (land) => {
      if (done) return;
      done = true;
      timers.forEach(clearTimeout); timers = [];
      anims.forEach(a => { try { a.cancel(); } catch (e) {} }); anims = [];
      skipNow = null;
      spots = spots || makeSpots();
      if (spots && land) dropAll(spots, false);
      cb.done();
    };
    skipNow = () => finish(true);

    intro.classList.add("help");
    const page = document.createElement("div");       // the blank white cover
    page.className = "help-page";
    intro.appendChild(page);
    const X0 = (W - 1080) / 2;                         // cover's left edge on screen

    const stamps = STAMPS.map(([l, t, r, b]) => {
      const el = document.createElement("div");
      el.className = "help-stamp";
      Object.assign(el.style, { left: X0 + l + "px", top: t + "px", width: r - l + "px", height: b - t + "px",
        backgroundPosition: `${-l}px ${-t}px`, opacity: "0" });
      intro.appendChild(el);
      return el;
    });

    const figs = {};
    ORDER.forEach(name => {
      const p = PIECES[name];
      const pos = document.createElement("div");
      pos.className = "help-fly";
      Object.assign(pos.style, { width: p.w + "px", height: p.h + "px", visibility: "hidden" });
      const sway = document.createElement("div");
      sway.className = "help-sway";
      const img = document.createElement("img");
      img.src = `albums/help/${name}.png`;
      img.alt = "";
      sway.appendChild(img);
      pos.appendChild(sway);
      intro.appendChild(pos);
      figs[name] = { pos, sway, img };
    });

    const imgs = [new Image(), ...ORDER.map(n => figs[n].img)];
    imgs[0].src = "albums/help.jpg";
    const loaded = im => new Promise(res => (im.complete && im.naturalWidth) ? res() : (im.onload = im.onerror = res));
    later(skipNow, 9000);                               // pictures too slow: straight to the menu
    Promise.all(imgs.map(loaded)).then(() => {
      if (done) return;
      timers.forEach(clearTimeout); timers = [];
      spots = makeSpots();
      if (!spots) { finish(false); return; }
      let t = 0;
      track(page.animate([{ opacity: 0, transform: "scale(.96)" }, { opacity: 1, transform: "scale(1)" }],
                         { duration: IT.white, easing: "ease-out", fill: "forwards" }));
      t += IT.white + 150;

      // logos and the red HELP! stamp down one by one
      stamps.forEach((el, i) => {
        track(el.animate([
          { opacity: 0, transform: "scale(1.7) rotate(-4deg)" },
          { opacity: 1, transform: "scale(0.94) rotate(0deg)", offset: 0.7 },
          { opacity: 1, transform: "scale(1)" },
        ], { duration: IT.stamp, delay: t + i * IT.stampGap, easing: "ease-in", fill: "both" }));
      });
      t += STAMPS.length * IT.stampGap + 200;

      // each Beatle parachutes down into his exact spot on the cover
      ORDER.forEach((name, i) => {
        const f = figs[name], [bx, by] = BOXES[name];
        const x = X0 + bx, y = by, d = t + i * IT.fallGap;
        const side = i % 2 ? 1 : -1, drift = side * (50 + Math.random() * 40);
        later(() => { f.pos.style.visibility = "visible"; }, d);
        f.pos.style.transform = `translate(${x}px, ${y}px)`;
        track(f.pos.animate([
          { transform: `translate(${x + drift}px, ${-PIECES[name].h - 40}px)` },
          { transform: `translate(${x - drift * 0.4}px, ${y * 0.5}px)`, offset: 0.55 },
          { transform: `translate(${x}px, ${y}px)` },
        ], { duration: IT.fall, delay: d, easing: "cubic-bezier(.25,.1,.45,1)", fill: "backwards" }));
        track(f.sway.animate([
          { transform: `rotate(${15 * side}deg)` },
          { transform: `rotate(${-10 * side}deg)`, offset: 0.3 },
          { transform: `rotate(${6 * side}deg)`, offset: 0.6 },
          { transform: `rotate(${-2 * side}deg)`, offset: 0.85 },
          { transform: "rotate(0deg)" },
        ], { duration: IT.fall, delay: d, easing: "ease-in-out", fill: "backwards" }));
        track(f.pos.animate([
          { transform: `translate(${x}px, ${y}px) scale(1, 1)` },
          { transform: `translate(${x}px, ${y + 14}px) scale(1.04, 0.95)`, offset: 0.4 },
          { transform: `translate(${x}px, ${y}px) scale(1, 1)` },
        ], { duration: 300, delay: d + IT.fall, easing: "ease-out" }));
      });
      t += (ORDER.length - 1) * IT.fallGap + IT.fall + 300 + IT.hold;

      // the cover is complete: the paper melts away and they drop to the bottom of the menu
      const ease = "cubic-bezier(.45,0,.3,1)";
      [page, ...stamps].forEach(el => track(el.animate(
        [{ opacity: 1, filter: "blur(0px)" }, { opacity: 0, filter: "blur(8px)" }],
        { duration: IT.drop * 0.8, delay: t, easing: ease, fill: "forwards" })));
      track(intro.animate([{ backgroundColor: "rgba(0,0,0,1)" }, { backgroundColor: "rgba(0,0,0,0)" }],
                          { duration: IT.drop * 0.8, delay: t, easing: ease, fill: "forwards" }));
      later(cb.reveal, t + 200);
      spots.forEach((s, i) => {
        const f = figs[s.name], [bx, by] = BOXES[s.name];
        const k = s.w / PIECES[s.name].w;
        track(f.pos.animate([
          { transform: `translate(${X0 + bx}px, ${by}px) scale(1)` },
          { transform: `translate(${(X0 + bx + s.x) / 2}px, ${Math.min(by, s.y) - 120}px) scale(${(1 + k) / 2})`,
            offset: 0.4, easing: "ease-in" },
          { transform: `translate(${s.x}px, ${s.y}px) scale(${k})` },
        ], { duration: IT.drop, delay: t + i * 90, easing: "ease-out", fill: "forwards" }));
      });
      later(() => finish(true), t + IT.drop + 3 * 90 + 60);
    });

    return { skip: () => skipNow && skipNow() };
  }

  window.HELP = { play, clear };
})();
