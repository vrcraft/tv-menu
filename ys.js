// Yellow Submarine special.
//
// Intro: the cover, then its submarine pops out and zooms off the right side. A huge
// Yellow Submarine sweeps in from the left across the whole screen with John, Paul,
// George and Ringo looking out of its portholes. The menu is revealed behind it as it
// passes, and as it goes by each porthole pops off and flies to a random spot. Then a
// submarine flies in and lands in the middle of the background.
// Menu: the submarine bobs in the middle of a sea-blue background, and the four
// portholes float around the screen clear of the title, clock and tiles.
//
// Pictures: albums/ys/big.png (the big sub), albums/ys/<name>.png (the portholes, from
// the Pictures folder) and albums/ys/clean.jpg + sub.png (the cover and its sub, from
// tools/prep_rest.py).

(function () {
  const { X0, W, H } = Fab;
  const SUB = [184, 719, 395, 169];                 // the cover's submarine: l, t, w, h
  const BIG = { w: 1861, h: 1047, k: 1.2, top: -100 };
  const WINDOWS = [[1216, 704], [1304, 704], [1394, 704], [1480, 704]];   // red porthole centres on big.png
  const NAMES = ["john", "paul", "george", "ringo"];
  const PORT = 104, LAND = [170, 150, 130];         // porthole size on the sub / sizes on the menu
  const SWEEP = 3400;
  const T = Fab.tracker();
  const band = Fab.layer("ysband");
  let done = false;

  function clear() {
    T.stop();
    band.hidden = true;
    band.innerHTML = "";
    const bg = document.querySelector("#albumbg .ys-bg");
    if (bg) bg.remove();
  }

  function spots() {
    for (const size of LAND) {
      for (let a = 0; a < 30; a++) {
        const out = [];
        for (const n of NAMES) {
          const r = Fab.spot(size, size, { avoid: out.map(o => o.r), pad: 25, tries: 300 });
          if (!r) break;
          out.push({ name: n, r, size });
        }
        if (out.length === NAMES.length) return out;
      }
    }
    return null;
  }

  function background(animate) {
    let bg = document.querySelector("#albumbg .ys-bg");
    if (!bg) {
      bg = Fab.el("div", { cls: "ys-bg", parent: document.getElementById("albumbg"), style: { inset: "0" } });
      Fab.el("img", { src: "albums/ys/big.png", cls: "ys-bgsub", parent: bg,
        style: { left: "50%", top: "50%", width: "900px", height: "506px", margin: "-253px 0 0 -450px" } });
    }
    const sub = bg.querySelector(".ys-bgsub");
    if (animate) T.track(sub.animate([
      { transform: "translate(-1500px, -700px) scale(0.25) rotate(-25deg)", opacity: 0 },
      { transform: "translate(-500px, -300px) scale(0.6) rotate(-10deg)", opacity: 1, offset: 0.45 },
      { transform: "translate(0, 40px) scale(1.04) rotate(4deg)", offset: 0.8 },
      { transform: "translate(0, 0) scale(1) rotate(0deg)" },
    ], { duration: 1500, easing: "ease-out" }));
  }

  function settle(list) {
    band.innerHTML = "";
    band.hidden = false;
    (list || []).forEach((s, i) => {
      const img = Fab.el("img", { src: `albums/ys/${s.name}.png`, cls: "ys-port", w: s.size, h: s.size, parent: band,
        style: { left: s.r[0] + "px", top: s.r[1] + "px" } });
      img.style.animationDelay = `${-i * 1.3}s`;
    });
  }

  function play(intro, cb) {
    clear();
    done = false;
    let list = null;
    const finish = () => {
      if (done) return;
      done = true;
      T.stop();
      background(false);
      settle(list || spots());
      cb.done();
    };

    intro.classList.add("fab", "ys");
    const backdrop = Fab.el("div", { cls: "fab-abs ys-backdrop", w: W, h: H, parent: intro });
    const world = Fab.el("div", { cls: "fab-abs", w: 1080, h: 1080, parent: intro,
      style: { left: "50%", top: "50%", transform: "translate(-50%, -50%)", opacity: "0" } });
    const clean = Fab.el("img", { src: "albums/ys/clean.jpg", cls: "fab-abs", w: 1080, h: 1080, parent: world });
    const sub = Fab.el("img", { src: "albums/ys/sub.png", cls: "fab-abs", x: SUB[0], y: SUB[1], w: SUB[2], h: SUB[3],
      parent: world, style: { transformOrigin: "50% 50%" } });
    const bw = BIG.w * BIG.k, bh = BIG.h * BIG.k;
    const big = Fab.el("img", { src: "albums/ys/big.png", cls: "fab-abs", w: bw, h: bh, parent: intro,
      style: { visibility: "hidden" } });
    const ports = NAMES.map(n => Fab.el("img", { src: `albums/ys/${n}.png`, cls: "fab-abs ys-port-fly",
      w: PORT, h: PORT, parent: intro, style: { visibility: "hidden" } }));

    T.later(finish, 9000);
    Fab.loaded([clean, sub, big, ...ports, "albums/ys/big.png"]).then(() => {
      if (done) return;
      T.stop();
      T.later(finish, 15000);
      T.track(world.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, fill: "forwards" }));
      let t = 900;
      // the cover's submarine pops out and zooms off to the right
      const at = (dx, dy, s, r) => `translate(${SUB[0] + dx}px, ${SUB[1] + dy}px) scale(${s}) rotate(${r}deg)`;
      T.track(sub.animate([
        { transform: at(0, 0, 1, 0) },
        { transform: at(0, -20, 1.35, -4), offset: 0.3 },
        { transform: at(-60, -30, 1.25, -6), offset: 0.45 },
        { transform: at(1500, -260, 1.1, -12) },
      ], { duration: 1500, delay: t, easing: "cubic-bezier(.5,0,.8,.6)", fill: "forwards" }));
      t += 1600;

      // the big submarine sweeps across from the left
      const xs = -bw - 40, xe = W + 40, y = BIG.top;
      const subX = ms => xs + (xe - xs) * ms / SWEEP;
      T.later(() => { big.style.visibility = "visible"; }, t);
      T.track(big.animate([{ transform: `translate(${xs}px, ${y}px)` }, { transform: `translate(${xe}px, ${y}px)` }],
                          { duration: SWEEP, delay: t, easing: "linear", fill: "both" }));
      // the menu shows behind it: the cover and the black backdrop are cut away left of its middle
      const mid = bw * 0.5;
      [backdrop, world].forEach(e => {
        const off = e === world ? X0 : 0;
        T.track(e.animate([
          { clipPath: `inset(0 0 0 ${Math.max(0, xs + mid - off)}px)` },
          { clipPath: `inset(0 0 0 ${Math.max(0, xe + mid - off)}px)` },
        ], { duration: SWEEP, delay: t, easing: "linear", fill: "forwards" }));
      });
      intro.style.background = "transparent";
      T.later(cb.reveal, t + SWEEP * 0.45);

      // the portholes ride along, then pop off one by one and fly to their spots
      list = spots();
      const wy = y + WINDOWS[0][1] * BIG.k - PORT / 2;
      WINDOWS.forEach(([wx], i) => {
        const ox = wx * BIG.k - PORT / 2;
        const detach = Math.min(SWEEP - 200, Math.max(400, ((W * 0.62 - ox) - xs) / (xe - xs) * SWEEP));
        const s = list && list[i];
        const end = s ? `translate(${s.r[0] + (s.size - PORT) / 2}px, ${s.r[1] + (s.size - PORT) / 2}px) scale(${s.size / PORT}) rotate(360deg)`
                      : `translate(${W + 200}px, ${wy}px)`;
        const FLY = 1100, total = detach + FLY;
        T.later(() => { ports[i].style.visibility = "visible"; }, t);
        T.track(ports[i].animate([
          { transform: `translate(${xs + ox}px, ${wy}px) scale(1) rotate(0deg)`, easing: "linear" },
          { transform: `translate(${subX(detach) + ox}px, ${wy}px) scale(1) rotate(0deg)`, offset: detach / total, easing: "ease-out" },
          { transform: `translate(${subX(detach) + ox + 60}px, ${wy - 220}px) scale(1.5) rotate(200deg)`, offset: (detach + FLY * 0.4) / total, easing: "ease-in-out" },
          { transform: end },
        ], { duration: total, delay: t, fill: "both" }));
      });
      t += SWEEP;

      // a submarine flies in and lands in the middle of the background
      T.later(() => { if (!done) background(true); }, t - 300);
      T.later(finish, t + 1300);
    });

    return { skip: finish };
  }

  SPECIALS.ys = { play, clear };
})();
