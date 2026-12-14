// Builds the menu from config.js and handles the remote.
// Arrow keys = D-pad, Enter = OK, Escape/Backspace = Back (jumps to the first tile).

(function () {
  const STAGE_W = 1920, STAGE_H = 1080;
  const stage = document.getElementById("stage");
  const rowsEl = document.getElementById("rows");
  const toastEl = document.getElementById("toast");

  const rows = MENU.rows.filter(r => r.tiles && r.tiles.length);
  const tileEls = [];   // tileEls[row][col] = element
  const trackEls = [];  // the scrolling strip for each row
  const lastCol = [];   // which tile each row had focused last
  let focus = { row: 0, col: 0 };

  // ---------- build ----------
  document.getElementById("title").textContent = MENU.title || "";

  rows.forEach((row, r) => {
    const rowEl = document.createElement("section");
    rowEl.className = "row";

    const h = document.createElement("h2");
    h.textContent = row.title || "";
    rowEl.appendChild(h);

    const track = document.createElement("div");
    track.className = "track";
    tileEls[r] = [];
    lastCol[r] = 0;

    row.tiles.forEach((tile, c) => {
      const el = document.createElement("div");
      el.className = "tile";
      el.textContent = tile.label;
      el.addEventListener("click", () => { setFocus(r, c); activate(); });
      track.appendChild(el);
      tileEls[r].push(el);
    });

    rowEl.appendChild(track);
    rowsEl.appendChild(rowEl);
    trackEls[r] = track;
  });

  // ---------- focus ----------
  function setFocus(r, c) {
    tileEls[focus.row]?.[focus.col]?.classList.remove("focused");
    focus = { row: r, col: c };
    lastCol[r] = c;
    const el = tileEls[r][c];
    el.classList.add("focused");
    keepInView(trackEls[r], el, "x");
    keepInView(rowsEl, trackEls[r].parentElement, "y");
  }

  // Scrolls `box` just enough to show `el` (plus a margin).
  function keepInView(box, el, axis) {
    const pad = axis === "x" ? 96 : 24;
    const start = (axis === "x" ? el.offsetLeft : el.offsetTop) - pad;
    const end = (axis === "x" ? el.offsetLeft + el.offsetWidth : el.offsetTop + el.offsetHeight) + pad;
    const pos = axis === "x" ? box.scrollLeft : box.scrollTop;
    const size = axis === "x" ? box.clientWidth : box.clientHeight;
    let next = pos;
    if (start < pos) next = start;
    else if (end > pos + size) next = end - size;
    if (axis === "x") box.scrollLeft = next; else box.scrollTop = next;
  }

  function move(dRow, dCol) {
    let { row, col } = focus;
    if (dCol) {
      col = Math.max(0, Math.min(tileEls[row].length - 1, col + dCol));
    } else {
      row = Math.max(0, Math.min(rows.length - 1, row + dRow));
      if (row === focus.row) return;
      col = Math.min(lastCol[row], tileEls[row].length - 1);
    }
    if (row !== focus.row || col !== focus.col) setFocus(row, col);
  }

  function activate() {
    const tile = rows[focus.row].tiles[focus.col];
    const msg = TV.run(tile);
    if (msg) toast(msg);
  }

  function back() {
    setFocus(0, 0);
  }

  // ---------- remote / keyboard ----------
  document.addEventListener("keydown", e => {
    switch (e.key) {
      case "ArrowUp":    move(-1, 0); break;
      case "ArrowDown":  move(1, 0); break;
      case "ArrowLeft":  move(0, -1); break;
      case "ArrowRight": move(0, 1); break;
      case "Enter":
      case " ":          activate(); break;
      case "Escape":
      case "Backspace":
      case "GoBack":     back(); break;
      default: return;
    }
    e.preventDefault();
  });

  // ---------- clock ----------
  function tick() {
    const now = new Date();
    document.getElementById("time").textContent =
      now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    document.getElementById("date").textContent =
      now.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });
  }
  tick();
  setInterval(tick, 1000);

  // ---------- toast ----------
  let toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.hidden = true; }, 2500);
  }

  // ---------- scale the 1920x1080 stage to fit any screen ----------
  // Uses the page's real visible size. (On the box, innerWidth alone can be wrong
  // while the app is still starting, which made the menu show up zoomed in.)
  function screenSize() {
    const d = document.documentElement;
    const w = Math.min(d.clientWidth || innerWidth, innerWidth || d.clientWidth);
    const h = Math.min(d.clientHeight || innerHeight, innerHeight || d.clientHeight);
    return { w, h };
  }
  function fit() {
    const { w, h } = screenSize();
    if (!w || !h) return;
    const s = Math.min(w / STAGE_W, h / STAGE_H);
    stage.style.transform = `scale(${s})`;
    stage.style.left = `${(w - STAGE_W * s) / 2}px`;
    stage.style.top = `${(h - STAGE_H * s) / 2}px`;
    debugInfo(w, h, s);
  }
  addEventListener("resize", fit);
  addEventListener("load", fit);
  setTimeout(fit, 300);
  setTimeout(fit, 1500);
  fit();

  // TEMPORARY: on the box, show screen-size numbers in a corner so we can
  // see what the TV reports. Remove once the scaling is confirmed right.
  function debugInfo(w, h, s) {
    if (!window.TV || !TV.onBox) return;
    let el = document.getElementById("debug");
    if (!el) {
      el = document.createElement("div");
      el.id = "debug";
      el.style.cssText = "position:fixed;left:8px;bottom:8px;z-index:99;font:14px monospace;" +
        "color:#ff0;background:rgba(0,0,0,.7);padding:4px 8px;border-radius:4px";
      document.body.appendChild(el);
    }
    el.textContent = `inner ${innerWidth}x${innerHeight} | client ${document.documentElement.clientWidth}x` +
      `${document.documentElement.clientHeight} | screen ${screen.width}x${screen.height} | ` +
      `dpr ${devicePixelRatio} | scale ${s.toFixed(3)}`;
  }

  // Used by the on-screen test remote (remote.js).
  window.Menu = { home: back, toast };

  if (rows.length) setFocus(0, 0);
})();
