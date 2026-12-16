"use client";

// Ticking a day's task on Home, from its card or from Next up: its clock stops with its time kept, and on today
// Milo cheers (celebrate.jsx), as the Tasks and Blocks views do. On another day "today" wouldn't be true, so it's
// just the sound. Unticking says nothing.

import { useRef } from "react";
import { celebrateTask } from "@/components/app/celebrate";
import { keyOf } from "@/components/app/calendar/events";
import { saveAct } from "@/lib/db/activity";
import { playTask } from "@/lib/sound";

// day: useDayTasks. doneToday: how many things are done today so far
export function useTick({ day, doneToday }) {
  const { tasks, setTasks, userId } = day;
  // how many in a row, for Milo's lines
  const run = useRef(0);

  const cheer = (task, spentMs = 0) => {
    playTask();
    celebrateTask({ task: { ...task, minutes: task.minutes ?? 0 }, block: null, doneToday: doneToday + 1, blockComplete: false, run: run.current, spentMs });
    run.current += 1;
  };

  const tick = (key, id) => {
    const at = Date.now();
    const task = (tasks[key] ?? []).find((t) => t.id === id);
    if (!task) return;
    const spent = (task.actualMs ?? 0) + (task.startedAt ? Math.max(0, at - task.startedAt) : 0);
    setTasks((all) => ({
      ...all,
      [key]: (all[key] ?? []).map((t) => (t.id !== id ? t : t.done ? { ...t, done: false } : { ...t, done: true, actualMs: spent, startedAt: null })),
    }));
    if (task.done) {
      run.current = 0;
      return;
    }
    saveAct(userId, "done", id);
    if (key === keyOf(new Date()) || task.startedAt) cheer(task, spent);
    else playTask();
  };

  return { tick, cheer };
}
