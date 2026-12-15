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
      el.className = "tile intro";
      el.style.setProperty("--i", c);            // stagger for the load-in animation
      const art = logoFor(tile);
      if (art) {
        el.classList.add("has-logo");
        if (art.dark) el.classList.add("dark");
        if (art.textLogo) el.classList.add("text-logo");
        el.style.background = art.bg;
        const logo = document.createElement("div");
        logo.className = "logo";
        logo.innerHTML = art.svg;
        el.appendChild(logo);
      }
      const label = document.createElement("span");
      label.className = "label";
      label.textContent = tile.label;
      el.appendChild(label);
      // On the box: flag app tiles whose app isn't installed (or whose package name is wrong).
      if (tile.app && TV.onBox && typeof AndroidTV.isInstalled === "function"
          && !AndroidTV.isInstalled(tile.app)) {
        el.classList.add("missing");
        const note = document.createElement("span");
        note.className = "tile-note";
        note.textContent = "Not installed";
        el.appendChild(note);
      }
      el.addEventListener("click", () => { setFocus(r, c); activate(); });
      track.appendChild(el);
      tileEls[r].push(el);
    });

    rowEl.appendChild(track);
    rowsEl.appendChild(rowEl);
    trackEls[r] = track;
  });

  // The slide-in plays once per album intro; after that the class is dropped so
  // focus changes can't restart it.
  rowsEl.addEventListener("animationend", e => {
    if (e.animationName === "tilein") e.target.classList.remove("intro");
  });
  function resetTiles() {           // used when switching album: slide in again
    tileEls.flat().forEach(t => t.classList.remove("intro"));
    void rowsEl.offsetWidth;
    tileEls.flat().forEach(t => t.classList.add("intro"));
  }

  // ---------- focus ----------
  function setFocus(r, c) {
    tileEls[focus.row]?.[focus.col]?.classList.remove("focused", "intro");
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
    if (tile.page) { location.href = tile.page; return; }
    if (tile.appList) { openAppList(); return; }
    if (tile.shuffle) { if (window.Profile) Profile.shuffle(); return; }
    const msg = TV.run(tile);
    if (msg) toast(msg);
  }

  function back() {
    if (list.open) { closeAppList(); return; }
    setFocus(0, 0);
  }

  // ---------- "Installed apps" screen ----------
  // Lists every app on the box with its package name (what config.js needs).
  // OK opens the highlighted app, Back closes the list.
  const list = { open: false, items: [], sel: 0, el: null };
  const LIST_ROWS = 11;

  function openAppList() {
    let apps;
    if (TV.onBox && typeof AndroidTV.listApps === "function") {
      try { apps = JSON.parse(AndroidTV.listApps()); } catch (e) { apps = []; }
    } else if (TV.onBox) {
      toast("Update the TV Menu app to use this");
      return;
    } else {
      apps = [  // PC preview: sample rows only
        { label: "(sample) YouTube", pkg: "com.google.android.youtube.tv" },
        { label: "(sample) Netflix", pkg: "com.netflix.ninja" },
        { label: "(sample) Spotify", pkg: "com.spotify.tv.android" },
      ];
    }
    list.items = apps;
    list.sel = 0;
    list.open = true;
    list.el = document.createElement("div");
    list.el.id = "applist";
    stage.appendChild(list.el);
    drawAppList();
  }

  function closeAppList() {
    list.open = false;
    list.el?.remove();
    list.el = null;
  }

  function drawAppList() {
    const { items, sel } = list;
    const top = Math.max(0, Math.min(sel - Math.floor(LIST_ROWS / 2), items.length - LIST_ROWS));
    const shown = items.slice(top, top + LIST_ROWS);
    list.el.innerHTML = "";
    const h = document.createElement("h2");
    h.textContent = `Installed apps (${items.length})  \u2014  OK opens, Back closes`;
    list.el.appendChild(h);
    shown.forEach((a, i) => {
      const row = document.createElement("div");
      row.className = "applist-row" + (top + i === sel ? " sel" : "");
      const name = document.createElement("span");
      name.textContent = a.label;
      const pkg = document.createElement("span");
      pkg.className = "pkg";
      pkg.textContent = a.pkg;
      row.append(name, pkg);
      list.el.appendChild(row);
    });
    if (!items.length) {
      const none = document.createElement("div");
      none.textContent = "No apps found";
      list.el.appendChild(none);
    }
  }

  function listKey(key) {
    const n = list.items.length;
    if (key === "ArrowUp") list.sel = Math.max(0, list.sel - 1);
    else if (key === "ArrowDown") list.sel = Math.min(n - 1, list.sel + 1);
    else if (key === "Enter" || key === " ") {
      const a = list.items[list.sel];
      if (a) {
        const msg = TV.run({ label: a.label, app: a.pkg });
        if (msg) toast(msg);
      }
      return true;
    } else if (key === "Escape" || key === "Backspace" || key === "GoBack") {
      closeAppList();
      return true;
    } else if (key !== "ArrowLeft" && key !== "ArrowRight") return false;
    drawAppList();
    return true;
  }

  // ---------- remote / keyboard ----------
  document.addEventListener("keydown", e => {
    if (list.open) {
      if (listKey(e.key)) e.preventDefault();
      return;
    }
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
  function toast(msg, ms = 2500) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.hidden = true; }, ms);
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
  }
  addEventListener("resize", fit);
  addEventListener("load", fit);
  setTimeout(fit, 300);
  setTimeout(fit, 1500);
  fit();

  // Used by the on-screen test remote (remote.js).
  window.Menu = { home: back, toast, resetTiles };

  if (rows.length) setFocus(0, 0);

  // On the box: show anything the app recorded last time (a crash, a failed
  // update, or the Home helper switching on) so it can be photographed.
  if (window.TV && TV.onBox && typeof AndroidTV.lastProblem === "function") {
    const p = AndroidTV.lastProblem();
    if (p) toast(p, 15000);
  }
})();
