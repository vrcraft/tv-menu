// Abbey Road special.
//
// Intro: the cover, then the four (cut out) walk on across the crossing and right off
// the side of the screen, leaving the empty street behind (abbey-road-empty.jpg). The
// empty street grows into the menu's background, and the four walk back in from the
// left along the bottom of the screen and stop together in the bottom-right corner,
// in the same line-up as on the cover.
// Menu: they stand there, faces clear of the title, clock and tiles.
//
// Cut-outs from tools/cut_polys.py abbey.

(function () {
  const { X0, W, H } = Fab;
  const PIECES = {                                    // l, t, w, h on the cover
    george: [55, 540, 238, 405], paul: [297, 542, 216, 391],
    ringo: [497, 557, 246, 380], john: [745, 550, 223, 401],
  };
  const NAMES = ["george", "paul", "ringo", "john"];
  const GX = 55, GY = 540, GW = 913, GH = 411;        // the whole line-up on the cover
  const SIZES = [0.62, 0.56, 0.5, 0.45, 0.4, 0.36, 0.32];
  const SPEED = 0.5;                                  // walking speed, px per ms
  const T = Fab.tracker();
  const band = Fab.layer("abbeyband");
  let done = false;

  function clear() {
    T.stop();
    band.hidden = true;
    band.innerHTML = "";
  }

  // where the line-up stands on the menu: bottom right, biggest size with every face clear
  function group() {
    const m = Fab.menu();
    for (const k of SIZES) {
      const gx = W - 30 - GW * k, gy = H - 6 - GH * k;
      const ok = NAMES.every(n => {
        const [x, y, w, h] = PIECES[n];
        const fx = gx + (x - GX) * k, fy = gy + (y - GY) * k;
        const head = [fx + w * k * 0.22, fy, fx + w * k * 0.78, fy + h * k * 0.24];
        return !m.some(q => Fab.overlaps(q, head));
      });
      if (ok) return { gx, gy, k };
    }
    const k = SIZES[SIZES.length - 1];
    return { gx: W - 30 - GW * k, gy: H - 6 - GH * k, k };
  }

  function figure(parent, n, k) {
    const [, , w, h] = PIECES[n];
    const pos = Fab.el("div", { cls: "fab-abs abbey-fig", w: w * k, h: h * k, parent });
    const step = Fab.el("div", { w: w * k, h: h * k, parent: pos, style: { position: "relative" } });
    Fab.el("img", { src: `albums/abbey/${n}.png`, cls: "fab-abs", w: w * k, h: h * k, parent: step });
    return { pos, step };
  }

  // walking: a bob and a little lean on every step
  function walk(step, delay, ms) {
    T.track(step.animate([
      { transform: "translateY(0) rotate(0.6deg)" },
      { transform: "translateY(-7px) rotate(-0.6deg)", offset: 0.5 },
      { transform: "translateY(0) rotate(0.6deg)" },
    ], { duration: 520, delay, iterations: Math.max(1, ms / 520) }));
  }

  function stand(g) {
    band.innerHTML = "";
    band.hidden = false;
    NAMES.forEach(n => {
      const [x, y] = PIECES[n];
      const f = figure(band, n, g.k);
      f.pos.style.transform = `translate(${g.gx + (x - GX) * g.k}px, ${g.gy + (y - GY) * g.k}px)`;
    });
  }

  function play(intro, cb) {
    clear();
    done = false;
    let g = null;
    const finish = () => {
      if (done) return;
      done = true;
      T.stop();
      stand(g || group());
      cb.done();
    };

    intro.classList.add("fab");
    const world = Fab.el("div", { cls: "fab-abs", w: 1080, h: 1080, parent: intro,
      style: { left: "50%", top: "50%", transform: "translate(-50%, -50%)", opacity: "0" } });
    const empty = Fab.el("img", { src: "albums/abbey-road-empty.jpg", cls: "fab-abs", w: 1080, h: 1080, parent: world });
    const cover = Fab.el("img", { src: "albums/abbey-road.jpg", cls: "fab-abs", w: 1080, h: 1080, parent: world });
    const figs = {};
    NAMES.forEach(n => { figs[n] = figure(intro, n, 1); figs[n].pos.style.visibility = "hidden"; });

    T.later(finish, 9000);
    Fab.loaded([empty, cover, ...NAMES.map(n => `albums/abbey/${n}.png`)]).then(() => {
      if (done) return;
      T.stop();
      T.later(finish, 16000);
      T.track(world.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, fill: "forwards" }));
      let t = 1100;

      // the four step out of the photo and walk off the right side
      T.later(() => NAMES.forEach(n => { figs[n].pos.style.visibility = "visible"; }), t);
      T.track(cover.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, delay: t, fill: "forwards" }));
      let last = 0;
      NAMES.forEach(n => {
        const [x, y] = PIECES[n], sx = X0 + x, ms = (W + 40 - sx) / SPEED;
        last = Math.max(last, ms);
        T.track(figs[n].pos.animate([
          { transform: `translate(${sx}px, ${y}px)` },
          { transform: `translate(${W + 40}px, ${y}px)` },
        ], { duration: ms, delay: t, easing: "linear", fill: "both" }));
        walk(figs[n].step, t, ms);
      });
      t += last + 300;

      // the empty street becomes the background; they walk back in along the bottom
      g = group();
      Fab.blendOut(T, intro, world, t, 1300);
      T.later(cb.reveal, t + 300);
      const startX = -GW * g.k - 40, ms = (g.gx - startX) / SPEED;
      const t2 = t + 400;
      NAMES.forEach(n => {
        const [x, y, w, h] = PIECES[n], f = figs[n];
        const ox = (x - GX) * g.k, oy = g.gy + (y - GY) * g.k;
        T.later(() => {
          f.pos.style.width = w * g.k + "px"; f.pos.style.height = h * g.k + "px";
          f.step.style.width = w * g.k + "px"; f.step.style.height = h * g.k + "px";
          const img = f.step.querySelector("img");
          img.style.width = w * g.k + "px"; img.style.height = h * g.k + "px";
        }, t2);
        T.track(f.pos.animate([
          { transform: `translate(${startX + ox}px, ${oy}px)` },
          { transform: `translate(${g.gx + ox}px, ${oy}px)` },
        ], { duration: ms, delay: t2, easing: "cubic-bezier(.25,0,.45,1)", fill: "forwards" }));
        walk(f.step, t2, ms - 250);
      });
      T.later(finish, t2 + ms + 80);
    });

    return { skip: finish };
  }

  SPECIALS.abbey = { play, clear };
})();
