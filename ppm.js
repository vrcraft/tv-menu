// Please Please Me special intro + leaning Beatles.
//
// 1. The cover zooms (and turns upright) into Paul's face.
// 2. The cover fades away around him, leaving the Paul cut-out.
// 3. The camera zooms back out and Paul lands on the bottom edge of the screen.
// 4. John, George and Ringo lean in from random edges (any side), and all four
//    stay there behind the tiles, rocking gently.
//
// Cut-outs come from tools/cut_ppm.py (albums/ppm/*.png). They were cut from the
// cover after rotating it 38.9 degrees so the railing is level; MATRIX puts the
// cover into that same straightened space so cover and cut-outs line up exactly.

(function () {
  const MATRIX = "matrix(0.7782, 0.6281, -0.6281, 0.7782, 662.3318, -163.3202)";
  const TILT = -38.907;                     // turn the straightened picture back to how the cover looks
  const COVER_CENTRE = [743.4, 596];        // middle of the cover, in straightened pixels
  const PIECES = {                          // box = [left, top, width, height]; face = face point
    paul:   { box: [470, 587, 190, 163], face: [605, 640] },
    john:   { box: [890, 503, 282, 247], face: [1000, 565] },
    george: { box: [690, 530, 230, 220], face: [740, 590] },
    ringo:  { box: [236, 502, 267, 248], face: [395, 560] },
  };
  const SIZES = [1.5, 1.35, 1.2, 1.05, 0.9]; // how big they are (1 = cover size); shrinks only if faces won't fit
  const HEAD = [-62, -72, 62, 58];          // head box around the face point, in cover pixels
  const FACE_ZOOM = 8.5;                    // how close the camera gets to Paul's face
  const W = 1920, H = 1080;

  const T = { fadeIn: 350, zoomIn: 2600, hold: 250, fadeCover: 450, zoomOut: 2300, lean: 900 };

  const band = document.getElementById("ppmband");
  let timers = [], anims = [], layout = null, skipNow = null;

  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function track(a) { anims.push(a); return a; }

  function clear() {
    timers.forEach(clearTimeout); timers = [];
    anims.forEach(a => { try { a.cancel(); } catch (e) {} }); anims = [];
    skipNow = null;
    band.hidden = true;
    band.innerHTML = "";
  }

  // ---------- camera: where the straightened picture sits on screen ----------
  const cam = (tx, ty, s, r, fx, fy) =>
    `translate(${tx}px, ${ty}px) rotate(${r}deg) scale(${s}) translate(${-fx}px, ${-fy}px)`;
  const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const lerp = (a, b, t) => a + (b - a) * t;

  // Smooth zoom between two camera states (scale changes evenly on a log scale).
  function zoomFrames(a, b, steps = 48) {
    const out = [];
    for (let i = 0; i <= steps; i++) {
      const t = ease(i / steps);
      const s = Math.exp(lerp(Math.log(a.s), Math.log(b.s), t));
      // keep the target steady: move the focus in step with the change of scale
      const w = a.s === b.s ? t : (1 / a.s - 1 / s) / (1 / a.s - 1 / b.s);
      out.push({ transform: cam(lerp(a.tx, b.tx, w), lerp(a.ty, b.ty, w), s,
                                lerp(a.r, b.r, t), lerp(a.fx, b.fx, w), lerp(a.fy, b.fy, w)) });
    }
    return out;
  }

  // ---------- random spots around the edges ----------
  function rectFor(p) {
    const { w, h, edge, pos } = p;
    if (edge === "bottom") return [pos - w / 2, H - h, pos + w / 2, H];
    if (edge === "top")    return [pos - w / 2, 0, pos + w / 2, h];
    if (edge === "left")   return [0, pos - w / 2, h, pos + w / 2];
    return [W - h, pos - w / 2, W, pos + w / 2];
  }
  const overlaps = (a, b, pad = 16) =>
    a[0] < b[2] + pad && b[0] < a[2] + pad && a[1] < b[3] + pad && b[1] < a[3] + pad;

  // Where the menu's title, clock, row names and tiles are (ignores their slide-in animation).
  function menuRects(pad = 24) {
    const out = [];
    document.querySelectorAll("#brand, #clock, #rows h2, #rows .tile").forEach(el => {
      let x = 0, y = 0, e = el;
      while (e && e.id !== "stage") { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
      if (!e || !el.offsetWidth) return;
      out.push([x - pad, y - pad, x + el.offsetWidth + pad, y + el.offsetHeight + pad]);
    });
    return out;
  }

  // A point on a cut-out (cover pixels inside its box) -> where it lands on screen.
  function toScreen(p, px, py) {
    const ang = { bottom: 0, top: 180, left: 90, right: -90 }[p.edge] * Math.PI / 180;
    const lx = px * p.size - p.w / 2, ly = py * p.size - p.h;     // from the middle of the flat bottom
    const ax = p.edge === "left" ? 0 : p.edge === "right" ? W : p.pos;
    const ay = p.edge === "top" ? 0 : p.edge === "bottom" ? H : p.pos;
    return [ax + lx * Math.cos(ang) - ly * Math.sin(ang), ay + lx * Math.sin(ang) + ly * Math.cos(ang)];
  }
  function headRect(p) {
    const pc = PIECES[p.name], fx = pc.face[0] - pc.box[0], fy = pc.face[1] - pc.box[1];
    const pts = [[HEAD[0], HEAD[1]], [HEAD[2], HEAD[1]], [HEAD[0], HEAD[3]], [HEAD[2], HEAD[3]]]
      .map(([dx, dy]) => toScreen(p, fx + dx, fy + dy));
    const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]);
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  }

  // Random spots on the edges where no one overlaps and every face stays clear of the menu.
  function makeLayout() {
    const menu = menuRects();
    for (const size of SIZES) {
      for (let attempt = 0; attempt < 40; attempt++) {
        const placed = [];
        let ok = true;
        for (const name of ["paul", "john", "george", "ringo"].sort((x, y) =>
               x === "paul" ? -1 : y === "paul" ? 1 : Math.random() - 0.5)) {
          const [, , bw, bh] = PIECES[name].box;
          const w = bw * size, h = bh * size;
          let spot = null;
          for (let tries = 0; tries < 150 && !spot; tries++) {
            const edge = name === "paul" ? "bottom"
                       : ["top", "bottom", "left", "right"][Math.floor(Math.random() * 4)];
            const len = edge === "top" || edge === "bottom" ? W : H;
            const pos = w / 2 + 30 + Math.random() * (len - w - 60);
            const cand = { name, w, h, edge, pos, size };
            const head = headRect(cand);
            if (placed.some(p => overlaps(rectFor(p), rectFor(cand)))) continue;
            if (menu.some(m => overlaps(m, head, 0))) continue;
            spot = cand;
          }
          if (!spot) { ok = false; break; }
          placed.push(spot);
        }
        if (ok) return placed;
      }
    }
    return null;
  }

  // transform that puts a cut-out's flat bottom against its edge
  function placeTransform(p, push = 0) {
    const ang = { bottom: 0, top: 180, left: 90, right: -90 }[p.edge];
    let ax, ay;
    if (p.edge === "bottom") { ax = p.pos; ay = H + push; }
    else if (p.edge === "top") { ax = p.pos; ay = -push; }
    else if (p.edge === "left") { ax = -push; ay = p.pos; }
    else { ax = W + push; ay = p.pos; }
    return `translate(${ax - p.w / 2}px, ${ay - p.h}px) rotate(${ang}deg)`;
  }

  function buildBand(leanIn) {
    band.innerHTML = "";
    band.hidden = false;
    layout.forEach((p, i) => {
      const el = document.createElement("div");
      el.className = "ppm-b";
      el.style.width = p.w + "px";
      el.style.height = p.h + "px";
      el.style.transform = placeTransform(p);
      const img = document.createElement("img");
      img.src = `albums/ppm/${p.name}.png`;
      img.alt = "";
      img.style.animationDelay = `${-i * 1.7}s`;
      el.appendChild(img);
      band.appendChild(el);
      if (leanIn && p.name !== "paul") {
        track(el.animate(
          [{ transform: placeTransform(p, p.h + 30) }, { transform: placeTransform(p) }],
          { duration: T.lean, delay: 150 + i * 220, easing: "cubic-bezier(.2,.9,.3,1.15)", fill: "backwards" }));
      }
    });
  }

  // ---------- the intro ----------
  function play(intro, cb) {
    clear();
    layout = null;                              // worked out once the menu's tiles exist
    let done = false;
    const end = (leanIn) => {
      if (done) return;
      done = true;
      timers.forEach(clearTimeout); timers = [];
      anims.forEach(a => { try { a.cancel(); } catch (e) {} }); anims = [];
      skipNow = null;
      if (!layout) layout = makeLayout();
      if (layout) buildBand(leanIn);
      cb.done();
    };
    skipNow = () => end(false);

    intro.classList.add("ppm");
    const world = document.createElement("div");
    world.className = "ppm-world";
    const cover = document.createElement("img");
    cover.className = "ppm-cover";
    cover.style.transform = MATRIX;
    cover.src = "albums/please-please-me.jpg";
    const p = PIECES.paul;
    const paul = document.createElement("img");
    paul.src = "albums/ppm/paul.png";
    Object.assign(paul.style, { left: p.box[0] + "px", top: p.box[1] + "px",
                                width: p.box[2] + "px", height: p.box[3] + "px" });
    world.append(cover, paul);
    world.style.opacity = "0";
    intro.appendChild(world);

    // the band pictures load in the background so they're ready at the end
    ["john", "george", "ringo"].forEach(n => { new Image().src = `albums/ppm/${n}.png`; });

    const start = { tx: W / 2, ty: H / 2, s: 1, r: TILT, fx: COVER_CENTRE[0], fy: COVER_CENTRE[1] };
    const face = { tx: W / 2, ty: H / 2 + 20, s: FACE_ZOOM, r: 0, fx: p.face[0], fy: p.face[1] };
    world.style.transform = cam(start.tx, start.ty, start.s, start.r, start.fx, start.fy);

    const loaded = img => new Promise(res => {
      if (img.complete && img.naturalWidth) res();
      else { img.onload = res; img.onerror = res; }
    }).then(() => (img.decode ? img.decode().catch(() => {}) : null));
    later(() => end(false), 8000);              // pictures too slow: skip straight to the menu

    Promise.all([loaded(cover), loaded(paul)]).then(() => {
      if (done) return;
      timers.forEach(clearTimeout); timers = [];
      layout = makeLayout();
      if (!layout) { end(false); return; }

      // where Paul ends up: flat bottom on the bottom edge
      const pl = layout.find(q => q.name === "paul");
      const rest = { tx: pl.pos - pl.w / 2 + (p.face[0] - p.box[0]) * pl.size,
                     ty: H - pl.h + (p.face[1] - p.box[1]) * pl.size,
                     s: pl.size, r: 0, fx: p.face[0], fy: p.face[1] };

      let t = 0;
      track(world.animate([{ opacity: 0 }, { opacity: 1 }], { duration: T.fadeIn, fill: "forwards" }));
      track(world.animate(zoomFrames(start, face), { duration: T.zoomIn, delay: T.fadeIn, fill: "forwards" }));
      t += T.fadeIn + T.zoomIn + T.hold;

      // cover melts away around Paul, menu shows through
      track(cover.animate([{ opacity: 1 }, { opacity: 0 }], { duration: T.fadeCover, delay: t, fill: "forwards" }));
      track(intro.animate([{ backgroundColor: "rgba(0,0,0,1)" }, { backgroundColor: "rgba(0,0,0,0)" }],
                          { duration: 900, delay: t + 150, fill: "forwards" }));
      later(cb.reveal, t + 300);
      t += 300;

      track(world.animate(zoomFrames(face, rest), { duration: T.zoomOut, delay: t, fill: "forwards" }));
      t += T.zoomOut;
      later(() => end(true), t);
    });

    return { skip: () => skipNow && skipNow() };
  }

  window.PPM = { play, clear, menuRects, _layout: () => layout, _head: headRect };
})();
