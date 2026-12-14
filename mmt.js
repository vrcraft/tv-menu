// Magical Mystery Tour special.
//
// Intro: the cover without its BEATLES stars and without its title. A big star appears
// over the top, spins, then drops down and bursts into a swarm of little stars that fly
// into the shape of BEATLES. The animals stay where they are. Then the rainbow fans up
// from the bottom and MAGICAL, then MYSTERY, then TOUR shoot out of it trailing a
// rainbow. The finished cover grows into the menu's background.
// Menu: little stars twinkle around the screen.
//
// Pieces from tools/prep_rest.py (albums/mmt/*).

(function () {
  const { X0 } = Fab;
  const P = {                                         // l, t, w, h on the cover
    beatles: [215, 278, 637, 136], magical: [242, 667, 287, 161], mystery: [533, 659, 296, 156],
    tour: [447, 768, 179, 88], rays: [247, 667, 577, 265],
  };
  const STARS = [[442,314],[548,327],[255,358],[685,358],[696,360],[814,329],[758,380],[421,351],[368,381],[432,330],[582,291],[434,322],[531,309],[446,351],[766,387],[274,386],[807,377],[470,283],[676,348],[384,321],[687,343],[783,318],[530,353],[347,296],[426,343],[799,314],[720,377],[533,351],[310,375],[305,363],[339,365],[392,298],[490,357],[228,313],[645,366],[233,349],[791,401],[772,322],[238,367],[635,345],[791,404],[816,388],[442,321],[661,364],[555,311],[777,325],[604,342],[275,318],[651,375],[432,301],[282,395],[619,362],[353,322],[680,313],[471,320],[324,294],[566,281],[531,343],[356,354],[371,292],[292,342],[837,335],[554,337],[641,282],[746,309],[392,358],[578,294],[350,288],[797,348],[727,379],[470,305],[798,400],[770,339],[549,307],[624,362],[445,284],[736,346],[621,318],[374,332],[363,355],[775,373],[440,283],[492,313],[818,395],[610,352],[533,288],[344,306],[308,368],[815,400],[764,379]];
  const COLORS = ["#ffe14a", "#ff4fa3", "#4fd1ff", "#7dff6a", "#ff8a3d", "#b98cff"];
  const RAINBOW = ["#ff2a2a", "#ff9a00", "#ffe600", "#2ecc40", "#1e90ff", "#9b30ff"];
  const BASE = [535, 930];                            // where the rainbow fans out from
  const T = Fab.tracker();
  const band = Fab.layer("mmtband");
  let done = false;

  function clear() {
    T.stop();
    band.hidden = true;
    band.innerHTML = "";
  }

  function star(parent, size, color, cls = "mmt-star") {
    return Fab.el("div", { cls, w: size, h: size, parent, style: { background: color } });
  }

  function twinkles() {
    band.innerHTML = "";
    band.hidden = false;
    const menu = Fab.menu();
    for (let i = 0; i < 26; i++) {
      const s = 10 + Math.random() * 16;
      let x, y, tries = 0;
      do { x = Math.random() * (Fab.W - s); y = Math.random() * (Fab.H - s); tries++; }
      while (tries < 30 && menu.some(m => Fab.overlaps(m, [x, y, x + s, y + s], 6)));
      const st = star(band, s, COLORS[i % COLORS.length], "mmt-star mmt-twinkle");
      st.style.left = x + "px"; st.style.top = y + "px";
      st.style.animationDelay = `${-Math.random() * 3}s`;
      st.style.animationDuration = `${2 + Math.random() * 2.5}s`;
    }
  }

  function piece(parent, name) {
    const [x, y, w, h] = P[name];
    return Fab.el("img", { src: `albums/mmt/${name}.png`, cls: "fab-abs", x, y, w, h, parent, style: { opacity: "0" } });
  }

  // a rainbow trail: six coloured copies stacked behind, shrinking to nothing
  const trail = (dx, dy, k) => RAINBOW.map(c => `drop-shadow(${dx * k}px ${dy * k}px 0 ${c})`).join(" ");

  function play(intro, cb) {
    clear();
    done = false;
    const finish = () => {
      if (done) return;
      done = true;
      T.stop();
      twinkles();
      cb.done();
    };

    intro.classList.add("fab");
    const world = Fab.el("div", { cls: "fab-abs", w: 1080, h: 1080, parent: intro,
      style: { left: "50%", top: "50%", transform: "translate(-50%, -50%)", opacity: "0" } });
    const clean = Fab.el("img", { src: "albums/mmt/clean.jpg", cls: "fab-abs", w: 1080, h: 1080, parent: world });
    const rays = piece(world, "rays");
    const beatles = piece(world, "beatles");
    const words = ["magical", "mystery", "tour"].map(n => piece(world, n));
    const full = Fab.el("img", { src: "albums/magical-mystery-tour.jpg", cls: "fab-abs", w: 1080, h: 1080,
      parent: world, style: { opacity: "0" } });

    T.later(finish, 9000);
    Fab.loaded([clean, rays, beatles, ...words, full]).then(() => {
      if (done) return;
      T.stop();
      T.later(finish, 15000);
      T.track(world.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, fill: "forwards" }));
      let t = 500;

      // the big star: appears, spins, then drops into the middle of where BEATLES goes
      const big = star(world, 320, "#ffe14a", "mmt-star mmt-big");
      const bx = 375, by = 60, cx = 535 - 160, cy = 345 - 160;
      T.track(big.animate([
        { transform: `translate(${bx}px, ${by}px) scale(0) rotate(0deg)`, opacity: 1 },
        { transform: `translate(${bx}px, ${by}px) scale(1.15) rotate(200deg)`, offset: 0.35 },
        { transform: `translate(${bx}px, ${by}px) scale(1) rotate(260deg)`, offset: 0.55 },
        { transform: `translate(${cx}px, ${cy}px) scale(0.35) rotate(520deg)`, opacity: 1 },
      ], { duration: 1500, delay: t, easing: "ease-in-out", fill: "both" }));
      t += 1500;
      T.track(big.animate([{ opacity: 1, transform: `translate(${cx}px, ${cy}px) scale(0.35)` },
                           { opacity: 0, transform: `translate(${cx}px, ${cy}px) scale(1.6)` }],
                          { duration: 260, delay: t, fill: "forwards" }));

      // burst: the little stars fly out and land in the BEATLES letters
      const small = STARS.map((p, i) => {
        const s = star(world, 22, COLORS[i % COLORS.length]);
        const ang = Math.random() * Math.PI * 2, r = 160 + Math.random() * 260;
        const mx = 535 + Math.cos(ang) * r, my = 345 + Math.sin(ang) * r * 0.6;
        T.track(s.animate([
          { transform: `translate(${524}px, ${334}px) scale(0.3) rotate(0deg)`, opacity: 0 },
          { transform: `translate(${mx - 11}px, ${my - 11}px) scale(1.2) rotate(180deg)`, opacity: 1, offset: 0.45 },
          { transform: `translate(${p[0] - 11}px, ${p[1] - 11}px) scale(1) rotate(360deg)`, opacity: 1 },
        ], { duration: 1100, delay: t + (i % 30) * 18, easing: "cubic-bezier(.3,.6,.4,1)", fill: "both" }));
        return s;
      });
      t += 1100 + 30 * 18 + 100;
      T.track(beatles.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350, delay: t, fill: "forwards" }));
      small.forEach(s => T.track(s.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, delay: t + 150, fill: "forwards" })));
      t += 550;

      // the rainbow fans up from the bottom...
      T.track(rays.animate([
        { opacity: 1, clipPath: "inset(100% 0 0 0)", transform: `translate(${P.rays[0]}px, ${P.rays[1]}px)` },
        { opacity: 1, clipPath: "inset(0% 0 0 0)", transform: `translate(${P.rays[0]}px, ${P.rays[1]}px)` },
      ], { duration: 700, delay: t, easing: "ease-out", fill: "forwards" }));
      t += 350;
      // ...and MAGICAL, MYSTERY, TOUR shoot out of it trailing a rainbow
      ["magical", "mystery", "tour"].forEach((n, i) => {
        const [x, y, w, h] = P[n];
        const sx = BASE[0] - w / 2, sy = BASE[1] - h / 2;
        const dx = sx - x, dy = sy - y, len = Math.hypot(dx, dy) || 1;
        const ux = dx / len * 14, uy = dy / len * 14;      // trail points back towards the base
        T.track(words[i].animate([
          { opacity: 0, transform: `translate(${sx}px, ${sy}px) scale(0.15)`, filter: trail(ux, uy, 1) },
          { opacity: 1, transform: `translate(${(x + sx) / 2}px, ${(y + sy) / 2 - 40}px) scale(0.8)`, filter: trail(ux, uy, 1.4), offset: 0.55 },
          { opacity: 1, transform: `translate(${x}px, ${y - 12}px) scale(1.06)`, filter: trail(ux, uy, 0.5), offset: 0.85 },
          { opacity: 1, transform: `translate(${x}px, ${y}px) scale(1)`, filter: trail(ux, uy, 0) },
        ], { duration: 800, delay: t + i * 520, easing: "ease-out", fill: "forwards" }));
      });
      t += 2 * 520 + 800 + 450;

      T.later(() => { full.style.opacity = "1"; }, t);    // swap to the real cover (looks the same)
      t += 150;
      Fab.blendOut(T, intro, world, t, 1300);
      T.later(cb.reveal, t + 300);
      T.later(finish, t + 1300);
    });

    return { skip: finish };
  }

  SPECIALS.mmt = { play, clear };
})();
