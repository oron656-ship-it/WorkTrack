window.addEventListener("error", e => {
  alert("שגיאה: " + e.message + " (שורה " + e.lineno + ")");
});
// שעות רגילות למשמרת (9 שעות קבועות)
const REGULAR_HOURS = { "בוקר": 9, "צהריים": 9, "לילה": 9, "חופשה": 0 };
const SHIFT_ORDER = ["בוקר", "צהריים", "לילה", "חופשה"];

// היקף העיגול של הטבעת (2 × π × רדיוס 88)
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

// רישומים: [{ start, end, shift, physicalAt }]
// active: { start, physicalAt? } כשהספירה רצה, אחרת null
// shifts: { "2026-12-8": "בוקר" } משמרת ליום מסוים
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
el.punchYes.addEventListener("click", () => {
  el.dialog.hidden = true;
  const action = pending;
  pending = null;
  if (action) action.onYes();
  localStorage.setItem("wt_debug", JSON.stringify({ active, action: Boolean(action) }));
  render();
  el.status.textContent += " | דיבאג: " + JSON.stringify({ active, action: Boolean(action) });
});


el.punchNo.addEventListener("click", () => {
  el.dialog.hidden = true;
  const action = pending;
  pending = null;
  if (action) action.onNo();
  render();
});

// כניסה: הספירה מתחילה רק אחרי אישור החתמה
el.btnIn.addEventListener("click", () => {
  ask(
    "האם החתמת את הכרטיס?",
    () => {
      active = { start: Date.now() };
      save("wt_active", active);
    },
    () => {}
  );
});

// יציאה: הספירה נ
