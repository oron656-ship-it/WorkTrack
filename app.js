
const timer = document.getElementById("timer");
const statusText = document.getElementById("status");
const startButton = document.getElementById("start");
const stopButton = document.getElementById("stop");
const todayText = document.getElementById("today");
const countText = document.getElementById("count");
const entriesList = document.getElementById("entries");

let startTime = Number(localStorage.getItem("workStart")) || 0;
let entries = JSON.parse(localStorage.getItem("workEntries") || "[]");

function formatTime(milliseconds) {
  const seconds = Math.floor(milliseconds / 1000);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remaining = seconds % 60;

  return [hours, minutes, remaining]
    .map(value => String(value).padStart(2, "0"))
    .join(":");
}

function updateScreen() {
  const running = startTime > 0;

  startButton.disabled = running;
  stopButton.disabled = !running;

  statusText.textContent = running
    ? "העבודה נספרת כעת"
    : "השעון לא פועל";

  timer.textContent = running
    ? formatTime(Date.now() - startTime)
    : "00:00:00";

  const today = new Date().toDateString();
  const todaysEntries = entries.filter(entry =>
    new Date(entry.start).toDateString() === today
  );

  const total = todaysEntries.reduce(
    (sum, entry) => sum + entry.duration,
    0
  );

  todayText.textContent = formatTime(total).slice(0, 5);
  countText.textContent = todaysEntries.length;

  entriesList.innerHTML = "";

  if (entries.length === 0) {
    entriesList.innerHTML = "<li>עדיין אין רישומים</li>";
    return;
  }

  entries.slice(0, 10).forEach(entry => {
    const item = document.createElement("li");
    item.textContent =
      new Date(entry.start).toLocaleString("he-IL") +
      " · " + formatTime(entry.duration);

    entriesList.appendChild(item);
  });
}

startButton.addEventListener("click", () => {
  startTime = Date.now();
  localStorage.setItem("workStart", startTime);
  updateScreen();
});

stopButton.addEventListener("click", () => {
  if (!startTime) return;

  entries.unshift({
    start: startTime,
    duration: Date.now() - startTime
  });

  localStorage.setItem("workEntries", JSON.stringify(entries));
  localStorage.removeItem("workStart");

  startTime = 0;
  updateScreen();
});

updateScreen();

setInterval(() => {
  if (startTime) {
    timer.textContent = formatTime(Date.now() - startTime);
  }
}, 1000);

