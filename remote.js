// On-screen copy of the onn 4K Pro remote, for testing on the PC.
// Drag it by its body (not the buttons). Press R to hide/show it.
// It never appears on the onn box itself.

(function () {
  if (TV.onBox) return;

  const svg = s => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${s}</svg>`;
  const speaker = '<path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" stroke="none"/>';
  const I = {
    power:   svg('<path d="M12 3v9M6.3 6.3a8 8 0 1 0 11.4 0"/>'),
    star:    svg('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" fill="currentColor" stroke="none"/>'),
    profile: svg('<circle cx="12" cy="8" r="4" fill="currentColor" stroke="none"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z" fill="currentColor" stroke="none"/>'),
    mic:     svg('<rect x="9" y="3" width="6" height="11" rx="3" fill="#4285f4" stroke="none"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4" stroke="#ea4335"/>'),
    gear:    svg('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>'),
    back:    svg('<path d="M20 12H5M11 6l-6 6 6 6"/>'),
    home:    svg('<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z" fill="currentColor" stroke="none"/>'),
    tv:      svg('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 3l4 4 4-4"/>'),
    volUp:   svg(speaker + '<path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>'),
    volDown: svg(speaker + '<path d="M16 9a4 4 0 0 1 0 6"/>'),
    mute:    svg(speaker + '<path d="M16 9l5 6M21 9l-5 6"/>'),
    up:      svg('<path d="M6 15l6-6 6 6"/>'),
    down:    svg('<path d="M6 9l6 6 6-6"/>'),
  };

  // ---------- what each button does in the test ----------
  const key = k => () => document.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true }));
  const say = msg => () => Menu.toast(msg);
  const app = (label, pkg) => () => Menu.toast(TV.run({ label, app: pkg }));

  const ACTIONS = {
    power:     say("Power: turns the TV on/off (Google TV handles this, not the menu)"),
    star:      say("Star: a shortcut button you can assign in Google TV settings"),
    profile:   say("Profile: switches Google TV profiles"),
    mic:       say("Mic: Google voice search (handled by Google TV)"),
    settings:  () => Menu.toast(TV.run({ label: "Settings", settings: true })),
    up:        key("ArrowUp"),
    down:      key("ArrowDown"),
    left:      key("ArrowLeft"),
    right:     key("ArrowRight"),
    ok:        key("Enter"),
    back:      key("Escape"),
    home:      () => { Menu.home(); Menu.toast("Home: comes back to this menu once it's set as the home screen"); },
    live:      say("Live TV: opens Google TV's live channel guide"),
    freetv:    say("Free TV: opens Google TV's free channels"),
    volup:     say("Volume up: changes the TV's volume over HDMI"),
    voldown:   say("Volume down: changes the TV's volume over HDMI"),
    mute:      say("Mute: mutes the TV over HDMI"),
    chup:      say("Channel up: not used by the menu yet"),
    chdown:    say("Channel down: not used by the menu yet"),
    youtube:   app("YouTube", "com.google.android.youtube.tv"),
    netflix:   app("Netflix", "com.netflix.ninja"),
    disney:    app("Disney+", "com.disney.disneyplus"),
    paramount: app("Paramount+", "com.cbs.ott"),
  };

  // ---------- build ----------
  const b = (id, cls, inner) => `<button data-b="${id}" class="${cls}" tabindex="-1" title="${id}">${inner}</button>`;
  const el = document.createElement("div");
  el.id = "remote";
  el.innerHTML = `
    <div class="rm-line">${b("power", "rm-round rm-sm", I.power)}${b("star", "rm-round rm-sm", I.star)}</div>
    <div class="rm-line">${b("profile", "rm-round", I.profile)}${b("mic", "rm-round rm-white rm-big", I.mic)}${b("settings", "rm-round", I.gear)}</div>
    <div class="rm-dpad">
      ${b("up", "rm-zone up", "")}${b("down", "rm-zone down", "")}${b("left", "rm-zone left", "")}${b("right", "rm-zone right", "")}
      ${b("ok", "rm-ok", "")}
    </div>
    <div class="rm-line">${b("back", "rm-round", I.back)}${b("home", "rm-round rm-white rm-low", I.home)}${b("live", "rm-round", I.tv)}</div>
    ${b("freetv", "rm-pill", "Free TV")}
    <div class="rm-line">
      <div class="rm-rocker">${b("volup", "", I.volUp)}${b("voldown", "", I.volDown)}</div>
      ${b("mute", "rm-round rm-sm", I.mute)}
      <div class="rm-rocker">${b("chup", "", I.up)}${b("chdown", "", I.down)}</div>
    </div>
    <div class="rm-apps">
      ${b("youtube", "rm-yt", "YouTube")}${b("netflix", "rm-nf", "NETFLIX")}
      ${b("disney", "rm-dis", "Disney+")}${b("paramount", "rm-par", "Paramount+")}
    </div>
    <div class="rm-logo">onn</div>`;
  document.body.appendChild(el);

  // Buttons never take keyboard focus (so Enter on the keyboard still means OK).
  el.addEventListener("mousedown", e => e.preventDefault());

  el.addEventListener("click", e => {
    const btn = e.target.closest("button[data-b]");
    if (!btn) return;
    flash(btn);
    ACTIONS[btn.dataset.b]();
  });

  // Light up the matching remote button when the keyboard is used too.
  const KEY_TO_BUTTON = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
                          Enter: "ok", " ": "ok", Escape: "back", Backspace: "back" };
  document.addEventListener("keydown", e => {
    if (e.key === "r" || e.key === "R") { setHidden(!el.hidden); return; }
    const id = KEY_TO_BUTTON[e.key];
    if (id) flash(el.querySelector(`[data-b="${id}"]`));
  });

  function flash(btn) {
    btn.classList.add("pressed");
    setTimeout(() => btn.classList.remove("pressed"), 150);
  }

  // ---------- size, position, drag ----------
  const SAVE = "tvmenu.remote";
  const saved = JSON.parse(localStorage.getItem(SAVE) || "{}");
  let scale = 1;
  const pos = { x: saved.x ?? innerWidth - 174, y: saved.y ?? 8 };

  function fit() {
    if (el.hidden) return;
    scale = Math.min(1, (innerHeight - 16) / el.offsetHeight);
    el.style.transform = `scale(${scale})`;
    place(pos.x, pos.y);
  }

  function place(x, y) {
    const w = el.offsetWidth * scale, h = el.offsetHeight * scale;
    pos.x = Math.max(0, Math.min(innerWidth - w, x));
    pos.y = Math.max(0, Math.min(innerHeight - h, y));
    el.style.left = pos.x + "px";
    el.style.top = pos.y + "px";
  }

  function save() {
    localStorage.setItem(SAVE, JSON.stringify({ x: pos.x, y: pos.y, hidden: el.hidden }));
  }

  function setHidden(h) {
    el.hidden = h;
    if (!h) fit();
    save();
  }

  let drag = null;
  el.addEventListener("pointerdown", e => {
    if (e.target.closest("button")) return;
    drag = { dx: e.clientX - pos.x, dy: e.clientY - pos.y };
    el.setPointerCapture(e.pointerId);
    el.classList.add("dragging");
  });
  el.addEventListener("pointermove", e => {
    if (drag) place(e.clientX - drag.dx, e.clientY - drag.dy);
  });
  el.addEventListener("pointerup", () => {
    if (!drag) return;
    drag = null;
    el.classList.remove("dragging");
    save();
  });

  el.hidden = !!saved.hidden;
  addEventListener("resize", fit);
  fit();
})();
