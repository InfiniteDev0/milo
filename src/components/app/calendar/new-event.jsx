"use client";

/* New event, made like New task (notes/new-task-dialog.jsx): its name, the day (Today, Tomorrow or any day
   from the little calendar), when it starts (Milo's time field; a new one on the next half hour from now), its
   colour (the card's edge and badge; teal unless another is picked, kept once migration 0024 is in), its label, how long (chips), and a note —
   with a line under them saying exactly when it is. It becomes a day task with a time, on that day.
   Given an event (initial: title, time, minutes, note, categoryId, color), it's Edit event, filled in from it,
   with Delete at its foot when onDelete is given. preset ({ time, minutes }) starts a new one at a time (a span
   dragged across the Calendar's Day or Week). Add / Save: Enter in the name, or Ctrl Enter anywhere. */

import { useState } from "react";
import { CalendarDays, Check, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { checkDayTaskColors } from "@/lib/db/day-tasks";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { presetLabel } from "@/lib/duration";
import { cn } from "@/lib/utils";
import { MiniCalendar } from "../notes/mini-calendar";
import { CHIP, CHIP_ON, FIELD, LABEL } from "../notes/new-task-styles";
import { TimeField } from "../notes/time-field";
import { LabelMenu } from "../tasks-view/label-menu";
import { clockOf } from "./events";

const LENGTHS = [15, 30, 45, 60, 90, 120];
// an event's colours: teal first (the default), then the labels' own
export const EVENT_COLOURS = ["#14b8a6", "#2f80ed", "#9a6dd7", "#e255a1", "#e07c39", "#dfab01", "#00b86b", "#e5534b"];
// a box to type in: a border (not a ring), so the scrolling column never clips it
const BOX =
  "w-full rounded-lg border border-foreground/12 bg-foreground/4 px-3 outline-none transition-colors placeholder:text-muted-foreground focus:border-(--theme-accent)";
const at = (offset) => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  return d;
};
const same = (a, b) => a.toDateString() === b.toDateString();
// a new event starts on the next half hour from now ("12:55 AM" → "1:00 AM"), never past 11:30 PM
const nextSlot = () => {
  const now = new Date();
  const m = Math.min(23 * 60 + 30, Math.ceil((now.getHours() * 60 + now.getMinutes() + 1) / 30) * 30);
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};
const minsOf = (t) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};

