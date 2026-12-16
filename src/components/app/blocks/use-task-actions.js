"use client";

// Changing tasks: their days, kind, time, note, order and status. A change to a task's shape reaches the database.

import { useCallback, useEffect, useRef } from "react";
import { archiveTask, createStep, createTask, deleteTask, moveTaskRow, saveTask, saveTaskOrder } from "@/lib/db/blocks";
import { saveAct } from "@/lib/db/activity";
import { queueWrite, writeNow } from "@/lib/db/sync";
import { closeSessions, openSession, spentOn } from "@/lib/day/intervals";
import { blockFinished, moreToCome } from "@/lib/day/work";
import { playBlock, playTask, playTuck } from "@/lib/sound";
import { celebrateTask } from "../celebrate";
import { showMovedToast } from "../moved-toast";
import { TASK_MOVED } from "../notes/use-follow-tasks";
import { showUndoToast } from "../undo-toast";
import { markStep } from "../whats-new/steps";

export function useTaskActions({
  userId,
  tasks,
  setTasks,
  blocks,
  setBlocks,
  setSessions,
  setFocusLocked,
  setRest,
  restMinutes,
  skippedToday,
  reconcile,
  holdMood,
  resetRun,
  bumpRun,
  sessions,
}) {
  // the newest list and reconcile, for an Undo pressed seconds after the delete
  const latest = useRef({ tasks, reconcile });
  useEffect(() => {
    latest.current = { tasks, reconcile };
  });

  // `next` is built outside setTasks: an updater must be pure, and React runs it twice in development
  const setTaskDays = useCallback(
    (id, days) => {
      const next = tasks.map((t) => (t.id === id ? { ...t, days } : t));
      const task = next.find((t) => t.id === id);
      if (task) queueWrite(`task:${id}`, () => saveTask(task), { wait: 300 });
      setTasks(next);
      reconcile(next);
    },
    [tasks, reconcile, setTasks],
  );

  // a routine comes back every day it is scheduled for; a once-task leaves when it is done
  const setTaskKind = useCallback(
    (id, kind) => {
      setTasks((prev) => {
        const next = prev.map((t) => (t.id === id ? { ...t, kind } : t));
        const task = next.find((t) => t.id === id);
        if (task) queueWrite(`task:${id}`, () => saveTask(task), { wait: 300 });
        return next;
      });
    },
    [setTasks],
  );

  const setTaskMinutes = useCallback(
    (id, minutes) => {
      setTasks((prev) => {
        const next = prev.map((t) => (t.id === id ? { ...t, minutes } : t));
        const task = next.find((t) => t.id === id);
        if (task) queueWrite(`task:${id}`, () => saveTask(task), { wait: 400 });
        return next;
      });
    },
    [setTasks],
  );

  const setTaskNote = useCallback(
    (id, note) => {
      setTasks((prev) => {
        const next = prev.map((t) => (t.id === id ? { ...t, note } : t));
        const task = next.find((t) => t.id === id);
        // typing, so it waits for you to stop
        if (task) queueWrite(`task:${id}`, () => saveTask(task));
        return next;
      });
    },
    [setTasks],
  );

  // a task can be added any day; a block cannot — the month decides the containers, the day fills them
  // extra: { days, kind } when the task is written with its schedule (the Blocks view's Add a task),
  // and { steps, note } when it comes from somewhere else with them (a day task moved into a block)
  const addTask = useCallback(
    (blockId, name, minutes = null, extra = {}) => {
      const clean = name.trim();
      if (!clean || !blockId) return;

      const task = {
        id: crypto.randomUUID(),
        blockId,
        name: clean,
        reason: "",
        note: "",
        minutes,
        status: "todo",
        kind: extra.kind ?? "routine",
        days: extra.days ?? [],
        note: extra.note ?? "",
        steps: (extra.steps ?? []).map((s) => ({ id: crypto.randomUUID(), name: s.name, done: Boolean(s.done) })),
      };

      // a new task has no days, so it is today's — a finished block reopens
      const next = [...tasks, task];
      setTasks(next);
      reconcile(next);

      if (userId) {
        const at = tasks.filter((t) => t.blockId === blockId).length;
        // the task first, then its subtasks (they point at it)
        writeNow(`task:${task.id}`, async () => {
          const made = await createTask(userId, task, at);
          if (made.error) return made;
          for (const [i, s] of task.steps.entries()) {
            const r = await createStep(userId, task.id, s, i);
            if (r.error) return r;
          }
          return { error: null };
        });
      }
    },
    [userId, tasks, reconcile, setTasks],
  );

  // into another block, at the end of its list; the block it left may now be finished, and the one it joined reopens
  const moveTask = useCallback(
    (id, blockId) => {
      const task = tasks.find((t) => t.id === id);
      if (!task || task.blockId === blockId) return;

      const next = [...tasks.filter((t) => t.id !== id), { ...task, blockId }];
      setTasks(next);
      reconcile(next);
      // the clock stays with the block you're in, not with the work that just left it
      if (sessions.some((x) => x.endedAt === null && x.taskId === id)) {
        setSessions((log) => openSession(log, task.blockId));
      }

      const at = tasks.filter((t) => t.blockId === blockId).length;
      // its own key, so a note still being typed on this task isn't cancelled by the move
      writeNow(`task-block:${id}`, () => moveTaskRow(id, blockId, at));
      // its notes live in the notes provider, which listens for this and moves them too
      window.dispatchEvent(new CustomEvent(TASK_MOVED, { detail: { taskId: id, from: task.blockId, to: blockId } }));
      playTask();
      showMovedToast({ count: 1, to: blocks.find((b) => b.id === blockId), noun: "task" });
    },
    [tasks, blocks, sessions, reconcile, setTasks, setSessions],
  );

  // gone from the day at once, deleted for real only once Undo has had its few seconds
  const removeTask = useCallback(
    (id) => {
      const index = tasks.findIndex((t) => t.id === id);
      if (index === -1) return;
      const task = tasks[index];

      const next = tasks.filter((t) => t.id !== id);
      setTasks(next);
      reconcile(next);
      // the clock was on it: it goes back to the block, as when a card returns to To Do
      if (sessions.some((x) => x.endedAt === null && x.taskId === id)) {
        setSessions((log) => openSession(log, task.blockId));
      }
      playTuck();

      showUndoToast({
        title: `Deleted “${task.name}”`,
        hint: "You can still bring it back.",
        onCommit: () => writeNow(`task:${id}`, () => deleteTask(id)),
        onUndo: () => {
          // Undo runs seconds later, so it puts the task back into the list as it is now
          const { tasks: now, reconcile: settle } = latest.current;
          if (now.some((t) => t.id === id)) return;
          const back = [...now.slice(0, index), task, ...now.slice(index)];
          setTasks(back);
          settle(back);
          playTask();
        },
      });
    },
    [tasks, sessions, reconcile, setTasks, setSessions],
  );

  // the whole finished order, because the list reflows live while you drag; written straight away
  const reorderTasks = useCallback(
    (blockId, orderedIds) => {
      setTasks((prev) => {
        const mine = prev.filter((t) => t.blockId === blockId);
        const byId = new Map(mine.map((t) => [t.id, t]));
        const ordered = orderedIds.map((id) => byId.get(id)).filter(Boolean);
        if (ordered.length !== mine.length) return prev;

        writeNow(`tasks:order:${blockId}`, () => saveTaskOrder(ordered));

        // rebuilt in place: this block's tasks in the new order, every other task where it was
        const queue = [...ordered];
        return prev.map((t) => (t.blockId === blockId ? queue.shift() : t));
      });
    },
    [setTasks],
  );

  const setTaskStatus = useCallback(
    (taskId, nextStatus) => {
      const task = tasks.find((t) => t.id === taskId);
      if (!task || task.status === nextStatus) return;

      const next = tasks.map((t) => (t.id === taskId ? { ...t, status: nextStatus } : t));
      setTasks(next);

      // the clock only moves inside a block that is running; ticking stays allowed either way
      const live = blocks.find((b) => b.id === task.blockId)?.status === "ongoing";

      if (nextStatus !== "done") {
        resetRun();
        // picking something up gets a quieter reaction: the face only, no toast
        if (nextStatus === "doing") {
          holdMood("proud", 2500);
          saveAct(userId, "start", taskId, task.blockId);
        }

        // several cards can be in progress; starting another only moves the running marker
        if (live && nextStatus === "doing") {
          setSessions((log) => openSession(log, task.blockId, taskId));
        } else if (live && task.status === "doing") {
          // back to To Do: stay in the block, just not on this
          setSessions((log) => openSession(log, task.blockId));
        }

        // pulling a task back out of Done reopens its block
        reconcile(next);
        return;
      }

      const streak = bumpRun();
      saveAct(userId, "done", taskId, task.blockId);
      // done: the clock goes back to the block, if the block has one
      if (live) setSessions((log) => openSession(log, task.blockId));
      const blockComplete = blockFinished(next, task.blockId, skippedToday);

      // the block's sound stands in for the task's; two cues at once is noise
      if (blockComplete) playBlock();
      else playTask();

      if (blockComplete) {
        setFocusLocked(false);
        setBlocks((prev) =>
          prev.map((b) =>
            // completedAt orders the finished end of the lineup, so the day reads in the order it happened
            b.id === task.blockId ? { ...b, status: "done", completedAt: Date.now() } : b,
          ),
        );
        setSessions((log) => closeSessions(log));

        // 0 means never, so no timer at all rather than one that fires instantly
        if (restMinutes > 0 && moreToCome(blocks, task.blockId, next, skippedToday)) {
          setRest({
            until: Date.now() + restMinutes * 60000,
            blockName: blocks.find((b) => b.id === task.blockId)?.name ?? "",
          });
        }
      }

      const block = blocks.find((b) => b.id === task.blockId);
      const mood = celebrateTask({
        task,
        block,
        doneToday: next.filter((t) => t.status === "done").length,
        blockComplete,
        run: streak,
        // its clock so far, so finishing under the estimate can be said
        spentMs: spentOn(sessions, (x) => x.taskId === taskId, Date.now()),
      });

      holdMood(mood, 4000);
    },
    [
      tasks,
      blocks,
      sessions,
      holdMood,
      userId,
      restMinutes,
      reconcile,
      skippedToday,
      resetRun,
      bumpRun,
      setTasks,
      setSessions,
      setFocusLocked,
      setBlocks,
      setRest,
    ],
  );

  // a new name for a task, from Enter or clicking away
  const renameTask = useCallback(
    (id, name) => {
      const clean = name.trim();
      if (!clean) return;
      setTasks((prev) => {
        const next = prev.map((t) => (t.id === id ? { ...t, name: clean } : t));
        const task = next.find((t) => t.id === id);
        if (task) queueWrite(`task:${id}`, () => saveTask(task));
        return next;
      });
      markStep("rename-task");
    },
    [setTasks],
  );

  // out of the block without a trace on screen, as a finished once-task leaves: the row is kept
  // (archived), because past days hold its id. For a task moved to a day, not deleted
  const takeOutTask = useCallback(
    (id) => {
      const next = tasks.filter((t) => t.id !== id);
      setTasks(next);
      reconcile(next);
      writeNow(`task:${id}`, () => archiveTask(id));
    },
    [tasks, setTasks, reconcile],
  );

  return {
    renameTask,
    takeOutTask,
    setTaskDays,
    setTaskKind,
    setTaskMinutes,
    setTaskNote,
    addTask,
    removeTask,
    moveTask,
    reorderTasks,
    setTaskStatus,
  };
}
