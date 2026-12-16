// How Milo picks the one thing to do next: the recommender from the LuxuryShop capstone (ml/src/recommender.py),
// turned from "what would this customer buy" into "what would you do now". Only your own history is used, on
// your own device. Pure: it's given everything, so it can be tested (mobile/scripts/test-next.mjs, the same code on the phone).
//
//   habit   0.6   you did this very thing around this hour, on this kind of day (the capstone's collaborative part)
//   alike   0.3   you did things like it then: the same topic or block (its content-based part)
//   order   0.1   your own order (its popularity part)
//
// What you did is weighted as clicks were there: done 5, started 3, "not this one" -2, then log(1 + x) so one busy
// week doesn't drown everything. With little history (the cold start) your own order decides, and the history
// takes over bit by bit as it grows. Milo only points at something: your lists are never reordered.

export const WEIGHTS = { done: 5, start: 3, swap: -2, open: 0 };
const BLEND = { habit: 0.6, alike: 0.3, order: 0.1 };
// this many signals and the history has its full say
const FULL = 20;
const HALF_LIFE = 30;
const DAY = 86400000;

// one thing that happened. hour is null when only the day is known (a tick from before times were kept)

// one thing that could be done now, in your own order

export const same = (t) => t.trim().toLowerCase().replace(/\s+/g, " ");
const hourOf = (ms) => new Date(ms).getHours() + new Date(ms).getMinutes() / 60;
const weekend = (d) => d === 0 || d === 6;

// 1 at the same time of day, half at about two hours off, round the clock
function hourClose(a, b) {
  const d = Math.abs(a - b);
  return Math.exp(-((Math.min(d, 24 - d) / 2.4) ** 2));
}
const dayClose = (a, b) => (a === b ? 1 : weekend(a) === weekend(b) ? 0.6 : 0.3);

// how much a past signal says about this moment
function timeliness(s, at) {
  const hour = s.hour === null ? 0.4 : hourClose(s.hour, hourOf(at));
  return hour * dayClose(new Date(s.at).getDay(), new Date(at).getDay()) * 0.5 ** (Math.max(0, at - s.at) / DAY / HALF_LIFE);
}

// the same thing (its id, or written again under the same name), or how alike it is
function likeness(s, i) {
  if (s.key === i.key || (s.title && same(s.title) === same(i.title))) return 1;
  const topic = s.topic !== null && s.topic === i.topic;
  const block = s.blockId !== null && s.blockId === i.blockId;
  return topic && block ? 0.6 : topic ? 0.4 : block ? 0.3 : 0;
}

const squash = (x) => Math.log1p(Math.max(0, x));
const scale = (l) => {
  const top = Math.max(0, ...l);
  return l.map((x) => (top > 0 ? x / top : 0));
};
// on a hard day a short thing is easier to face; no estimate sits in the middle
const ease = (m) => (m === null ? 0.7 : m <= 10 ? 1 : m <= 20 ? 0.85 : m <= 40 ? 0.55 : 0.3);

export function rank(items, signals, now) {
  const habit = [];
  const alike = [];
  let seen = 0;
  for (const s of signals) if (WEIGHTS[s.kind] > 0) seen++;
  for (const i of items) {
    let h = 0;
    let a = 0;
    for (const s of signals) {
      const w = WEIGHTS[s.kind];
      if (!w) continue;
      const l = likeness(s, i);
      if (!l) continue;
      if (l === 1) h += w * timeliness(s, now.at);
      // "not this one" is about that thing only, not everything like it
      else if (w > 0) a += w * l * timeliness(s, now.at);
    }
    habit.push(squash(h));
    alike.push(squash(a));
  }
  const H = scale(habit);
  const A = scale(alike);
  const trust = Math.min(1, seen / FULL);
  return items
    .map((item, n) => {
      const order = 1 - n / Math.max(1, items.length);
      const learned = BLEND.habit * H[n] + BLEND.alike * A[n] + BLEND.order * order;
      let score = trust * learned + (1 - trust) * order;
      if (now.blockId && item.blockId === now.blockId) score += 0.35;
      if (now.gentle) score *= ease(item.minutes);
      if (item.begun) score += 2;
      return { item, score, why: whyOf(item, signals, now) };
    })
    .sort((a, b) => b.score - a.score);
}

// why this one, said only when your history really shows it: three different days, at least
function whyOf(i, signals, now) {
  if (i.begun) return "begun";
  const own = signals.filter((s) => WEIGHTS[s.kind] > 0 && likeness(s, i) === 1);
  const days = (l) => new Set(l.map((s) => new Date(s.at).toDateString())).size;
  const hour = hourOf(now.at);
  if (days(own.filter((s) => s.hour !== null && hourClose(s.hour, hour) > 0.65)) >= 3) return "hour";
  if (now.gentle && i.minutes !== null && i.minutes <= 20) return "small";
  const dow = new Date(now.at).getDay();
  const on = own.filter((s) => new Date(s.at).getDay() === dow);
  // a weekday says something only if it stands out from the other days
  if (days(on) >= 3 && days(on) / days(own) >= 0.4) return "weekday";
  return i.blockId && i.blockId === now.blockId ? "block" : null;
}
