// שעות רגילות למשמרת (9 שעות קבועות)
const REGULAR_HOURS = { "בוקר": 9, "צהריים": 9, "לילה": 9, "חופשה": 0 };
const SHIFT_ORDER = ["בוקר", "צהריים", "לילה", "חופשה"];
const RING_LENGTH = 2 * Math.PI * 88;

const $ = id => document.getElementById(id);
const el = {
  timer: $("timer"),
  status: $("status"),
  ringLabel: $("ring-label"),
  ringProgress: $("ring-progress"),
  todayDate: $("today-date"),
  todayTotal: $("today-total"),
  shiftType: $("shift-type"),
  btnIn: $("btn-in"),
  btnOut: $("btn-out"),
  btnPunch: $("btn-punch"),
  btnManual: $("btn-manual"),
  todayEntries: $("today-entries"),
  dialog: $("punch-dialog"),
  punchQuestion: $("punch-question"),
  punchYes: $("punch-yes"),
  punchNo: $("punch-no")
};

function load(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}
function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

let entries = load("wt_entries", []);
let active = load("wt_active", null);
let shifts = load("wt_shifts", {});
let pending = null;

function dayKey(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}
function todayKey() {
  return dayKey(Date.now());
}
function shiftFor(key) {
  return shifts[key] || "בוקר";
}
function regularMs(shift) {
  return REGULAR_HOURS[shift] * 60 * 60 * 1000;
}
function formatHMS(ms) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return [h, m, s].map(v => String(v).padStart(2, "0")).join(":");
}
function formatHM(ms) {
  return formatHMS(ms).slice(0, 5);
}
function clockTime(ms) {
  return new Date(ms).toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" });
}
function todayEntries() {
  const key = todayKey();
  return entries.filter(entry => dayKey(entry.start) === key);
}

function ask(question, onYes, onNo) {
  pending = { onYes, onNo };
  el.punchQuestion.textContent = question;
  el.dialog.hidden = false;
}

function answer(isYes) {
  el.dialog.hidden = true;
  const action = pending;
  pending = null;
  if (action) {
    if (isYes) action.onYes();
    else action.onNo();
  }
  render();
}

el.punchYes.addEventListener("click", () => answer(true));
el.punchNo.addEventListener("click", () => answer(false));

const now = Date.now();
active = { start: now, physicalAt: now };

el.btnOut.addEventListener("click", () => {
  if (!active) return;
  ask(
    "האם החתמת את הכרטיס ביציאה?",
    () => {
      entries.unshift({
        start: active.start,
        end: Date.now(),
        shift: shiftFor(dayKey(active.start)),
        physicalAt: active.physicalAt || null
      });
      save("wt_entries", entries);
      active = null;
      localStorage.removeItem("wt_active");
    },
    () => {}
  );
});
      save("wt_entries", entries);
      active = null;
      localStorage.removeItem("wt_active");
    },
    () => {}
  );
});

el.btnPunch.addEventListener("click", () => {
  if (!active) return;
  active.physicalAt = Date.now();
  save("wt_active", active);
  render();
});

el.btnManual.addEventListener("click", () => {
  const startText = prompt("שעת התחלה (למשל 08:00)");
  const endText = prompt("שעת סיום (למשל 16:30)");
  const pattern = /^(\d{1,2}):(\d{2})$/;
  const startMatch = startText && startText.match(pattern);
  const endMatch = endText && endText.match(pattern);
  if (!startMatch || !endMatch) {
    alert("פורמט לא תקין. השתמש בשעות כמו 08:00");
    return;
  }
  const base = new Date();
  base.setHours(0, 0, 0, 0);
  const start = base.getTime() + (Number(startMatch[1]) * 60 + Number(startMatch[2])) * 60000;
  let end = base.getTime() + (Number(endMatch[1]) * 60 + Number(endMatch[2])) * 60000;
  if (end <= start) end += 24 * 60 * 60 * 1000;
  entries.unshift({ start, end, shift: shiftFor(todayKey()), physicalAt: null });
  save("wt_entries", entries);
  render();
});

el.shiftType.addEventListener("click", () => {
  const key = todayKey();
  const current = shiftFor(key);
  const next = SHIFT_ORDER[(SHIFT_ORDER.indexOf(current) + 1) % SHIFT_ORDER.length];
  shifts[key] = next;
  save("wt_shifts", shifts);
  render();
});

function render() {
  const now = Date.now();
  const shift = shiftFor(todayKey());
  const regular = regularMs(shift);
  const running = Boolean(active);
  const elapsed = running ? now - active.start : 0;
  const over = running && regular > 0 && elapsed > regular;

  el.todayDate.textContent = new Date().toLocaleDateString("he-IL", {
    weekday: "long",
    day: "numeric",
    month: "numeric"
  });
  el.shiftType.textContent = shift;

  el.timer.textContent = formatHMS(elapsed);
  const progress = regular > 0 ? Math.min(elapsed / regular, 1) : 0;
  el.ringProgress.style.strokeDasharray = RING_LENGTH;
  el.ringProgress.style.strokeDashoffset = RING_LENGTH * (1 - progress);
  el.ringProgress.classList.toggle("overtime", over);
  el.ringLabel.textContent = over ? `${formatHMS(elapsed)} נוספות` : "שעות";
  el.ringLabel.classList.toggle("overtime", over);

  if (running) {
    el.status.textContent = active.physicalAt
      ? `נספר מאז ${clockTime(active.start)} · החתמה נרשמה ${clockTime(active.physicalAt)}`
      : `נספר מאז ${clockTime(active.start)}`;
  } else {
    el.status.textContent = "ממתין להחתמה";
  }

  el.btnIn.disabled = running;
  el.btnOut.disabled = !running;
  el.btnPunch.disabled = !running;

  const completed = todayEntries().reduce((sum, e) => sum + (e.end - e.start), 0);
  el.todayTotal.textContent = formatHM(completed + elapsed);

  el.todayEntries.innerHTML = "";
  const list = todayEntries();
  if (list.length === 0) {
    el.todayEntries.innerHTML = '<li class="empty-state">עדיין אין רישומים</li>';
    return;
  }
  list.forEach(entry => {
    const item = document.createElement("li");
    item.textContent =
      `${clockTime(entry.start)} – ${clockTime(entry.end)} · ` +
      formatHM(entry.end - entry.start);
    el.todayEntries.appendChild(item);
  });
}

const screenMap = {
  today: "screen-today",
  calendar: "screen-calendar",
  reports: "screen-reports",
  settings: "screen-settings"
};

function showScreen(id) {
  document.querySelectorAll(".screen").forEach(screen => {
    screen.classList.toggle("active", screen.id === id);
  });
  document.querySelectorAll(".nav-item").forEach(link => {
    const on = link.dataset.target === id;
    link.classList.toggle("active", on);
    if (on) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

window.addEventListener("hashchange", () => {
  showScreen(screenMap[location.hash.slice(1)] || "screen-today");
});

showScreen(screenMap[location.hash.slice(1)] || "screen-today");
render();
setInterval(render, 1000);
