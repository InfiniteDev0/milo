// What your history says about you: when you usually get going, when you get the most done, and whether you've
// been slowing down. That last one is the capstone's churn signal (ml/src/features.py): this stretch against the
// one before it, and how long since you were last here. Nothing is said until there's enough to say it from.

const DAY = 86400000;
// days with a known time before Milo claims to know your hours
const ENOUGH = 5;

const median = (l) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)];
const dayOf = (ms) => {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

// kept: whether something was done n days ago (the streak's own record)
export function patternsOf(signals, kept, now) {
  const did = signals.filter((s) => s.kind === "done" || s.kind === "start");
  const first = new Map();
  const hours = Array.from({ length: 24 }, () => 0);
  for (const s of did) {
    if (s.hour === null) continue;
    const k = dayOf(s.at);
    first.set(k, Math.min(first.get(k) ?? 24, s.hour));
    hours[Math.floor(s.hour)]++;
  }
  const known = first.size >= ENOUGH;

  const done = did.filter((s) => s.kind === "done");
  const perDay = Array.from({ length: 7 }, () => 0);
  const perBlock = new Map();
  for (const s of done) {
    perDay[new Date(s.at).getDay()]++;
    if (s.blockId) perBlock.set(s.blockId, (perBlock.get(s.blockId) ?? 0) + 1);
  }
  const topDay = perDay.indexOf(Math.max(...perDay));
  const span = done.length ? (now - Math.min(...done.map((s) => s.at))) / DAY : 0;
  // a fifth of everything, over three weeks or more: not just the week you joined
  const dayStands = span >= 21 && done.length >= 15 && perDay[topDay] / done.length >= 0.2;

  const count = (from) => Array.from({ length: 7 }, (_, i) => kept(from + i)).filter(Boolean).length;
  return {
    firstHour: known ? median([...first.values()]) : null,
    bestHour: known ? hours.indexOf(Math.max(...hours)) : null,
    bestDay: dayStands ? topDay : null,
    topBlock: done.length >= 10 ? ([...perBlock].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null) : null,
    // yesterday back, so a day that has only begun isn't held against you
    slowing: count(8) - count(1) >= 2,
  };
}
