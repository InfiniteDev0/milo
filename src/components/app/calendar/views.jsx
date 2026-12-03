"use client";

// The calendar, three ways. Today: the hours across, the day's events laid on them as blocks (the home
// page's strip). Week: seven days side by side, the hours down. Month: the month's days, each with what's
// on it. Events are yellow, with a line down their left, as the design has them.

import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { EVENT_COLOURS } from "./new-event";
import { WEEKDAYS, addDays, clockOf, eventsOn, hhmm, hourLabel, keyOf, monthGrid, sameDay, weekNumber, weekOf } from "./events";

const EVENT = "border-l-[3px] border-yellow-400 bg-yellow-400/12 text-yellow-200 dark:text-yellow-200";
const EVENT_LIGHT = "text-yellow-800";

// Today: the hours left to right, the events on them
export function DayStrip({ tasks, date, from = 8, to = 20, hourWidth = 140 }) {
  const events = eventsOn(tasks, date);
  const hours = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const now = new Date();
  const nowAt = sameDay(now, date) ? now.getHours() * 60 + now.getMinutes() : null;
  return (
    <div className="scrollbar-none overflow-x-auto">
      <div className="relative" style={{ width: hours.length * hourWidth }}>
        <div className="flex">
          {hours.map((h) => (
            <div
              key={h}
              style={{ width: hourWidth }}
              className={cn(
                "shrink-0 py-2 text-center text-sm text-muted-foreground",
                nowAt != null && Math.floor(nowAt / 60) === h && "font-medium text-foreground",
              )}
            >
              {hourLabel(h)}
            </div>
          ))}
        </div>
        <div className="relative flex h-32 border-t border-foreground/8">
          {hours.map((h) => (
            <div key={h} style={{ width: hourWidth }} className="shrink-0 border-r border-foreground/8 last:border-r-0" />
          ))}
          {events.map((e) => {
            const left = ((e.start - from * 60) / 60) * hourWidth;
            const width = Math.max(64, (e.length / 60) * hourWidth - 8);
            if (left + width < 0 || e.start > to * 60 + 60) return null;
            return (
              <div
                key={e.id}
                style={{ left: Math.max(0, left) + 4, width }}
                className={cn("absolute top-2 bottom-2 overflow-hidden rounded-md px-2.5 py-2", EVENT, EVENT_LIGHT)}
              >
                <p className={cn("line-clamp-2 text-[15px] font-semibold leading-snug", e.done && "line-through opacity-60")}>{e.title}</p>
                <p className="mt-1 text-xs opacity-80">{clockOf(e.start)}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// Week: seven days side by side, the hours down
export function WeekGrid({ tasks, date, from = 7, to = 22, hourHeight = 48, onDay }) {
  const start = weekOf(date);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const hours = Array.from({ length: to - from }, (_, i) => from + i);
  const today = new Date();
  return (
    <div className="flex min-h-0">
      <div className="w-14 shrink-0 pt-10">
        {hours.map((h) => (
          <div key={h} style={{ height: hourHeight }} className="-mt-2 pr-2 text-right text-xs text-muted-foreground">
            {hourLabel(h)}
          </div>
        ))}
      </div>
      <div className="grid min-w-0 flex-1 grid-cols-7">
        {days.map((d, i) => (
          <div key={i} className="min-w-0 border-l border-foreground/8">
            <button
              type="button"
              onClick={() => onDay?.(d)}
              className={cn(
                "flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 text-sm",
                sameDay(d, today) ? "font-semibold text-foreground" : "text-muted-foreground",
              )}
            >
              {WEEKDAYS[i]}
              <span className={cn("rounded-md px-1.5", sameDay(d, today) && "bg-(--theme-accent) text-white")}>{d.getDate()}</span>
            </button>
            <div className="relative" style={{ height: hours.length * hourHeight }}>
              {hours.map((h) => (
                <div key={h} style={{ height: hourHeight }} className="border-t border-foreground/8" />
              ))}
              {eventsOn(tasks, d).map((e) => {
                const top = ((e.start - from * 60) / 60) * hourHeight;
                if (top < 0 || top > hours.length * hourHeight) return null;
                return (
                  <div
                    key={e.id}
                    style={{ top: top + 2, height: Math.max(22, (e.length / 60) * hourHeight - 4) }}
                    className={cn("absolute inset-x-1 overflow-hidden rounded-md px-1.5 py-1", EVENT, EVENT_LIGHT)}
                  >
                    <p className={cn("truncate text-xs font-semibold", e.done && "line-through opacity-60")}>{e.title}</p>
                    <p className="truncate text-[11px] opacity-80">{clockOf(e.start)}</p>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// Number of days (2 to 14, from the day shown): the days side by side, the hours down, Milo's own grid (the
// Schedule only draws a day or a week). Each event in its colour; a click on one opens it, a click on empty
// time starts New event there (to the half hour). hidden: ids waiting out a delete's Undo
export function DaysGrid({ tasks, start, count, hidden, from = 6, to = 23, hourHeight = 52, onOpen, onSlot }) {
  const days = Array.from({ length: count }, (_, i) => addDays(start, i));
  const hours = Array.from({ length: to - from }, (_, i) => from + i);
  const today = new Date();
  return (
    <div className="flex min-h-0">
      <div className="w-14 shrink-0 pt-14">
        {hours.map((h) => (
          <div key={h} style={{ height: hourHeight }} className="-mt-2 pr-2 text-right text-[11px] text-muted-foreground">
            {hourLabel(h)}
          </div>
        ))}
      </div>
      <div className="grid min-w-0 flex-1" style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}>
        {days.map((d) => {
          const on = sameDay(d, today);
          return (
            <div key={keyOf(d)} className="min-w-0 border-l border-foreground/[0.06]">
              {/* the weekday small and grey over the date; today's date in the accent colour */}
              <div className="flex h-14 flex-col items-center justify-center gap-0.5">
                <span className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                  {d.toLocaleDateString("en-US", { weekday: "short" })}
                </span>
                <span className={cn("text-base font-medium", on && "text-(--theme-accent)")}>{d.getDate()}</span>
              </div>
              <div
                role="presentation"
                onClick={(ev) => {
                  const y = ev.clientY - ev.currentTarget.getBoundingClientRect().top;
                  onSlot?.(d, hhmm(from * 60 + Math.floor((y / hourHeight) * 2) * 30));
                }}
                className="relative cursor-pointer"
                style={{ height: hours.length * hourHeight }}
              >
                {hours.map((h) => (
                  <div key={h} style={{ height: hourHeight }} className="border-t border-foreground/[0.06]" />
                ))}
                {eventsOn(tasks, d)
                  .filter((e) => !hidden?.has(e.id))
                  .map((e) => {
                    const top = ((e.start - from * 60) / 60) * hourHeight;
                    if (top < 0 || top > hours.length * hourHeight) return null;
                    const c = e.color ?? EVENT_COLOURS[0];
                    return (
                      <button
                        key={e.id}
                        type="button"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          onOpen?.(e.id);
                        }}
                        style={{ top: top + 2, height: Math.max(24, (e.length / 60) * hourHeight - 4), background: c }}
                        className="absolute inset-x-1 cursor-pointer overflow-hidden rounded-md px-1.5 py-1 text-left text-white transition-opacity hover:opacity-90"
                      >
                        <p className={cn("truncate text-xs font-semibold", e.done && "line-through opacity-70")}>{e.title || "Untitled"}</p>
                        <p className="truncate text-[11px] opacity-85">
                          {clockOf(e.start)} – {clockOf(e.start + e.length)}
                        </p>
                      </button>
                    );
                  })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// each event as a chip in its own colour (teal unless another was picked): a soft fill, no outline
const chip = (e) => {
  const c = e.color ?? EVENT_COLOURS[0];
  return { background: `color-mix(in srgb, ${c} 18%, transparent)`, color: `color-mix(in srgb, ${c} 82%, var(--foreground))` };
};

// Month: every day a soft box (as the phone's calendar), a touch brighter under the pointer, its events as
// chips. A day opens as Day; under the pointer a + in its corner starts New event on it; a chip opens that
// event. hidden: ids waiting out a delete's Undo. weekends false: Monday to Friday only, five columns.
// weekNumbers: each week's number at the start of its row
export function MonthGrid({ tasks, date, compact = false, weekends = true, weekNumbers = false, onDay, onAdd, onOpen, hidden }) {
  const days = weekends ? monthGrid(date) : monthGrid(date).filter((d) => d.getDay() !== 0 && d.getDay() !== 6);
  const heads = weekends ? WEEKDAYS : WEEKDAYS.slice(0, 5);
  const per = weekends ? 7 : 5;
  // with week numbers, a narrow first column for them
  const cols = weekNumbers
    ? weekends
      ? "grid-cols-[2.25rem_repeat(7,minmax(0,1fr))]"
      : "grid-cols-[2.25rem_repeat(5,minmax(0,1fr))]"
    : weekends
      ? "grid-cols-7"
      : "grid-cols-5";
  const today = new Date();
  const fit = compact ? 1 : 3;
  return (
    <div>
      <div className={cn("grid pb-1", cols)}>
        {weekNumbers && <div />}
        {heads.map((w) => (
          <div key={w} className="py-1 text-center text-xs text-muted-foreground">
            {w}
          </div>
        ))}
      </div>
      <div className={cn("grid gap-1.5", cols)}>
        {days.map((d, i) => {
          const inMonth = d.getMonth() === date.getMonth();
          // a row's first day: its week number before it
          const number = weekNumbers && i % per === 0 && (
            <div key={`w${i}`} className="pt-2.5 text-center text-[11px] font-medium text-muted-foreground tabular-nums">
              W{weekNumber(d)}
            </div>
          );
          const events = eventsOn(tasks, d).filter((e) => !hidden?.has(e.id));
          const cell = (
            <div
              key={i}
              role="button"
              tabIndex={0}
              onClick={() => onDay?.(d)}
              onKeyDown={(k) => {
                if (k.key === "Enter" || k.key === " ") {
                  k.preventDefault();
                  onDay?.(d);
                }
              }}
              className={cn(
                "group/day relative flex cursor-pointer flex-col gap-1 rounded-xl bg-foreground/[0.04] p-2 text-left transition-colors hover:bg-foreground/[0.08]",
                compact ? "min-h-14" : "min-h-24",
                !inMonth && "opacity-35",
              )}
            >
              <span
                className={cn(
                  "self-start rounded-md px-1.5 text-sm",
                  sameDay(d, today) ? "bg-(--theme-accent) font-semibold text-white" : "text-foreground/80",
                )}
              >
                {d.getDate()}
              </span>
              {onAdd && (
                <button
                  type="button"
                  aria-label={`New event on ${d.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`}
                  onClick={(ev) => {
                    ev.stopPropagation();
                    onAdd(d);
                  }}
                  className="absolute top-1.5 right-1.5 flex size-6 cursor-pointer items-center justify-center rounded-full bg-foreground/10 opacity-0 transition-opacity group-hover/day:opacity-100 hover:bg-foreground/20 focus-visible:opacity-100"
                >
                  <Plus className="size-3.5" />
                </button>
              )}
              {events.slice(0, fit).map((e) => (
                <button
                  key={e.id}
                  type="button"
                  onClick={(ev) => {
                    ev.stopPropagation();
                    onOpen?.(e);
                  }}
                  style={chip(e)}
                  className={cn("cursor-pointer truncate rounded-md px-1.5 py-0.5 text-left text-[11px] font-medium transition-opacity hover:opacity-80", e.done && "line-through")}
                >
                  {compact ? clockOf(e.start) : e.title || "Untitled"}
                </button>
              ))}
              {events.length > fit && <span className="px-1.5 text-[11px] text-muted-foreground">+{events.length - fit}</span>}
            </div>
          );
          return number ? [number, cell] : cell;
        })}
      </div>
    </div>
  );
}
