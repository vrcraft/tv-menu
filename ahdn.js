// A Hard Day's Night special intro: a slide puzzle.
//
// 1. The cover appears.
// 2. All 20 photos shuffle around the whole board, fast, sliding in straight puzzle
//    lines, for several rounds.
// 3. They all slide back home so the cover is in order again.
// 4. The cover grows to the size of the menu's background cover and fades into it.

(function () {
  const W = 1920, H = 1080;
  const COLS = [[23, 216], [234, 425], [443, 634], [653, 844], [865, 1057]];   // photo edges, cover pixels
  const ROWS = [[199, 387], [408, 596], [618, 806], [828, 1016]];
  const BLUE = "#024283";
  const BG_SIZE = 2000;                                 // the menu background cover is 2000px (style.css #albumbg img)
  const ROUNDS = 7;                                     // how many times everything gets mixed up
  const T = { fadeIn: 350, before: 400, round: 230, home: 520, pause: 220, blend: 1400 };

  let timers = [], anims = [], skipNow = null;
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const track = a => (anims.push(a), a);

  function clear() {
    timers.forEach(clearTimeout); timers = [];
    anims.forEach(a => { try { a.cancel(); } catch (e) {} }); anims = [];
    skipNow = null;
  }

  const slotXY = (c, r) => [COLS[c][0], ROWS[r][0]];

  function play(intro, cb) {
    clear();
    let done = false;
    const end = () => {
      if (done) return;
      done = true;
      clear();
      cb.done();
    };
    skipNow = end;

    intro.classList.add("ahdn");
    const world = document.createElement("div");
    world.className = "ahdn-world";
    const cover = document.createElement("img");
    cover.src = "albums/hard-days-night.jpg";
    cover.alt = "";
    const board = document.createElement("div");       // plain blue over the real photos
    board.className = "ahdn-board";
    Object.assign(board.style, { left: COLS[0][0] + "px", top: ROWS[0][0] + "px",
      width: COLS[4][1] - COLS[0][0] + "px", height: ROWS[3][1] - ROWS[0][0] + "px", background: BLUE });
    world.append(cover, board);

    // 20 photo tiles, each showing its own piece of the cover
    const tiles = [];
    ROWS.forEach((rr, r) => COLS.forEach((cc, c) => {
      const el = document.createElement("div");
      el.className = "ahdn-tile";
      Object.assign(el.style, { width: cc[1] - cc[0] + "px", height: rr[1] - rr[0] + "px",
        backgroundImage: "url(albums/hard-days-night.jpg)",
        backgroundPosition: `${-cc[0]}px ${-rr[0]}px`,
        transform: `translate(${cc[0]}px, ${rr[0]}px)` });
      tiles.push({ el, c, r });
      world.appendChild(el);
    }));
    world.style.opacity = "0";
    intro.appendChild(world);

    const camAt = s => `translate(${W / 2}px, ${H / 2}px) scale(${s}) translate(-540px, -540px)`;
    world.style.transform = camAt(1);

    later(end, 9000);                                   // cover too slow to load: skip to the menu
    const go = () => {
      if (done) return;
      timers.forEach(clearTimeout); timers = [];
      let t = 0;
      track(world.animate([{ opacity: 0 }, { opacity: 1 }], { duration: T.fadeIn, fill: "forwards" }));
      t += T.fadeIn + T.before;

      // Fast shuffle all over the board: each round every photo slides to a random
      // spot, moving in straight puzzle lines (across, then up/down, or the other way).
      const pos = tiles.map(tl => [tl.c, tl.r]);       // where each photo is now
      const shuffleRound = (targets, ms, at) => {
        tiles.forEach((tl, i) => {
          const [c0, r0] = pos[i], [c1, r1] = targets[i];
          if (c0 === c1 && r0 === r1) return;
          const [x0, y0] = slotXY(c0, r0), [x1, y1] = slotXY(c1, r1);
          const mid = Math.random() < 0.5 ? [x1, y0] : [x0, y1];
          const delay = at + Math.random() * ms * 0.25;
          track(tl.el.animate([
            { transform: `translate(${x0}px, ${y0}px)` },
            { transform: `translate(${mid[0]}px, ${mid[1]}px)`, offset: 0.5 },
            { transform: `translate(${x1}px, ${y1}px)` },
          ], { duration: ms, delay, easing: "cubic-bezier(.5,0,.5,1)", fill: "forwards" }));
          pos[i] = [c1, r1];
        });
      };
      const slots = [];
      ROWS.forEach((_, r) => COLS.forEach((_, c) => slots.push([c, r])));
      const randomOrder = () => {
        const o = slots.slice();
        for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
        return o;
      };
      for (let i = 0; i < ROUNDS; i++) {
        shuffleRound(randomOrder(), T.round, t);
        t += T.round * 1.1;
      }
      t += T.pause;
      shuffleRound(tiles.map(tl => [tl.c, tl.r]), T.home, t);   // everyone slides home
      t += T.home * 1.25 + T.pause;

      // grow to the background cover's size and melt into it
      const ease = "cubic-bezier(.45,0,.3,1)";
      track(world.animate([{ transform: camAt(1), opacity: 1 }, { transform: camAt(BG_SIZE / 1080), opacity: 0 }],
                          { duration: T.blend, delay: t, easing: ease, fill: "forwards" }));
      track(intro.animate([{ backgroundColor: "rgba(0,0,0,1)" }, { backgroundColor: "rgba(0,0,0,0)" }],
                          { duration: T.blend, delay: t, easing: ease, fill: "forwards" }));
      later(cb.reveal, t + T.blend * 0.35);
      later(end, t + T.blend);
    };
    cover.onload = () => (cover.decode ? cover.decode().catch(() => {}) : Promise.resolve()).then(go);
    cover.onerror = end;
    if (cover.complete && cover.naturalWidth) cover.onload();

    return { skip: () => skipNow && skipNow() };
  }

  window.AHDN = { play, clear };
})();
