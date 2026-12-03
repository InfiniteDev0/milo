"use client";

/* Home's Events column, as Barista's classes: each event a card edged in its colour (teal unless another was
   picked; red, and faded, once it's over) naming it, its time (a green dot pulsing by it while it's on) and
   the first line of its note; the words start at its left edge, the tick sits in its top right corner.
   A card opens Edit event. A tick on the left (under the pointer, and while any is ticked) selects it; the
   bar at the foot (Oneg's rail, as the notes' bar) then marks them done, edits one, or deletes them (Undo
   first: the real delete runs when the toast closes). + opens New event on the day shown. Events are day tasks with a time. */

import { useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "motion/react";
import { OverflowActions } from "@/components/motion/overflow-actions";
import { SelectBox } from "@/components/app/notes/select-box";
import { toast } from "sonner";
import { CircleCheck, Pencil, Trash2, X } from "lucide-react";
import { EVENT_COLOURS, NewEvent } from "@/components/app/calendar/new-event";
import { AddButton } from "@/components/app/notes/category-panel";
import { showUndoToast } from "@/components/app/undo-toast";
import { clockOf, eventsOn, keyOf, sameDay } from "@/components/app/calendar/events";
import { playTask } from "@/lib/sound";
import { useNow } from "@/lib/time";
import { cn } from "@/lib/utils";
import { ColumnHead, dayWords } from "./column-head";

const hhmm = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

// ready: the day's tasks have loaded; failed: they couldn't be. setTasks / canWrite: as useDayTasks has them
export function DayTimeline({ date, tasks, ready, failed, setTasks, canWrite }) {
  const key = keyOf(date);
  const now = useNow(true, 30000);
  // what's ticked; what's waiting out its Undo (hidden, not yet deleted)
  const [ticked, setTicked] = useState(() => new Set());
  const [gone, setGone] = useState(() => new Set());
  // the event form: null shut, "new", or the event being edited
  const [form, setForm] = useState(null);
  const events = eventsOn(tasks, date).filter((e) => !gone.has(e.id));
  const picked = events.filter((e) => ticked.has(e.id));

  // over: done, or its time has run out; on now: today, started, not over
  const todayDay = now != null && sameDay(date, new Date(now));
  const nowMins = now == null ? 0 : new Date(now).getHours() * 60 + new Date(now).getMinutes();
  const isOver = (e) =>
    e.done || (now != null && (todayDay ? nowMins >= e.start + e.length : date.getTime() < new Date(now).setHours(0, 0, 0, 0)));
  const isOn = (e) => todayDay && !isOver(e) && nowMins >= e.start;

  const write = (change) => {
    if (!canWrite) {
      toast("Your tasks haven't loaded yet, so this can't be kept. Try again in a moment.");
      return false;
    }
    setTasks(change);
    return true;
  };
  const tick = (id) =>
    setTicked((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  // New event, or an edit: a day task with a time, on the day it was set for (an edit can move it to another)
  const save = ({ title, day, time, minutes, note, categoryId, color }) => {
    const to = keyOf(day);
    if (form === "new")
      return write((all) => ({
        ...all,
        [to]: [{ id: crypto.randomUUID(), title, done: false, atTime: time, minutes, note, categoryId, color }, ...(all[to] ?? [])],
      }));
    const was = form;
    return write((all) => {
      const old = (all[key] ?? []).find((t) => t.id === was.id);
      if (!old) return all;
      const next = { ...old, title, atTime: time, minutes, note, categoryId, color };
      if (to === key) return { ...all, [key]: all[key].map((t) => (t.id === was.id ? next : t)) };
      return { ...all, [key]: all[key].filter((t) => t.id !== was.id), [to]: [next, ...(all[to] ?? [])] };
    });
  };
  // the ticked ones done (or, if they all are, back again)
  const markDone = () => {
    const done = !picked.every((e) => e.done);
    const ids = new Set(picked.map((e) => e.id));
    if (write((all) => ({ ...all, [key]: (all[key] ?? []).map((t) => (ids.has(t.id) ? { ...t, done } : t)) }))) {
      if (done) playTask();
      setTicked(new Set());
    }
  };
  // gone at once, deleted for real only when the Undo toast closes (the ticked ones, or the one being edited)
  const remove = (which = picked) => {
    if (!canWrite) return;
    const ids = new Set(which.map((e) => e.id));
    const names = which.map((e) => e.title || "Untitled").join(", ");
    setGone((g) => new Set([...g, ...ids]));
    setTicked(new Set());
    const unhide = () => setGone((g) => new Set([...g].filter((id) => !ids.has(id))));
    showUndoToast({
      title: ids.size === 1 ? "Event deleted" : `${ids.size} events deleted`,
      hint: names,
      onUndo: unhide,
      onCommit: () => {
        setTasks((all) => ({ ...all, [key]: (all[key] ?? []).filter((t) => !ids.has(t.id)) }));
        unhide();
      },
    });
  };

  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-3">
      <ColumnHead
        title="Events"
        sub={`Events ${sameDay(date, new Date()) ? "today" : `on ${dayWords(date)}`}`}
        count={ready ? events.length : null}
        unit="event"
      >
        {ready && <AddButton label="New event" onClick={() => setForm("new")} />}
      </ColumnHead>

      {failed ? (
        <p className="py-6 text-center text-xs text-foreground/35">Your events couldn&apos;t be reached just now.</p>
      ) : !ready ? (
        <div className="flex flex-col gap-3">
          {[0, 1].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-lg bg-foreground/[0.05]" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <p className="py-6 text-center text-xs text-foreground/35">Nothing set for a time this day.</p>
      ) : (
        <div className="scrollbar-pill -mx-1 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-1 pe-3">
          {events.map((e) => {
            const over = isOver(e);
            const on = ticked.has(e.id);
            const note = e.note?.split("\n").find((l) => l.trim());
            // its colour (red once it's over): the edge, and the badge's soft fill and words
            const hue = over ? "#ef4444" : (e.color ?? EVENT_COLOURS[0]);
            return (
              // the card, the column's full width: square on its coloured edge, the words from its left edge, the
              // tick in its top right corner (under the pointer, and while any is ticked). A click opens it (ticks
              // it, while ticking)
              <div
                key={e.id}
                role="button"
                tabIndex={0}
                onClick={() => (ticked.size > 0 ? tick(e.id) : setForm(e))}
                onKeyDown={(k) => {
                  if (k.key === "Enter" || k.key === " ") {
                    k.preventDefault();
                    if (ticked.size > 0) tick(e.id);
                    else setForm(e);
                  }
                }}
                className={cn(
                  "group/row relative min-w-0 shrink-0 cursor-pointer rounded-s-none rounded-e-lg border-s-2 bg-foreground/[0.05] px-4 py-4 text-left transition-colors hover:bg-foreground/[0.08]",
                  over && "opacity-60",
                  on && "ring-2 ring-(--theme-accent)",
                )}
                style={{ borderColor: hue }}
              >
                <span
                  className={cn(
                    "absolute top-3.5 right-3.5 transition-opacity",
                    ticked.size > 0 ? "opacity-100" : "opacity-0 group-hover/row:opacity-100 focus-within:opacity-100",
                  )}
                >
                  <SelectBox checked={on} onToggle={() => tick(e.id)} />
                </span>
                  <dl className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2.5 text-sm">
                    <dt className="text-muted-foreground">Event:</dt>
                    {/* room on its right for the tick in the corner */}
                    <dd className="min-w-0 truncate pe-8 text-right">
                      <span
                        className={cn(
                          "inline-block max-w-full truncate rounded-[4px] px-2 py-0.5 align-middle text-xs font-semibold",
                          e.done && "line-through",
                        )}
                        style={{
                          background: `color-mix(in srgb, ${hue} 16%, transparent)`,
                          color: `color-mix(in srgb, ${hue} 80%, var(--foreground))`,
                        }}
                      >
                        {e.title || "Untitled"}
                      </span>
                    </dd>
                    <dt className="text-muted-foreground">Time:</dt>
                    <dd className="flex min-w-0 items-center justify-end gap-1.5">
                      {/* on now: a green dot, pulsing */}
                      {isOn(e) && (
                        <span aria-label="On now" className="relative flex size-1.5 shrink-0">
                          <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                          <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
                        </span>
                      )}
                      <span className="truncate">
                        {clockOf(e.start)} – {clockOf(e.start + e.length)}
                      </span>
                    </dd>
                    <dt className="text-muted-foreground">Note:</dt>
                    <dd className="truncate text-right">{note || "—"}</dd>
                  </dl>
              </div>
            );
          })}
        </div>
      )}

      {/* the ticked ones' bar, floating at the foot of the screen */}
      {ticked.size > 0 &&
        typeof document !== "undefined" &&
        createPortal(
          <motion.div
            role="toolbar"
            aria-label="Selected events"
            initial={{ opacity: 0, y: 16, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="fixed bottom-6 left-1/2 z-[120] max-w-[calc(100vw-2rem)]"
          >
            <OverflowActions
              primaryActions={[
                {
                  id: "count",
                  label: <span className="tabular-nums">{picked.length} selected</span>,
                  icon: <X />,
                  title: "Clear selection",
                  onClick: () => setTicked(new Set()),
                },
                {
                  id: "done",
                  label: picked.length > 0 && picked.every((e) => e.done) ? "Not done" : "Done",
                  icon: <CircleCheck />,
                  onClick: markDone,
                },
                ...(picked.length === 1
                  ? [
                      {
                        id: "edit",
                        label: "Edit",
                        icon: <Pencil />,
                        onClick: () => {
                          setForm(picked[0]);
                          setTicked(new Set());
                        },
                      },
                    ]
                  : []),
                { id: "delete", label: "Delete", icon: <Trash2 />, tone: "danger", onClick: () => remove() },
              ]}
              overflowActions={[]}
              classNames={{ track: "bg-popover text-popover-foreground shadow-xl", action: "bg-muted hover:bg-muted/70" }}
            />
          </motion.div>,
          document.body,
        )}

      <NewEvent
        open={form !== null}
        onOpenChange={(o) => !o && setForm(null)}
        day={date}
        onAdd={save}
        initial={
          form && form !== "new"
            ? { title: form.title, time: hhmm(form.start), minutes: form.length, note: form.note ?? "", categoryId: form.categoryId ?? null, color: form.color ?? null }
            : undefined
        }
        onDelete={form && form !== "new" ? () => remove([form]) : undefined}
      />
    </section>
  );
}
