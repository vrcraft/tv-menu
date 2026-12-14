// Let It Be special.
//
// Intro: a strip of film rolls in across a black screen, its frames the four photos
// from the cover (John, Paul, Ringo, George, over and over), slowing down like a
// projector winding to a stop. The last four frames lift out of the film into their
// places on the cover, the title fades in, and the cover grows into the menu's
// background.
// Menu: a thin film strip of the four keeps scrolling slowly along the bottom.

(function () {
  const { X0, W, H } = Fab;
  const PHOTOS = { john: [126, 143], paul: [548, 143], ringo: [126, 564], george: [548, 564] };
  const ORDER = ["john", "paul", "ringo", "george"];
  const SQ = 409;                                     // photo size on the cover
  const F = 300, GAP = 70, PADY = 46;                 // film frame size, gap, border in the intro
  const REPEAT = 4;                                   // the four, this many times
  const T = Fab.tracker();
  const band = Fab.layer("libband");
  let done = false;

  function clear() {
    T.stop();
    band.hidden = true;
    band.innerHTML = "";
  }

  function frame(parent, name, size, x, y) {
    const [px, py] = PHOTOS[name], k = size / SQ;
    return Fab.el("div", { cls: "lib-frame", x, y, w: size, h: size, parent, style: {
      backgroundSize: `${1080 * k}px ${1080 * k}px`, backgroundPosition: `${-px * k}px ${-py * k}px` } });
  }

  // a strip of film: black, sprocket holes top and bottom, frames in a row
  function strip(parent, size, gap, pady, count) {
    const step = size + gap, w = count * step, h = size + pady * 2;
    const s = Fab.el("div", { cls: "lib-strip", w, h, parent, style: { "--hole": Math.round(pady * 0.32) + "px" } });
    const frames = [];
    for (let i = 0; i < count; i++) frames.push(frame(s, ORDER[i % 4], size, gap / 2 + i * step, pady));
    return { el: s, frames, w, h, step };
  }

  function settle() {
    band.innerHTML = "";
    band.hidden = false;
    const size = 96, gap = 26, pady = 15;
    const one = 4 * (size + gap), sets = Math.ceil(W / one) + 1;
    const s = strip(band, size, gap, pady, sets * 4);
    s.el.classList.add("lib-scroll");
    s.el.style.top = (H - s.h - 8) + "px";
    s.el.style.setProperty("--set", `-${one}px`);
  }

  function play(intro, cb) {
    clear();
    done = false;
    const finish = () => {
      if (done) return;
      done = true;
      T.stop();
      settle();
      cb.done();
    };

    intro.classList.add("fab");
    const world = Fab.el("div", { cls: "fab-abs", w: 1080, h: 1080, parent: intro,
      style: { left: "50%", top: "50%", transform: "translate(-50%, -50%)" } });
    const cover = Fab.el("img", { src: "albums/let-it-be.jpg", cls: "fab-abs", w: 1080, h: 1080, parent: world,
      style: { opacity: "0" } });
    const film = strip(intro, F, GAP, PADY, REPEAT * 4);
    const y = (H - film.h) / 2;
    // stop with the last four frames centred on the screen
    const endX = (W - 4 * film.step) / 2 - (REPEAT - 1) * 4 * film.step;

    T.later(finish, 9000);
    Fab.loaded(["albums/let-it-be.jpg"]).then(() => {
      if (done) return;
      T.stop();
      T.later(finish, 13000);
      const ROLL = 3600;
      T.track(film.el.animate([
        { transform: `translate(${W}px, ${y}px)` },
        { transform: `translate(${endX}px, ${y}px)` },
      ], { duration: ROLL, easing: "cubic-bezier(.15,.55,.3,1)", fill: "forwards" }));
      // a little projector flicker while it rolls
      T.track(film.el.animate([{ filter: "brightness(1)" }, { filter: "brightness(0.82)" }, { filter: "brightness(1.05)" }],
        { duration: 160, iterations: ROLL / 160 }));
      let t = ROLL + 300;

      // the last four lift out of the film into their places on the cover
      const LIFT = 1100;
      ORDER.forEach((n, i) => {
        const idx = (REPEAT - 1) * 4 + i;
        const sx = endX + GAP / 2 + idx * film.step, sy = y + PADY;
        const [px, py] = PHOTOS[n];
        const fly = frame(intro, n, F, sx, sy);
        fly.style.visibility = "hidden";
        T.later(() => { fly.style.visibility = "visible"; film.frames[idx].style.visibility = "hidden"; }, t + i * 120);
        T.track(fly.animate([
          { transform: `translate(${sx}px, ${sy}px) scale(1)` },
          { transform: `translate(${(sx + X0 + px) / 2}px, ${Math.min(sy, py) - 60}px) scale(1.15) rotate(${i % 2 ? 4 : -4}deg)`, offset: 0.5 },
          { transform: `translate(${X0 + px}px, ${py}px) scale(${SQ / F})` },
        ], { duration: LIFT, delay: t + i * 120, easing: "ease-in-out", fill: "forwards" }));
        T.later(() => fly.remove(), t + 3 * 120 + LIFT + 500);
      });
      T.track(film.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, delay: t + 300, fill: "forwards" }));
      t += 3 * 120 + LIFT;
      T.track(cover.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: t, fill: "forwards" }));
      t += 900;
      Fab.blendOut(T, intro, world, t, 1300);
      T.later(cb.reveal, t + 300);
      T.later(finish, t + 1300);
    });

    return { skip: finish };
  }

  SPECIALS.lib = { play, clear };
})();
