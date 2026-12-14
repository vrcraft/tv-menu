// Rubber Soul special.
//
// Intro: the cover appears squashed flat, then wobbles and stretches like rubber,
// bouncing like jelly until it settles into its real (stretched) look. The orange
// RUBBER SOUL lettering then peels off with a boing, the cover grows into the menu's
// background, and the lettering bounces down into a free corner of the menu.
// Menu: the lettering keeps floating there, squashing and stretching like rubber.
//
// The lettering comes from tools/prep_rest.py (albums/rs/title.png).

(function () {
  const { X0 } = Fab;
  const TITLE = [22, 25, 450, 399];                  // l, t, w, h on the cover
  const SIZE = 0.48;                                 // size of the lettering on the menu
  const T = Fab.tracker();
  const band = Fab.layer("rsband");
  let done = false;

  function clear() {
    T.stop();
    band.hidden = true;
    band.innerHTML = "";
  }

  function landing() {
    const w = TITLE[2] * SIZE, h = TITLE[3] * SIZE;
    const r = Fab.spot(w, h + 30, { prefer: "br" }) || [1500, 760];
    return { x: r[0], y: r[1] + 30, w, h };
  }

  function settle(s) {
    band.innerHTML = "";
    band.hidden = false;
    const wrap = Fab.el("div", { cls: "rs-float", x: s.x, y: s.y, w: s.w, h: s.h, parent: band });
    Fab.el("img", { src: "albums/rs/title.png", w: s.w, h: s.h, parent: wrap });
  }

  function play(intro, cb) {
    clear();
    done = false;
    let spotNow = null;
    const finish = () => {
      if (done) return;
      done = true;
      T.stop();
      settle(spotNow || landing());
      cb.done();
    };

    intro.classList.add("fab");
    const world = Fab.el("div", { cls: "fab-abs", w: 1080, h: 1080, parent: intro,
      style: { left: "50%", top: "50%", transform: "translate(-50%, -50%)", opacity: "0" } });
    const cover = Fab.el("img", { src: "albums/rubber-soul.jpg", cls: "fab-abs", w: 1080, h: 1080, parent: world });
    const title = Fab.el("img", { src: "albums/rs/title.png", cls: "fab-abs",
      x: TITLE[0], y: TITLE[1], w: TITLE[2], h: TITLE[3], parent: world, style: { transformOrigin: "50% 100%" } });

    T.later(finish, 9000);
    Fab.loaded([cover, title]).then(() => {
      if (done) return;
      T.stop();
      T.later(finish, 12000);
      const c = "translate(-50%, -50%) ";
      // squashed flat -> rubbery wobble -> its real stretched look
      T.track(world.animate([
        { opacity: 0, transform: c + "scale(1.35, 0.55) skewX(0deg)" },
        { opacity: 1, transform: c + "scale(1.3, 0.6) skewX(0deg)", offset: 0.1 },
        { transform: c + "scale(0.78, 1.22) skewX(-10deg)", offset: 0.3 },
        { transform: c + "scale(1.15, 0.86) skewX(7deg)", offset: 0.47 },
        { transform: c + "scale(0.92, 1.08) skewX(-4deg)", offset: 0.62 },
        { transform: c + "scale(1.04, 0.97) skewX(2deg)", offset: 0.76 },
        { transform: c + "scale(0.99, 1.01) skewX(-0.5deg)", offset: 0.88 },
        { opacity: 1, transform: c + "scale(1, 1) skewX(0deg)" },
      ], { duration: 2600, easing: "ease-in-out", fill: "forwards" }));
      let t = 2800;
      // the lettering peels off with a boing
      T.track(title.animate([
        { transform: `translate(${TITLE[0]}px, ${TITLE[1]}px) scale(1, 1)` },
        { transform: `translate(${TITLE[0]}px, ${TITLE[1] + 10}px) scale(1.12, 0.84)`, offset: 0.25 },
        { transform: `translate(${TITLE[0]}px, ${TITLE[1] - 40}px) scale(0.92, 1.12)`, offset: 0.55 },
        { transform: `translate(${TITLE[0]}px, ${TITLE[1] - 20}px) scale(1.04, 0.97)`, offset: 0.8 },
        { transform: `translate(${TITLE[0]}px, ${TITLE[1] - 24}px) scale(1, 1)` },
      ], { duration: 700, delay: t, easing: "ease-out", fill: "forwards" }));
      t += 800;

      // the cover grows into the background while the lettering bounces to its corner
      spotNow = landing();
      Fab.blendOut(T, intro, world, t, 1300);
      T.later(cb.reveal, t + 300);
      // move the lettering out of the growing world onto the screen, then bounce it down
      T.later(() => {
        if (done) return;
        const r = title.getBoundingClientRect(), st = document.getElementById("stage").getBoundingClientRect();
        const k = st.width / Fab.W;
        const fx = (r.left - st.left) / k, fy = (r.top - st.top) / k, fw = r.width / k;
        title.remove();
        const fly = Fab.el("img", { src: "albums/rs/title.png", cls: "fab-abs", w: TITLE[2], h: TITLE[3],
          parent: intro, style: { transformOrigin: "0 0" } });
        const s = spotNow, s0 = fw / TITLE[2];
        T.track(fly.animate([
          { transform: `translate(${fx}px, ${fy}px) scale(${s0})` },
          { transform: `translate(${(fx + s.x) / 2}px, ${Math.min(fy, s.y) - 140}px) scale(${(s0 + SIZE) / 2}) rotate(-8deg)`, offset: 0.45 },
          { transform: `translate(${s.x}px, ${s.y}px) scale(${SIZE * 1.1}, ${SIZE * 0.85})`, offset: 0.82 },
          { transform: `translate(${s.x}px, ${s.y}px) scale(${SIZE})` },
        ], { duration: 1100, easing: "ease-in-out", fill: "forwards" }));
        T.later(finish, 1150);
      }, t + 150);
    });

    return { skip: finish };
  }

  SPECIALS.rs = { play, clear };
})();
