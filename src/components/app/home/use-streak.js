"use client";

// The streak, live (the phone's lib/use-streak.ts): past days from the account, today from what's in memory, so it
// moves the moment you tick something. The first thing done today gets Milo's streak toast, bigger on a milestone.

import { useEffect, useMemo, useRef } from "react";
import { showDayToast } from "@/components/app/tasks-view/day-toasts";
import { stampOf, stampToday } from "@/lib/stamp";
import { MILESTONES, streakOf } from "@/lib/streak";

const BIG = {
  3: "Three days running. It's a thing now.",
  7: "A whole week. Milo's impressed.",
  14: "Two weeks straight.",
  30: "A month. Every single day.",
  50: "Fifty days. Who even are you.",
  100: "One hundred days. Legend.",
  365: "A year. Every day. Wow.",
};
const ORDINARY = ["Streak's safe for today.", "Kept it alive.", "Another day on the board.", "See you tomorrow."];

const say = (n, soft) => {
  if (n === 1) return { title: "🔥 Day 1", hint: "Streak started. Come back tomorrow.", mood: "happy" };
  if (MILESTONES.includes(n)) return { title: `🔥 ${n}-day streak!`, hint: BIG[n] ?? `${n} days in a row. Milo's so proud.`, mood: "proud" };
  const hint = soft ? "Kept it on a hard day. Proud of you." : ORDINARY[Math.floor(Math.random() * ORDINARY.length)];
  return { title: `🔥 ${n}-day streak`, hint, mood: "proud" };
};

// record: useRecord's. dayTasks: { [dayKey]: task[] }. blockTasks: today's. ready: all of it has loaded
export function useStreak({ record, dayTasks, blockTasks, ready, soft }) {
  const { past, known } = record;
  const streak = useMemo(() => {
    const today = stampToday();
    const now = new Date();
    const kept = new Set();
    for (const s of past?.keys() ?? []) if (s !== today) kept.add(s);
    for (const [key, list] of Object.entries(dayTasks)) {
      if (new Date(key) <= now && list.some((t) => t.done)) kept.add(stampOf(new Date(key)));
      for (const t of list)
        for (const [k, v] of Object.entries(t.doneOn ?? {})) if (v === true && new Date(k) <= now) kept.add(stampOf(new Date(k)));
    }
    if (blockTasks.some((t) => t.status === "done")) kept.add(today);
    return { ...streakOf((s) => kept.has(s)), kept };
  }, [past, dayTasks, blockTasks]);

  // once, when today goes from not yet to done (not when Home opens on a day already kept)
  const live = ready && known;
  const was = useRef(null);
  useEffect(() => {
    if (!live) return;
    const before = was.current;
    was.current = streak.today;
    if (before !== false || !streak.today) return;
    const t = setTimeout(() => showDayToast(say(streak.days, soft)), 1800);
    return () => clearTimeout(t);
    // only the day being kept sets it off, not the mood it's said in
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, streak.today, streak.days]);

  return { ...streak, known: live };
}
