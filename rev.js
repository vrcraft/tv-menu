// Revolver special.
//
// Intro: a blank white page, then the line drawing sketches itself in, line after line
// from the top down like a pen is drawing it. Then the little photos pop into the hair
// one by one, the finished cover grows into the menu's background, and a Revolver
// record rolls in.
// Menu: the record keeps spinning slowly in a free corner.
//
// Pieces from tools/prep_rest.py: albums/rev/dNN.png (the drawing in steps, in the
// order the lines get drawn) and albums/rev/pNN.png (the collage photos).

(function () {
  const STEPS = [[17, 0, 641, 258], [0, 0, 1000, 320], [0, 0, 1076, 338], [50, 0, 1030, 382], [110, 0, 970, 468],
    [49, 34, 1031, 462], [67, 82, 1013, 449], [69, 110, 1011, 425], [91, 158, 989, 616], [27, 235, 1031, 579],
    [63, 448, 1007, 414], [68, 456, 1010, 624], [58, 539, 1022, 403], [57, 541, 1023, 454], [64, 417, 1016, 620],
    [82, 420, 998, 656], [86, 517, 994, 563], [86, 523, 994, 557], [387, 550, 693, 530], [397, 816, 683, 264],
    [503, 896, 4, 39]];
  const PHOTOS = [[208, 33, 117, 192], [400, 100, 100, 217], [500, 100, 167, 200], [550, 217, 167, 216],
    [283, 242, 75, 83], [375, 400, 325, 283], [667, 0, 200, 67], [417, 0, 133, 75], [0, 0, 200, 75],
    [717, 217, 66, 200], [867, 400, 66, 133], [825, 475, 42, 42]];
  const DISC = 250;                                   // record size on the menu
  const T = Fab.tracker();
  const band = Fab.layer("revband");
  let done = false;

  function clear() {
    T.stop();
    band.hidden = true;
    band.innerHTML = "";
  }

  function record(s, animate) {
    band.innerHTML = "";
    band.hidden = false;
    const pos = Fab.el("div", { cls: "rev-pos", x: s[0], y: s[1], w: DISC, h: DISC, parent: band });
    const disc = Fab.el("div", { cls: "rev-disc", w: DISC, h: DISC, parent: pos });
    Fab.el("img", { src: "albums/revolver.jpg", cls: "rev-label", parent: disc,
      style: { left: "31%", top: "31%", width: "38%", height: "38%" } });
    if (animate) T.track(pos.animate([
      { transform: `translate(${Fab.W + 40}px, ${s[1]}px) rotate(0deg)` },
      { transform: `translate(${s[0]}px, ${s[1]}px) rotate(-540deg)` },
    ], { duration: 1300, easing: "cubic-bezier(.2,.7,.3,1)" }));
  }

  function play(intro, cb) {
    clear();
    done = false;
    let where = null;
    const finish = () => {
      if (done) return;
      done = true;
      T.stop();
      record(where || Fab.spot(DISC, DISC, { prefer: "br" }) || [1600, 780], false);
      cb.done();
    };

    intro.classList.add("fab", "rev");
    const page = Fab.el("div", { cls: "fab-abs rev-page", w: 1080, h: 1080, parent: intro,
      style: { left: "50%", top: "50%", transform: "translate(-50%, -50%)", opacity: "0" } });
    const steps = STEPS.map((b, i) => Fab.el("img", { src: `albums/rev/d${String(i).padStart(2, "0")}.png`,
      cls: "fab-abs", x: b[0], y: b[1], w: b[2], h: b[3], parent: page, style: { opacity: "0" } }));
    const photos = PHOTOS.map((b, i) => Fab.el("img", { src: `albums/rev/p${String(i).padStart(2, "0")}.png`,
      cls: "fab-abs", x: b[0], y: b[1], w: b[2], h: b[3], parent: page,
      style: { opacity: "0", transformOrigin: "50% 50%" } }));
    const full = Fab.el("img", { src: "albums/revolver.jpg", cls: "fab-abs", w: 1080, h: 1080, parent: page,
      style: { opacity: "0" } });

    T.later(finish, 9000);
    Fab.loaded([...steps, ...photos, full]).then(() => {
      if (done) return;
      T.stop();
      T.later(finish, 14000);
      T.track(page.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, fill: "forwards" }));
      let t = 500;
      const DRAW = 3600, per = DRAW / steps.length;
      steps.forEach((s, i) => T.track(s.animate([{ opacity: 0 }, { opacity: 1 }],
        { duration: per * 1.8, delay: t + i * per, easing: "ease-in", fill: "forwards" })));
      t += DRAW + 250;
      // the little photos pop into the hair
      const order = photos.map((p, i) => i).sort(() => Math.random() - 0.5);
      order.forEach((i, n) => {
        const [x, y] = PHOTOS[i];
        T.track(photos[i].animate([
          { opacity: 0, transform: `translate(${x}px, ${y}px) scale(0.2) rotate(-12deg)` },
          { opacity: 1, transform: `translate(${x}px, ${y}px) scale(1.15) rotate(4deg)`, offset: 0.6 },
          { opacity: 1, transform: `translate(${x}px, ${y}px) scale(1) rotate(0deg)` },
        ], { duration: 380, delay: t + n * 110, easing: "ease-out", fill: "forwards" }));
      });
      t += PHOTOS.length * 110 + 450;
      T.later(() => { full.style.opacity = "1"; }, t);   // swap to the real cover (looks the same)
      t += 250;
      where = Fab.spot(DISC, DISC, { prefer: "br" }) || [1600, 780];
      Fab.blendOut(T, intro, page, t, 1300);
      T.later(cb.reveal, t + 300);
      T.later(() => { if (!done) record(where, true); }, t + 500);
      T.later(() => { if (!done) { done = true; T.timers.forEach(clearTimeout); cb.done(); } }, t + 1350);
    });

    return { skip: finish };
  }

  SPECIALS.rev = { play, clear };
})();
