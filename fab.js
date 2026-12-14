// Shared bits for the album intros written after Help! (rs.js, rev.js, sgt.js, mmt.js,
// white.js, ys.js, abbey.js, lib.js). Each of those registers itself in window.SPECIALS
// under the "special" name used in albums.js; profile.js plays and clears them.

(function () {
  const W = 1920, H = 1080;
  const X0 = (W - 1080) / 2;                       // left edge of a centred 1080 cover
  const BG = 2000;                                 // the menu background cover is 2000px

  const overlaps = (a, b, pad = 0) =>
    a[0] < b[2] + pad && b[0] < a[2] + pad && a[1] < b[3] + pad && b[1] < a[3] + pad;
  const menu = () => (window.PPM ? PPM.menuRects() : []);

  // timers and animations that can all be stopped at once
  function tracker() {
    const t = { timers: [], anims: [] };
    t.later = (fn, ms) => t.timers.push(setTimeout(fn, ms));
    t.track = a => (t.anims.push(a), a);
    t.stop = () => {
      t.timers.forEach(clearTimeout); t.timers = [];
      t.anims.forEach(a => { try { a.cancel(); } catch (e) {} }); t.anims = [];
    };
    return t;
  }

  // a full-screen layer on the menu: behind the title and tiles, or (front) in front of them
  function layer(id, front) {
    let el = document.getElementById(id);
    if (!el) {
      el = document.createElement("div");
      el.id = id;
      el.className = "fab-layer" + (front ? " front" : "");
      el.hidden = true;
      const stage = document.getElementById("stage");
      stage.insertBefore(el, document.getElementById(front ? "toast" : "topbar"));
    }
    return el;
  }

  // an absolutely placed element: el("img", {src, cls, x, y, w, h})
  function el(tag, o = {}) {
    const e = document.createElement(tag);
    if (o.cls) e.className = o.cls;
    if (o.src) { e.src = o.src; e.alt = ""; }
    const st = { position: "absolute", left: "0px", top: "0px" };
    if (o.w != null) st.width = o.w + "px";
    if (o.h != null) st.height = o.h + "px";
    if (o.x != null || o.y != null) st.transform = `translate(${o.x || 0}px, ${o.y || 0}px)`;
    Object.assign(e.style, st, o.style || {});
    if (o.parent) o.parent.appendChild(e);
    return e;
  }

  const loaded = list => Promise.all(list.map(im => new Promise(res => {
    if (typeof im === "string") { const i = new Image(); i.onload = i.onerror = res; i.src = im; return; }
    if (im.complete && im.naturalWidth) res(); else { im.addEventListener("load", res); im.addEventListener("error", res); }
  })));

  // a free w x h spot clear of the menu and of `avoid`; prefer "br" (bottom right),
  // "bottom", or "any"
  function spot(w, h, o = {}) {
    const m = menu(), avoid = o.avoid || [], pad = o.pad == null ? 20 : o.pad;
    let best = null, bestScore = -Infinity;
    for (let i = 0; i < (o.tries || 400); i++) {
      const x = 20 + Math.random() * (W - w - 40), y = 20 + Math.random() * (H - h - 40);
      const r = [x, y, x + w, y + h];
      if (m.some(q => overlaps(q, r))) continue;
      if (avoid.some(q => overlaps(q, r, pad))) continue;
      const score = o.prefer === "br" ? x + y * 1.5 : o.prefer === "bottom" ? y : Math.random();
      if (score > bestScore) { bestScore = score; best = r; }
    }
    return best;
  }

  // people standing on the bottom edge at random spots, all the same size (the biggest
  // that keeps every face clear of the menu). pieces: [{name, w, h, head:[l,t,r,b] in px}]
  function bottomSpots(pieces, sizes) {
    const m = menu();
    for (const size of sizes) {
      for (let attempt = 0; attempt < 80; attempt++) {
        const out = [];
        let ok = true;
        for (const p of pieces) {
          const w = p.w * size, h = p.h * size;
          let s = null;
          for (let tries = 0; tries < 60 && !s; tries++) {
            const x = 10 + Math.random() * (W - w - 20), y = H - h;
            const head = [x + p.head[0] * size, y + p.head[1] * size, x + p.head[2] * size, y + p.head[3] * size];
            const body = [x + w * 0.22, y + h * 0.2, x + w * 0.78, H];
            if (m.some(q => overlaps(q, head))) continue;
            if (out.some(o => overlaps(o.body, body, 6))) continue;
            s = { name: p.name, x, y, w, h, k: size, body };
          }
          if (!s) { ok = false; break; }
          out.push(s);
        }
        if (ok) return out;
      }
    }
    return null;
  }

  // the centred cover grows into the menu's background cover and fades, along with the
  // intro's black backdrop. cover: an element centred with translate(-50%, -50%).
  function blendOut(T, intro, cover, at, dur, from = 1) {
    const ease = "cubic-bezier(.45,0,.3,1)";
    if (cover) T.track(cover.animate([
      { transform: `translate(-50%, -50%) scale(${from})`, opacity: 1 },
      { transform: `translate(-50%, -50%) scale(${BG / 1080})`, opacity: 0 },
    ], { duration: dur, delay: at, easing: ease, fill: "forwards" }));
    const bg = getComputedStyle(intro).backgroundColor || "rgb(0,0,0)";
    T.track(intro.animate([{ backgroundColor: bg }, { backgroundColor: "rgba(0,0,0,0)" }],
                          { duration: dur, delay: at, easing: ease, fill: "forwards" }));
  }

  // a centred 1080 cover for the intro
  function cover(intro, src) {
    return el("img", { src, cls: "fab-cover", parent: intro, w: 1080, h: 1080,
                       style: { left: "50%", top: "50%", transform: "translate(-50%, -50%)" } });
  }

  window.Fab = { W, H, X0, BG, overlaps, menu, tracker, layer, el, loaded, spot, bottomSpots, blendOut, cover };
  window.SPECIALS = window.SPECIALS || {};
})();
