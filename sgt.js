// Sgt. Pepper special.
//
// Intro: a dark stage. The four in their uniforms march in from the left one after
// another (George first, he has the furthest to go) and stop in their places from the
// cover. Then the cover pops up behind them strip by strip, crowd first and the flower
// bed last. The finished cover grows into the menu's background and the band marches
// down to stand along the bottom of the menu.
// Menu: the four stand on the bottom edge, faces clear of the title, clock and tiles.
//
// Cut-outs (waist up, cut just above the drum) from tools/cut_polys.py sgt.

(function () {
  const { X0 } = Fab;
  const PIECES = {                                   // l, t, w, h on the cover
    john: [309, 263, 130, 258], ringo: [417, 271, 108, 245],
    paul: [497, 249, 130, 262], george: [612, 252, 126, 269],
  };
  const IN_ORDER = ["george", "paul", "ringo", "john"];   // who marches in first
  const LINE = ["john", "ringo", "paul", "george"];
  const SIZES = [1.0, 0.92, 0.85, 0.78, 0.7, 0.62, 0.55];
  const STRIPS = 6;
  const T = Fab.tracker();
  const band = Fab.layer("sgtband");
  let done = false;

  function clear() {
    T.stop();
    band.hidden = true;
    band.innerHTML = "";
  }

  const pieceList = () => LINE.map(n => {
    const [, , w, h] = PIECES[n];
    return { name: n, w, h, head: [w * 0.12, 0, w * 0.88, h * 0.42] };
  });

  function stand(spots) {
    band.innerHTML = "";
    band.hidden = false;
    spots.forEach((s, i) => {
      const wrap = Fab.el("div", { cls: "sgt-stand", x: s.x, y: s.y, w: s.w, h: s.h, parent: band });
      const img = Fab.el("img", { src: `albums/sgt/${s.name}.png`, w: s.w, h: s.h, parent: wrap });
      img.style.animationDelay = `${-i * 0.7}s`;
    });
  }

  function figure(intro, name) {
    const [, , w, h] = PIECES[name];
    const pos = Fab.el("div", { cls: "fab-abs sgt-fig", w, h, parent: intro, style: { transformOrigin: "0 0" } });
    const step = Fab.el("div", { w, h, parent: pos, style: { position: "relative" } });
    Fab.el("img", { src: `albums/sgt/${name}.png`, cls: "fab-abs", w, h, parent: step });
    return { pos, step };
  }

  // marching: a little up-down bob and sway, `ms` long
  function march(T, step, delay, ms) {
    const beats = Math.max(2, Math.round(ms / 380));
    T.track(step.animate([
      { transform: "translateY(0) rotate(-2deg)" },
      { transform: "translateY(-14px) rotate(0deg)", offset: 0.25 },
      { transform: "translateY(0) rotate(2deg)", offset: 0.5 },
      { transform: "translateY(-14px) rotate(0deg)", offset: 0.75 },
      { transform: "translateY(0) rotate(-2deg)" },
    ], { duration: 760, delay, iterations: beats / 2 }));
  }

  function play(intro, cb) {
    clear();
    done = false;
    let spots = null;
    const finish = () => {
      if (done) return;
      done = true;
      T.stop();
      spots = spots || Fab.bottomSpots(pieceList(), SIZES);
      if (spots) stand(spots);
      cb.done();
    };

    intro.classList.add("fab", "sgt");
    // the cover, in horizontal strips that pop up behind the band
    const world = Fab.el("div", { cls: "fab-abs", w: 1080, h: 1080, parent: intro,
      style: { left: "50%", top: "50%", transform: "translate(-50%, -50%)" } });
    const strips = [];
    for (let i = 0; i < STRIPS; i++) {
      const h = 1080 / STRIPS;
      strips.push(Fab.el("div", { cls: "fab-abs sgt-strip", x: 0, y: i * h, w: 1080, h: h + 1, parent: world,
        style: { backgroundPosition: `0 ${-i * h}px`, opacity: "0" } }));
    }
    const figs = {};
    IN_ORDER.forEach(n => { figs[n] = figure(intro, n); });
    Object.values(figs).forEach(f => { f.pos.style.visibility = "hidden"; });

    T.later(finish, 9000);
    Fab.loaded(["albums/sgt-pepper.jpg", ...IN_ORDER.map(n => `albums/sgt/${n}.png`)]).then(() => {
      if (done) return;
      T.stop();
      T.later(finish, 14000);
      let t = 300;
      const WALK = 2100, GAP = 420;
      IN_ORDER.forEach((n, i) => {
        const [x, y] = PIECES[n], f = figs[n], d = t + i * GAP;
        T.later(() => { f.pos.style.visibility = "visible"; }, d);
        f.pos.style.transform = `translate(${X0 + x}px, ${y}px)`;
        T.track(f.pos.animate([
          { transform: `translate(${-200}px, ${y}px)` },
          { transform: `translate(${X0 + x}px, ${y}px)` },
        ], { duration: WALK, delay: d, easing: "cubic-bezier(.3,.1,.5,1)", fill: "backwards" }));
        march(T, f.step, d, WALK);
      });
      t += (IN_ORDER.length - 1) * GAP + WALK + 250;

      // the crowd and the flowers pop up behind them, strip by strip
      strips.forEach((s, i) => {
        const y = i * 1080 / STRIPS;
        T.track(s.animate([
          { opacity: 0, transform: `translate(0px, ${y + 40}px) scaleY(0.2)` },
          { opacity: 1, transform: `translate(0px, ${y - 8}px) scaleY(1.08)`, offset: 0.65 },
          { opacity: 1, transform: `translate(0px, ${y}px) scaleY(1)` },
        ], { duration: 420, delay: t + i * 150, easing: "ease-out", fill: "forwards" }));
      });
      t += STRIPS * 150 + 600;

      // cover into the background; the band marches down to the bottom of the menu
      spots = Fab.bottomSpots(pieceList(), SIZES);
      Fab.blendOut(T, intro, world, t, 1300);
      T.later(cb.reveal, t + 300);
      if (spots) spots.forEach((s, i) => {
        const [x, y] = PIECES[s.name], f = figs[s.name], d = t + 200 + i * 120;
        T.track(f.pos.animate([
          { transform: `translate(${X0 + x}px, ${y}px) scale(1)` },
          { transform: `translate(${s.x}px, ${s.y}px) scale(${s.k})` },
        ], { duration: 1300, delay: d, easing: "ease-in-out", fill: "forwards" }));
        march(T, f.step, d, 1300);
      });
      T.later(finish, t + 200 + 3 * 120 + 1350);
    });

    return { skip: finish };
  }

  SPECIALS.sgt = { play, clear };
})();
