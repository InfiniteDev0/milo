"use client";

/* Home's Tasks column: the day's tasks — only those without a time; one with a time is an event, and the
   Events column has it — as the Tasks view's own cards (tasks-view/task-card.jsx): the round tick, the name
   (double-click to rename), the clock, and on hover the label, note, subtasks, repeat and Move to (a block,
   or another day). Each has a grip on its left to drag it into a new place in the day. The "Tasks" pill and +
   (the full New task dialog, on the day shown) above them, the day and how many under that; the cards scroll
   on their own. Done ones stay, struck through; nothing here is ever late. */

import { useState } from "react";
import { toast } from "sonner";
import { useBlocks } from "@/components/app/blocks-provider";
import { keyOf, sameDay } from "@/components/app/calendar/events";
import { showMovedToast } from "@/components/app/moved-toast";
import { AddButton } from "@/components/app/notes/category-panel";
import { NewTaskDialog } from "@/components/app/notes/new-task-dialog";
import { ReorderList } from "@/components/app/notes/row-order";
import { dayName, showDayToast } from "@/components/app/tasks-view/day-toasts";
import { TaskCard } from "@/components/app/tasks-view/task-card";
import { playTask } from "@/lib/sound";
import { ColumnHead, dayWords } from "./column-head";

// the clock, read when something happens (never while drawing)
const nowMs = () => Date.now();

export function DayLists({ date, tasks, setTasks, canWrite, hydrated, loadFailed }) {
  const key = keyOf(date);
  const { addTask, blocks } = useBlocks();
  // the day's tasks, less its events (those with a time sit in Events)
  const list = (tasks[key] ?? []).filter((t) => !t.atTime);
  const [adding, setAdding] = useState(false);
  // the card whose name is being typed over
  const [renaming, setRenaming] = useState(null);

  // ticked done: the sound, and its clock stopped with its time kept; unticking says nothing
  const toggle = (id) => {
    const task = list.find((t) => t.id === id);
    const spent = task ? (task.actualMs ?? 0) + (task.startedAt ? nowMs() - task.startedAt : 0) : 0;
    setTasks((all) => ({
      ...all,
      [key]: (all[key] ?? []).map((t) =>
        t.id !== id ? t : t.done ? { ...t, done: false } : { ...t, done: true, actualMs: spent, startedAt: null },
      ),
    }));
    if (task && !task.done) playTask();
  };
  // a change on a card; one clock at a time, so starting this one banks and stops any other running
  const patch = (id, change) => {
    const at = nowMs();
    setTasks((all) => {
      const next = { ...all, [key]: (all[key] ?? []).map((t) => (t.id === id ? { ...t, ...change } : t)) };
      if (!change.startedAt) return next;
      return Object.fromEntries(
        Object.entries(next).map(([k, day]) => [
          k,
          day.map((t) => (t.id !== id && t.startedAt ? { ...t, actualMs: (t.actualMs ?? 0) + Math.max(0, at - t.startedAt), startedAt: null } : t)),
        ]),
      );
    });
  };
  // Move to a block: it becomes that block's task, its subtasks and note with it, and leaves the day
  const moveToBlock = (id, blockId) => {
    const task = list.find((t) => t.id === id);
    if (!task) return;
    addTask(blockId, task.title, task.minutes ?? null, { steps: task.steps ?? [], note: task.note ?? "" });
    setTasks((all) => ({ ...all, [key]: (all[key] ?? []).filter((t) => t.id !== id) }));
    const block = blocks.find((b) => b.id === blockId);
    if (block) showMovedToast({ count: 1, to: block, noun: "task" });
  };
  // Move to a day: to the top of it; from a day gone by it's copied, and the old day keeps it, as it happened
  const moveToDay = (id, day) => {
    const to = keyOf(day);
    if (to === key) return;
    const past = new Date(key).getTime() < new Date(new Date().toDateString()).getTime();
    setTasks((all) => {
      const source = all[key] ?? [];
      const task = source.find((t) => t.id === id);
      if (!task) return all;
      const landed = past ? { ...task, id: crypto.randomUUID(), done: false, actualMs: 0, startedAt: null } : task;
      const target = [landed, ...(all[to] ?? [])];
      return past ? { ...all, [to]: target } : { ...all, [key]: source.filter((t) => t.id !== id), [to]: target };
    });
    if (past) showDayToast({ title: "Copied to", day: dayName(to), hint: "The old day keeps it, as it happened.", mood: "content" });
    else showDayToast({ title: "Moved to", day: dayName(to), hint: "Same task, new day." });
  };
  // from New task: onto the day it was set for, at the top; a day other than the one shown says where it went
  const add = ({ day, title, atTime, minutes, categoryId, steps, note }) => {
    if (!canWrite) {
      toast("Your tasks haven't loaded yet, so this one can't be kept. Try again in a moment.");
      return false;
    }
    const to = keyOf(day);
    const task = {
      id: crypto.randomUUID(),
      title,
      done: false,
      minutes: minutes ?? null,
      note: note ?? "",
      steps: (steps ?? []).map((s) => ({ id: crypto.randomUUID(), name: s.name, done: false })),
      categoryId: categoryId ?? null,
      atTime: atTime ?? null,
    };
    setTasks((all) => ({ ...all, [to]: [task, ...(all[to] ?? [])] }));
    playTask();
    if (to !== key)
      toast(`Added to ${sameDay(day, new Date()) ? "today" : day.toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" })}.`);
    return true;
  };
  // the dragged cards back into the day, in their new order (its events keep their places)
  const reorder = (ids) =>
    setTasks((all) => {
      const day = all[key] ?? [];
      const byId = new Map(day.map((t) => [t.id, t]));
      const moved = new Set(ids);
      let i = 0;
      return { ...all, [key]: day.map((t) => (moved.has(t.id) ? byId.get(ids[i++]) : t)) };
    });

  const today = sameDay(date, new Date());

  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-3">
      <ColumnHead
        title="Tasks"
        sub={`Tasks for ${dayWords(date, today)}`}
        count={hydrated && !loadFailed ? list.length : null}
        unit="task"
      >
        {hydrated && !loadFailed && <AddButton label="New task" onClick={() => setAdding(true)} />}
      </ColumnHead>
      <NewTaskDialog open={adding} onOpenChange={setAdding} categoryId={null} startDay={date} onCreate={add} />
      {loadFailed ? (
        <p className="py-6 text-center text-xs text-foreground/35">Your tasks couldn&apos;t be reached just now.</p>
      ) : !hydrated ? (
        <div className="flex flex-col gap-1.5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-12 animate-pulse rounded-lg bg-foreground/[0.05]" />
          ))}
        </div>
      ) : list.length === 0 ? (
        <p className="py-6 text-center text-xs text-foreground/35">Nothing on this day yet.</p>
      ) : (
        <ReorderList
          items={list}
          onReorder={reorder}
          renderRow={(t, grip) => (
            <TaskCard
              task={t}
              origin={date}
              grip={grip}
              renaming={renaming === t.id}
              onRename={() => setRenaming(t.id)}
              onRenamed={() => setRenaming(null)}
              onToggle={() => toggle(t.id)}
              onPatch={(change) => patch(t.id, change)}
              onMove={{ toBlock: (blockId) => moveToBlock(t.id, blockId), toDay: (day) => moveToDay(t.id, day) }}
            />
          )}
        />
      )}
    </section>
  );
}