export function NewEvent({ open, onOpenChange, day, onAdd, initial, preset, onDelete }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
        {/* a fresh form every time it opens */}
        {open && (
          <Form
            day={day}
            initial={initial}
            preset={preset}
            onAdd={onAdd}
            onDelete={onDelete}
            onDone={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function Form({ day: startDay, initial, preset, onAdd, onDelete, onDone }) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [day, setDay] = useState(() => {
    const d = new Date(startDay);
    d.setHours(0, 0, 0, 0);
    return d;
  });
  const [picking, setPicking] = useState(false);
  const [time, setTime] = useState(() => initial?.time ?? preset?.time ?? nextSlot());
  const [minutes, setMinutes] = useState(initial?.minutes ?? preset?.minutes ?? 60);
  const [label, setLabel] = useState(initial?.categoryId ?? null);
  const [note, setNote] = useState(initial?.note ?? "");
  const [color, setColor] = useState(initial?.color ?? null);
  // a colour picked: kept only once the database has somewhere for it (0024)
  const pickColor = async (c) => {
    if (!(await checkDayTaskColors())) return toast("Event colours switch on once migration 0024 is run in Supabase.");
    setColor(c === EVENT_COLOURS[0] ? null : c);
  };
  const ready = title.trim() !== "" && !!time;
  const otherDay = !same(day, at(0)) && !same(day, at(1));
  const lengths = LENGTHS.includes(minutes) ? LENGTHS : [...LENGTHS, minutes].sort((a, b) => a - b);

  const submit = () => {
    if (!ready) return;
    if (onAdd({ title: title.trim(), day, time, minutes, note: note.trim(), categoryId: label, color })) onDone();
  };

  return (
    <div
      className="flex min-h-0 flex-col"
      onKeyDown={(e) => {
        if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
          e.preventDefault();
          submit();
        }
      }}
    >
      <div className="flex flex-col gap-1 px-5 pt-5 pb-4">
        <DialogTitle className="text-lg font-semibold">{initial ? "Edit event" : "New event"}</DialogTitle>
        <DialogDescription className="text-sm text-muted-foreground">
          {ready
            ? `${day.toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" })} · ${clockOf(minsOf(time))} – ${clockOf(minsOf(time) + minutes)}`
            : "It goes on its day, at its time."}
        </DialogDescription>
      </div>

      {/* *:shrink-0: in a column that scrolls, nothing gets squeezed to fit */}
      <div className="scrollbar-pill flex min-h-0 flex-col gap-5 overflow-y-auto px-5 pb-5 *:shrink-0">
        <label className={FIELD}>
          <span className={LABEL}>Name</span>
          <input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.ctrlKey && !e.metaKey) {
                e.preventDefault();
                submit();
              }
            }}
            placeholder="What is it?"
            aria-label="Event name"
            className={cn(BOX, "h-12 text-base")}
          />
        </label>

        <div className={FIELD}>
          <span className={LABEL}>Day</span>
          <div className="flex flex-wrap items-center gap-1.5">
            <button type="button" onClick={() => setDay(at(0))} className={cn(CHIP, same(day, at(0)) && CHIP_ON)}>
              Today
            </button>
            <button type="button" onClick={() => setDay(at(1))} className={cn(CHIP, same(day, at(1)) && CHIP_ON)}>
              Tomorrow
            </button>
            <Popover open={picking} onOpenChange={setPicking}>
              <PopoverTrigger className={cn(CHIP, otherDay && CHIP_ON)}>
                <CalendarDays className="size-3.5" />
                {otherDay ? day.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" }) : "Pick a day"}
              </PopoverTrigger>
              <PopoverContent align="start" sideOffset={6} className="w-auto p-3">
                <MiniCalendar
                  value={day}
                  onPick={(d) => {
                    setDay(d);
                    setPicking(false);
                  }}
                />
              </PopoverContent>
            </Popover>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className={FIELD}>
            <span className={LABEL}>Starts</span>
            <TimeField value={time} onChange={setTime} />
          </div>
          <div className={FIELD}>
            <span className={LABEL}>Label</span>
            {/* on hover, a grey × takes the label off */}
            <div className="group/label flex items-center gap-1.5">
              <LabelMenu value={label} onChange={setLabel} big />
              {label && (
                <button
                  type="button"
                  onClick={() => setLabel(null)}
                  aria-label="Remove the label"
                  className="flex size-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground opacity-0 transition-opacity group-hover/label:opacity-100 hover:bg-foreground/8 hover:text-foreground focus-visible:opacity-100"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className={FIELD}>
          <span className={LABEL}>How long</span>
          <div className="flex flex-wrap gap-1.5">
            {lengths.map((m) => (
              <button key={m} type="button" onClick={() => setMinutes(m)} className={cn(CHIP, minutes === m && CHIP_ON)}>
                {presetLabel(m)}
              </button>
            ))}
          </div>
        </div>

        <div className={FIELD}>
          <span className={LABEL}>Colour</span>
          <div className="flex flex-wrap items-center gap-2">
            {EVENT_COLOURS.map((c) => {
              const on = (color ?? EVENT_COLOURS[0]) === c;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => pickColor(c)}
                  aria-label={`Colour ${c}`}
                  aria-pressed={on}
                  style={{ background: c }}
                  className={cn(
                    "flex size-7 cursor-pointer items-center justify-center rounded-full transition-transform hover:scale-110",
                    on && "ring-2 ring-foreground/70 ring-offset-2 ring-offset-popover",
                  )}
                >
                  {on && <Check className="size-3.5 text-white" strokeWidth={3} />}
                </button>
              );
            })}
          </div>
        </div>

        <div className={FIELD}>
          <span className={LABEL}>Note</span>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            placeholder="Where, who, anything to remember"
            aria-label="Note"
            className={cn(BOX, "resize-none py-2 text-sm")}
          />
        </div>
      </div>

      <div className="flex items-center gap-2 border-t border-border px-5 py-3.5">
        {initial && onDelete && (
          <button
            type="button"
            onClick={() => {
              onDelete();
              onDone();
            }}
            className="flex h-9 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-red-600 transition-colors hover:bg-red-500/10 dark:text-red-400"
          >
            <Trash2 className="size-4" />
            Delete
          </button>
        )}
        <span className="flex-1" />
        <button
          type="button"
          onClick={onDone}
          className="h-9 cursor-pointer rounded-lg px-4 text-sm font-medium transition-colors hover:bg-foreground/8"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={submit}
          disabled={!ready}
          className="h-9 cursor-pointer rounded-lg bg-solid px-4 text-sm font-medium text-solid-ink transition-colors hover:bg-solid-hover disabled:cursor-default disabled:opacity-40"
        >
          {initial ? "Save" : "Add event"}
        </button>
      </div>
    </div>
  );
}
