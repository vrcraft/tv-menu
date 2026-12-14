// The White Album special.
//
// Intro: an all-white screen. "The BEATLES" types itself onto it letter by letter with
// a blinking cursor, then a serial number stamps on underneath and counts up fast like
// a counter. The white page then grows into the menu's background.
// Menu: a little white card in a free corner keeps the typed title and the number,
// with the cursor still blinking.

(function () {
  const { X0 } = Fab;
  const TEXT = [532, 634, 264, 40];                 // l, t, w, h of "The BEATLES" on the cover
  const ENDS = [556, 578, 601, 617, 641, 668, 694, 718, 742, 768, 796];   // right edge after each letter
  const NUM = [700, 930];                           // where the number goes on the cover
  const CARD = [330, 120];
  const T = Fab.tracker();
  const band = Fab.layer("whiteband");
  let done = false, serial = 1;

  function clear() {
    T.stop();
    band.hidden = true;
    band.innerHTML = "";
  }

  const fmt = n => "No. " + String(n).padStart(7, "0");

  function typed(parent, x, y, w) {
    const t = Fab.el("div", { cls: "white-text", x, y, w, h: TEXT[3], parent,
      style: { backgroundPosition: `${-TEXT[0]}px ${-TEXT[1]}px` } });
    return t;
  }

  function card(s) {
    band.innerHTML = "";
    band.hidden = false;
    const c = Fab.el("div", { cls: "white-card", x: s[0], y: s[1], w: CARD[0], h: CARD[1], parent: band });
    typed(c, 22, 18, TEXT[2]);
    Fab.el("div", { cls: "white-cursor blink", x: 22 + TEXT[2] + 4, y: 22, w: 3, h: 32, parent: c });
    const n = Fab.el("div", { cls: "white-num", x: 22, y: 70, parent: c });
    n.textContent = fmt(serial);
  }

  function play(intro, cb) {
    clear();
    done = false;
    serial = 1 + Math.floor(Math.random() * 99999);
    let where = null;
    const finish = () => {
      if (done) return;
      done = true;
      T.stop();
      card(where || Fab.spot(CARD[0], CARD[1], { prefer: "br" }) || [1540, 900]);
      cb.done();
    };

    intro.classList.add("fab", "white");
    const world = Fab.el("div", { cls: "fab-abs white-page", w: 1080, h: 1080, parent: intro,
      style: { left: "50%", top: "50%", transform: "translate(-50%, -50%)" } });
    const text = typed(world, TEXT[0], TEXT[1], TEXT[2]);
    text.style.clipPath = "inset(0 100% 0 0)";
    const cursor = Fab.el("div", { cls: "white-cursor", x: TEXT[0], y: TEXT[1] + 4, w: 3, h: 32, parent: world });
    const num = Fab.el("div", { cls: "white-num big", x: NUM[0], y: NUM[1], parent: world, style: { opacity: "0" } });
    num.textContent = fmt(0);

    T.later(finish, 9000);
    Fab.loaded(["albums/white-album.jpg"]).then(() => {
      if (done) return;
      T.stop();
      T.later(finish, 12000);
      let t = 700;
      cursor.classList.add("blink");
      T.later(() => cursor.classList.remove("blink"), t);
      ENDS.forEach((end, i) => {
        t += i === 3 ? 260 : 110 + Math.random() * 90;     // a little pause at the space
        T.later(() => {
          const shown = end - TEXT[0];
          text.style.clipPath = `inset(0 ${TEXT[2] - shown}px 0 0)`;
          cursor.style.transform = `translate(${end + 3}px, ${TEXT[1] + 4}px)`;
          text.animate([{ transform: `translate(${TEXT[0]}px, ${TEXT[1] + 1.5}px)` },
                        { transform: `translate(${TEXT[0]}px, ${TEXT[1]}px)` }], { duration: 90 });
        }, t);
      });
      t += 350;
      T.later(() => cursor.classList.add("blink"), t);
      // the serial number stamps on and counts up
      T.track(num.animate([
        { opacity: 0, transform: `translate(${NUM[0]}px, ${NUM[1]}px) scale(1.6)` },
        { opacity: 1, transform: `translate(${NUM[0]}px, ${NUM[1]}px) scale(1)` },
      ], { duration: 220, delay: t, easing: "ease-in", fill: "forwards" }));
      const COUNT = 1300, start = t + 200;
      for (let k = 0; k <= 26; k++) {
        T.later(() => {
          const p = k / 26;
          num.textContent = fmt(Math.round(serial * (1 - Math.pow(1 - p, 3))));
        }, start + COUNT * k / 26);
      }
      t = start + COUNT + 700;
      where = Fab.spot(CARD[0], CARD[1], { prefer: "br" }) || [1540, 900];
      Fab.blendOut(T, intro, world, t, 1300);
      T.later(cb.reveal, t + 300);
      T.later(finish, t + 1300);
    });

    return { skip: finish };
  }

  SPECIALS.white = { play, clear };
})();
