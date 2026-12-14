// With the Beatles special intro.
//
// 1. The cover zooms in just enough to crop off the white strip, leaving the black
//    with the four faces.
// 2. The faces lift off one at a time (John, George, Paul, Ringo), fly around the
//    screen spinning, and drop into random spots on the black menu background.
// 3. They stay there, floating gently, clear of the title, clock and tiles.
//
// Cut-outs come from tools/cut_wtb.py (albums/wtb/*.png).

(function () {
  const W = 1920, H = 1080;
  const BLACK = [25, 160, 1048, 1058];                 // black part of the cover (l, t, r, b)
  const FACES = {                                      // [left, top, width, height] on the cover
    john:   [48, 225, 280, 435],
    george: [347, 243, 259, 437],
    paul:   [642, 276, 187, 344],
    ringo:  [752, 660, 237, 352],
  };
  const ORDER = ["john", "george", "paul", "ringo"];
  const SIZES = [0.75, 0.65, 0.55, 0.45];              // landing size (1 = cover size); shrinks only if needed
  const T = { fadeIn: 350, zoom: 1300, hold: 350, fly: 2300, gap: 420 };

  const band = document.getElementById("wtbband");
  let timers = [], anims = [], spots = null, skipNow = null;
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const track = a => (anims.push(a), a);

  function clear() {
    timers.forEach(clearTimeout); timers = [];
    anims.forEach(a => { try { a.cancel(); } catch (e) {} }); anims = [];
    skipNow = null;
    band.hidden = true;
    band.innerHTML = "";
  }

  // ---------- random landing spots, clear of the menu and each other ----------
  const overlaps = (a, b, pad = 0) =>
    a[0] < b[2] + pad && b[0] < a[2] + pad && a[1] < b[3] + pad && b[1] < a[3] + pad;

  function makeSpots() {
    const menu = window.PPM ? PPM.menuRects() : [];
    for (const size of SIZES) {
      for (let attempt = 0; attempt < 40; attempt++) {
        const out = {};
        let ok = true;
        for (const name of ORDER) {
          const [, , fw, fh] = FACES[name];
          const w = fw * size, h = fh * size;
          let spot = null;
          for (let tries = 0; tries < 200 && !spot; tries++) {
            const x = 20 + Math.random() * (W - w - 40), y = 20 + Math.random() * (H - h - 40);
            const r = [x, y, x + w, y + h];
            if (menu.some(m => overlaps(m, r))) continue;
            if (Object.values(out).some(o => overlaps(o.rect, r, 20))) continue;
            spot = { rect: r, cx: x + w / 2, cy: y + h / 2, size, tilt: (Math.random() - 0.5) * 14 };
          }
          if (!spot) { ok = false; break; }
          out[name] = spot;
        }
        if (ok) return out;
      }
    }
    return null;
  }

  const place = (name, cx, cy, rot, k) => {
    const [, , fw, fh] = FACES[name];
    return `translate(${cx - fw / 2}px, ${cy - fh / 2}px) rotate(${rot}deg) scale(${k})`;
  };

  function faceEl(name, cls) {
    const [, , fw, fh] = FACES[name];
    const img = document.createElement("img");
    img.src = `albums/wtb/${name}.png`;
    img.alt = "";
    img.className = cls;
    img.style.width = fw + "px";
    img.style.height = fh + "px";
    return img;
  }

  function buildBand() {
    band.innerHTML = "";
    band.hidden = false;
    ORDER.forEach((name, i) => {
      const s = spots[name];
      const wrap = document.createElement("div");
      wrap.className = "wtb-face";
      wrap.style.transform = place(name, s.cx, s.cy, s.tilt, s.size);
      const img = faceEl(name, "");
      img.style.animationDelay = `${-i * 1.3}s`;
      wrap.appendChild(img);
      band.appendChild(wrap);
    });
  }

  // ---------- the intro ----------
  function play(intro, cb) {
    clear();
    spots = null;
    let done = false;
    const end = () => {
      if (done) return;
      done = true;
      timers.forEach(clearTimeout); timers = [];
      anims.forEach(a => { try { a.cancel(); } catch (e) {} }); anims = [];
      skipNow = null;
      if (!spots) spots = makeSpots();
      if (spots) buildBand();
      cb.done();
    };
    skipNow = end;

    intro.classList.add("wtb");
    const world = document.createElement("div");
    world.className = "wtb-world";
    const cover = document.createElement("img");
    cover.src = "albums/with-the-beatles.jpg";
    cover.alt = "";
    world.appendChild(cover);
    world.style.opacity = "0";
    intro.appendChild(world);
    ORDER.forEach(n => { new Image().src = `albums/wtb/${n}.png`; });

    // camera: whole cover -> cropped to the black
    const bcx = (BLACK[0] + BLACK[2]) / 2, bcy = (BLACK[1] + BLACK[3]) / 2;
    const zoom = H / (BLACK[3] - BLACK[1]);
    const cam = (s, fx, fy) => `translate(${W / 2}px, ${H / 2}px) scale(${s}) translate(${-fx}px, ${-fy}px)`;
    world.style.transform = cam(1, 540, 540);
    const toScreen = (x, y) => [W / 2 + (x - bcx) * zoom, H / 2 + (y - bcy) * zoom];

    later(end, 8000);                                   // cover too slow to load: skip to the menu
    const go = () => {
      if (done) return;
      timers.forEach(clearTimeout); timers = [];
      spots = makeSpots();
      if (!spots) { end(); return; }

      let t = 0;
      track(world.animate([{ opacity: 0 }, { opacity: 1 }], { duration: T.fadeIn, fill: "forwards" }));
      t += T.fadeIn;
      track(world.animate([{ transform: cam(1, 540, 540) }, { transform: cam(zoom, bcx, bcy) }],
                          { duration: T.zoom, delay: t, easing: "cubic-bezier(.45,0,.25,1)", fill: "forwards" }));
      track(cover.animate([{ clipPath: "inset(0px 0px 0px 0px)" },
                           { clipPath: `inset(${BLACK[1]}px ${1080 - BLACK[2]}px ${1080 - BLACK[3]}px ${BLACK[0]}px)` }],
                          { duration: T.zoom, delay: t, easing: "cubic-bezier(.45,0,.25,1)", fill: "forwards" }));
      t += T.zoom + T.hold;

      // swap the cover for the four faces (looks identical: they sit exactly where they were)
      later(() => {
        if (done) return;
        cover.style.visibility = "hidden";
        ORDER.forEach((name, i) => {
          const [fx, fy, fw, fh] = FACES[name];
          const [sx, sy] = toScreen(fx + fw / 2, fy + fh / 2);
          const s = spots[name];
          const el = faceEl(name, "wtb-fly");
          el.style.transform = place(name, sx, sy, 0, zoom);
          intro.appendChild(el);
          const rnd = (a, b) => a + Math.random() * (b - a);
          const spin = (Math.random() < 0.5 ? -1 : 1) * rnd(240, 520);
          const p1 = [rnd(300, W - 300), rnd(200, H - 200)];
          const p2 = [rnd(250, W - 250), rnd(150, H - 250)];
          track(el.animate([
            { transform: place(name, sx, sy, 0, zoom), offset: 0, easing: "ease-in" },
            { transform: place(name, sx, sy - 40, rnd(-12, 12), zoom * 1.12), offset: 0.12, easing: "ease-in-out" },
            { transform: place(name, p1[0], p1[1], spin * 0.45, 0.8), offset: 0.45, easing: "ease-in-out" },
            { transform: place(name, p2[0], s.cy - 260, spin * 0.85, s.size * 1.25), offset: 0.75,
              easing: "cubic-bezier(.3,1.5,.55,1)" },
            { transform: place(name, s.cx, s.cy, spin + s.tilt, s.size), offset: 1 },
          ], { duration: T.fly, delay: i * T.gap, fill: "both" }));
        });
        // black curtain lifts so the menu shows around them
        track(intro.animate([{ backgroundColor: "rgba(0,0,0,1)" }, { backgroundColor: "rgba(0,0,0,0)" }],
                            { duration: 900, delay: 200, fill: "forwards" }));
        track(world.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 10, fill: "forwards" }));
      }, t);
      later(cb.reveal, t + 300);
      later(end, t + T.fly + T.gap * (ORDER.length - 1) + 50);
    };
    cover.onload = () => (cover.decode ? cover.decode().catch(() => {}) : Promise.resolve()).then(go);
    cover.onerror = end;
    if (cover.complete && cover.naturalWidth) cover.onload();

    return { skip: () => skipNow && skipNow() };
  }

  window.WTB = { play, clear };
})();
