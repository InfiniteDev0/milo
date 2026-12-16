"use client";

// Next up on the web (the phone's lib/next/use-next.ts): everything you could do now — today's tasks, the events
// about to start, the tasks in today's blocks — ranked by lib/next/pick from your own history, and what the
// card's buttons do to it. It points at one thing; your lists are never reordered.

import { useEffect, useMemo, useRef, useState } from "react";
import { useBlocks } from "@/components/app/blocks-provider";
import { addDays, keyOf, minsOf } from "@/components/app/calendar/events";
import { tasksOn } from "@/lib/day-ahead";
import { saveAct } from "@/lib/db/activity";
import { patternsOf } from "@/lib/next/patterns";
import { rank } from "@/lib/next/pick";
import { repeatsOn } from "@/lib/repeat";
import { dateOf, stampOf } from "@/lib/stamp";
import { topicOf } from "@/lib/task-lines";
import { useNow } from "@/lib/time";

const DAY = 86400000;
// an event is "now" from half an hour before it
const SOON = 30;
const WEEKDAYS = ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"];
const hourOf = (ms) => new Date(ms).getHours() + new Date(ms).getMinutes() / 60;
const noon = (d) => new Date(d).setHours(12, 0, 0, 0);

// a day's tasks and events: the ones written on it, and the repeats that come round to it (id@day, ticked in
// doneOn). from: the day the task itself sits in
function itemsOn(tasks, date) {
  const key = keyOf(date);
  const at = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const own = (tasks[key] ?? []).map((t) => ({ ...t, from: key, source: t.id }));
  const again = Object.entries(tasks).flatMap(([from, list]) =>
    list
      .filter((t) => t.repeat && t.repeat !== "none" && (t.doneOn ?? {})[key] !== "skip" && repeatsOn(t.repeat, new Date(from), at, t.repeatRule))
      .map((t) => ({ ...t, id: `${t.id}@${key}`, source: t.id, from, done: (t.doneOn ?? {})[key] === true })),
  );
  return [...own, ...again];
}

// your history as the picker reads it: one signal a day for each thing, the one that knows its time first
function signalsOf({ record, live, dayTasks, blockTasks }) {
  const about = new Map();
  for (const list of Object.values(dayTasks)) for (const t of list) about.set(t.id, { title: t.title, blockId: null });
  for (const t of blockTasks) about.set(t.id, { title: t.name, blockId: t.blockId });
  const out = new Map();
  const add = (kind, key, blockId, at, timed) => {
    const a = key ? about.get(key) : undefined;
    const block = blockId ?? a?.blockId ?? null;
    if (!a && !block) return;
    const id = `${kind}|${key ?? block}|${new Date(at).toDateString()}`;
    const was = out.get(id);
    if (was && (was.hour !== null || !timed)) return;
    out.set(id, { kind, key: key ?? "", title: a?.title ?? "", topic: topicOf(a?.title), blockId: block, at, hour: timed ? hourOf(at) : null });
  };
  for (const a of [...record.acts, ...live]) if (a.kind !== "open") add(a.kind, a.item, a.blockId, a.at, true);
  for (const s of record.starts) add("start", s.taskId, s.blockId, s.startedAt, true);
  const now = Date.now();
  const recent = (d) => d <= now && now - d < 120 * DAY;
  for (const [key, list] of Object.entries(dayTasks)) {
    for (const t of list) {
      if (t.done && recent(new Date(key))) add("done", t.id, null, noon(key), false);
      for (const [k, v] of Object.entries(t.doneOn ?? {})) if (v === true && recent(new Date(k))) add("done", t.id, null, noon(k), false);
    }
  }
  for (const [stamp, ids] of record.past ?? []) if (recent(dateOf(stamp))) for (const id of ids) add("done", id, null, noon(dateOf(stamp)), false);
  return [...out.values()];
}

