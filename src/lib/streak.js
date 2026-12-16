// The streak: days in a row you finished at least one thing (a task, an event or a block task). Today only
// adds once something's done; until then the streak is still alive, just at risk. One missed day a week
// (Monday to Sunday) is covered by a free freeze, so one bad day doesn't wipe months.

import { stampOf } from "./stamp";

const back = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - n);
// the Monday a date's week starts on, as a key
const weekOf = (d) => stampOf(back(d, (d.getDay() + 6) % 7));

export function streakOf(kept, now = new Date()) {
  const run = runFrom(kept, now);
  if (run.days > 0) return { ...run, lost: 0 };
  // nothing alive: find the last kept day and measure the streak that ended there
  for (let i = 1; i <= 60; i++) {
    const d = back(now, i);
    if (kept(stampOf(d))) return { ...run, lost: runFrom(kept, d).days };
  }
  return { ...run, lost: 0 };
}

function runFrom(kept, now) {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const today = kept(stampOf(start));
  let days = today ? 1 : 0;
  const frozen = [];
  const usedWeeks = new Set();
  // freezes only count once a kept day is found behind them
  let pending = [];
  for (let i = 1; i < 3700; i++) {
    const d = back(start, i);
    if (kept(stampOf(d))) {
      days++;
      frozen.push(...pending);
      pending = [];
      continue;
    }
    const w = weekOf(d);
    if (usedWeeks.has(w)) break;
    usedWeeks.add(w);
    pending.push(d);
  }
  return { days, today, frozen };
}

// the days Milo makes a fuss about
export const MILESTONES = [3, 7, 14, 30, 50, 100, 150, 200, 365, 500, 1000];
