// The calendar's events are the day tasks that have a time of day (atTime, "HH:MM"), drawn for as long as
// they're set to take (minutes), an hour when that isn't set. Days are keyed as the Tasks view keys them.

export const keyOf = (d) => d.toDateString();

export const minsOf = (t) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + (m || 0);
};

// a day's events, earliest first
export function eventsOn(tasks, date) {
  return (tasks[keyOf(date)] ?? [])
    .filter((t) => t.atTime)
    .map((t) => ({ ...t, start: minsOf(t.atTime), length: t.minutes || 60 }))
    .sort((a, b) => a.start - b.start);
}

// "8 am", "Noon", "2 pm"
export const hourLabel = (h) => (h === 12 ? "Noon" : `${h % 12 || 12} ${h < 12 ? "am" : "pm"}`);

// "10:00 AM"
export const clockOf = (mins) => {
  const h = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};

export const sameDay = (a, b) => keyOf(a) === keyOf(b);

export const addDays = (d, n) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

// the Monday that starts a date's week
export function weekOf(d) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  return addDays(x, -((x.getDay() + 6) % 7));
}

// six weeks of days covering a month, Monday first
export function monthGrid(d) {
  const first = weekOf(new Date(d.getFullYear(), d.getMonth(), 1));
  return Array.from({ length: 42 }, (_, i) => addDays(first, i));
}

export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// a date's week number, ISO 8601 (weeks start Monday; week 1 holds the year's first Thursday)
export function weekNumber(d) {
  const x = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  x.setUTCDate(x.getUTCDate() + 4 - (x.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(x.getUTCFullYear(), 0, 1));
  return Math.ceil(((x - yearStart) / 86400000 + 1) / 7);
}

// "13:30"
export const hhmm = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