// day: useDayTasks. record: useRecord. kept: the streak's days. tick, cheer: useTick's
export function useNext({ day, record, kept, soft, tick, cheer }) {
  const b = useBlocks();
  const { tasks, setTasks, userId } = day;
  const ready = day.hydrated && !day.loadFailed && b.hydrated && !b.loadFailed;
  const [live, setLive] = useState([]);
  // "Not this one", for today
  const [passed, setPassed] = useState({ stamp: "", keys: [] });
  // the block of the thing last finished, so Milo finishes a block before hopping
  const [lastBlock, setLastBlock] = useState(null);
  // by the second while something runs, for its clock
  const dayOn = Object.entries(tasks).flatMap(([from, list]) => list.filter((t) => t.startedAt && !t.done).map((t) => ({ ...t, from })))[0] ?? null;
  const clock = useNow(ready, dayOn || b.runningTaskId ? 1000 : 60000);
  const minuteNow = clock ? Math.floor(clock / 60000) * 60000 : 0;

  // Home opened: once a visit
  const told = useRef(false);
  useEffect(() => {
    if (!userId || told.current) return;
    told.current = true;
    saveAct(userId, "open");
  }, [userId]);

  const signals = useMemo(() => signalsOf({ record, live, dayTasks: tasks, blockTasks: b.tasks }), [record, live, tasks, b.tasks]);

  // what's done is remembered; a block's own are sent to the database by the provider, the rest from here
  const note = (kind, item, blockId, send) => {
    setLive((l) => [...l, { kind, item, blockId, at: Date.now() }]);
    if (kind === "done") setLastBlock(blockId);
    if (send) saveAct(userId, kind, item, blockId);
  };

  if (!ready || !clock) return { next: { state: "none" } };

  const now = new Date(minuteNow);
  const stamp = stampOf(now);
  const todays = itemsOn(tasks, now);
  const skipped = passed.stamp === stamp ? passed.keys : [];
  const minute = now.getHours() * 60 + now.getMinutes();
  const blockOf = (id) => b.blockById[id] ?? null;
  const entry = (t, key, title, blockId, begun) => ({ key, title, topic: topicOf(title), blockId, minutes: t.minutes || null, begun });

  // what's left today, in your own order: the day's tasks, then its blocks' down the lineup
  const left = [
    ...todays.filter((t) => !t.done && !t.atTime).map((t) => entry(t, t.id, t.title, null, t.id === t.source && (t.actualMs ?? 0) > 0)),
    ...b.dayBlocks
      .filter((x) => x.status !== "done")
      .flatMap((x) => b.tasks.filter((t) => t.blockId === x.id && b.isToday(t) && t.status !== "done").map((t) => entry(t, t.id, t.name, x.id, t.status === "doing"))),
  ];

  const reason = (why, blockId) => {
    if (why === "begun") return "Pick up where you left off";
    if (why === "hour") return "You usually do this around now";
    if (why === "weekday") return `You often do this on ${WEEKDAYS[now.getDay()]}`;
    if (why === "small") return "A small one, for a day like today";
    if (why === "block" && blockOf(blockId)) return `Next in ${blockOf(blockId).name}`;
    return "Next up";
  };

  // the first thing tomorrow, as it would be picked when you usually start
  const tomorrow = () => {
    const at = addDays(now, 1);
    const { firstHour } = patternsOf(signals, (n) => kept.has(stampOf(addDays(now, -n))), minuteNow);
    const theirs = itemsOn(tasks, at);
    const list = [
      ...theirs.filter((t) => !t.done && !t.atTime).map((t) => entry(t, t.id, t.title, null, false)),
      ...b.lineup.flatMap((x) => tasksOn(b.tasks, x.id, stampOf(at), true).map((t) => entry(t, t.id, t.name, x.id, false))),
    ];
    const best = rank(list, signals, { at: at.setHours(Math.round(firstHour ?? 9), 0, 0, 0) })[0];
    return best?.item.title ?? theirs.find((t) => t.atTime)?.title ?? null;
  };

  const find = () => {
    // what's running comes before anything
    if (dayOn) return { state: "running", key: dayOn.id, title: dayOn.title, why: "On it", block: null, minutes: dayOn.minutes || null, spent: (dayOn.actualMs ?? 0) + Math.max(0, clock - dayOn.startedAt) };
    const on = b.runningTaskId ? b.tasks.find((t) => t.id === b.runningTaskId && t.status === "doing") : null;
    if (on) return { state: "running", key: on.id, title: on.name, why: blockOf(on.blockId)?.name ?? "On it", block: blockOf(on.blockId), minutes: on.minutes || null, spent: b.spentOnTask(on.id, clock) };
    // an event about to start, or on now; one that has been and gone is let be
    const events = todays.filter((t) => t.atTime && !t.done).sort((x, y) => minsOf(x.atTime) - minsOf(y.atTime));
    const soon = events.find((t) => !skipped.includes(t.id) && minsOf(t.atTime) - SOON <= minute && minsOf(t.atTime) + (t.minutes || 60) > minute);
    if (soon) {
      const wait = minsOf(soon.atTime) - minute;
      return { state: "next", event: true, key: soon.id, title: soon.title, why: wait > 0 ? `In ${wait} min` : "Happening now", block: null, minutes: soon.minutes || null };
    }
    const open = left.filter((i) => !skipped.includes(i.key));
    const inBlock = b.dayBlocks.find((x) => x.status === "ongoing")?.id ?? lastBlock;
    const best = rank(open.length ? open : left, signals, { at: minuteNow, gentle: soft, blockId: inBlock })[0];
    if (best) {
      const { item, why } = best;
      return { state: "next", key: item.key, title: item.title, why: reason(why, item.blockId), block: blockOf(item.blockId), minutes: item.minutes, begun: item.begun };
    }
    const later = events.find((t) => minsOf(t.atTime) > minute);
    if (later) return { state: "later", title: later.title, at: later.atTime };
    const count = todays.filter((t) => t.done).length + b.tasks.filter((t) => t.status === "done").length;
    return count ? { state: "done", count, tomorrow: tomorrow() } : { state: "none" };
  };

  const dayTask = (key) => todays.find((t) => t.id === key) ?? (dayOn?.id === key ? { ...dayOn, source: dayOn.id } : null);
  // one clock at a time: every day task's is banked, then `change` goes on the one given
  const bank = (task, change) => {
    const at = Date.now();
    setTasks((all) =>
      Object.fromEntries(
        Object.entries(all).map(([k, list]) => [
          k,
          list.map((t) => {
            const still = t.startedAt ? { ...t, actualMs: (t.actualMs ?? 0) + Math.max(0, at - t.startedAt), startedAt: null } : t;
            return task && t.id === task.source ? { ...still, ...change(still, at) } : still;
          }),
        ]),
      ),
    );
  };
  const restBlock = () => {
    const ongoing = b.dayBlocks.find((x) => x.status === "ongoing");
    if (ongoing) b.start(ongoing.id);
  };

  return {
    next: find(),
    canPass: left.length > 1,
    // "Not this one": it steps aside for today; once all have, they come round again
    pass: (key) => {
      const keys = [...skipped, key];
      setPassed({ stamp, keys: left.every((i) => keys.includes(i.key)) ? [key] : keys });
      note("swap", key.split("@")[0], b.tasks.find((t) => t.id === key)?.blockId ?? null, true);
    },
    start: (key) => {
      const task = b.tasks.find((t) => t.id === key);
      if (task) {
        bank(null);
        b.startTask(task);
        note("start", key, task.blockId, false);
        return;
      }
      restBlock();
      bank(dayTask(key), (t, at) => ({ startedAt: at }));
      note("start", key.split("@")[0], null, true);
    },
    pause: (key) => {
      if (b.tasks.some((t) => t.id === key)) restBlock();
      else bank(null);
    },
    finish: (key) => {
      const task = b.tasks.find((t) => t.id === key);
      if (task) {
        b.setTaskStatus(key, "done");
        note("done", key, task.blockId, false);
        return;
      }
      const t = dayTask(key);
      if (!t) return;
      const repeat = t.id !== t.source || (t.repeat && t.repeat !== "none" && t.from !== keyOf(now));
      if (repeat) {
        // ticked for today only: the task itself stays, for the next time it comes round
        bank(t, (x) => ({ doneOn: { ...(x.doneOn ?? {}), [keyOf(now)]: true } }));
        cheer(t);
      } else tick(t.from, t.id);
      note("done", t.source, null, repeat);
    },
  };
}
