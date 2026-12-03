"use client";

/* Day and Week, on CalendarJS's Schedule (@calendarjs/ce, MIT). Your events are the day tasks with a time,
   handed to it as its events, each in its own colour (teal unless another was picked); what you do in it:
     drag across empty time   New event, opened on that day and span (onSpan) — nothing is made till it's saved
     drag an event / its edge  moved, or made longer or shorter (onchangeevent), everything else on it kept
     double-click an event    Edit event (onOpen)
     Delete                   it goes, Undo first (onRemove)
   The package's React wrapper isn't in its build, so it's driven through its plain API: made in an
   effect, given new data when the tasks change elsewhere, and taken down when the view or day moves.
   It's coloured through its own --lm-* variables (globals.css, .milo-schedule), light and dark. */

import "@calendarjs/ce/dist/style.css";
import { useEffect, useRef } from "react";
import { keyOf, minsOf } from "./events";
import { EVENT_COLOURS } from "./new-event";

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const hhmm = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const dayOf = (isoDate) => {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(y, m - 1, d);
};

// every day task with a time, as the Schedule's events (less any waiting out a delete's Undo)
function eventsOf(tasks, hidden) {
  const out = [];
  for (const [key, list] of Object.entries(tasks)) {
    const date = iso(new Date(key));
    for (const t of list) {
      if (!t.atTime || hidden?.has(t.id)) continue;
      const start = minsOf(t.atTime);
      out.push({
        guid: t.id,
        title: t.title || "Untitled",
        date,
        start: t.atTime,
        end: hhmm(Math.min(start + (t.minutes || 60), 23 * 60 + 59)),
        color: t.color ?? EVENT_COLOURS[0],
      });
    }
  }
  return out;
}

const lengthOf = (e) => Math.max(15, minsOf(e.end ?? e.start) - minsOf(e.start) || 60);

// onSpan({ day, time, minutes }): a span dragged across empty time. onOpen(id): an event double-clicked.
// onRemove(ids): Delete pressed on one. hidden: ids waiting out a delete's Undo
export function ScheduleView({ tasks, setTasks, date, type, canWrite, hidden, onSpan, onOpen, onRemove }) {
  const box = useRef(null);
  const schedule = useRef(null);
  // a change the Schedule made itself: it already shows it, so it isn't handed back
  const mine = useRef(false);
  const latest = useRef({ tasks, setTasks, canWrite, hidden, onSpan, onOpen, onRemove });
  useEffect(() => {
    latest.current = { tasks, setTasks, canWrite, hidden, onSpan, onOpen, onRemove };
  });

  const day = iso(date);
  useEffect(() => {
    let alive = true;
    const el = box.current;
    // its build touches the page when loaded, so it's loaded here, in the browser
    import("@calendarjs/ce").then((mod) => {
      const { Schedule } = mod.default ?? mod;
      if (!alive || !el) return;
      el.innerHTML = "";
      schedule.current = Schedule(el, {
        type,
        value: day,
        data: eventsOf(latest.current.tasks, latest.current.hidden),
        grid: 30,
        overlap: true,
        validRange: ["06:00", "23:00"],
        // a span dragged: New event opens on it, and the Schedule makes nothing of its own ("No title")
        onbeforecreate: (self, events) => {
          const e = events[0];
          if (e) latest.current.onSpan?.({ day: dayOf(e.date ?? day), time: e.start, minutes: lengthOf(e) });
          setTimeout(() => self.resetSelection?.(), 0);
          return false;
        },
        ondblclick: (_self, e) => latest.current.onOpen?.(e.guid),
        onchangeevent: (_self, e) => {
          if (!latest.current.canWrite) return;
          mine.current = true;
          latest.current.setTasks((all) => {
            const from = Object.keys(all).find((k) => all[k].some((t) => t.id === e.guid));
            if (!from) return all;
            const old = all[from].find((t) => t.id === e.guid);
            // only where and how long change; its name, colour, note and the rest stay as they were
            const moved = { ...old, atTime: e.start, minutes: lengthOf(e) };
            const to = e.date ? keyOf(dayOf(e.date)) : from;
            if (to === from) return { ...all, [from]: all[from].map((t) => (t.id === e.guid ? moved : t)) };
            return { ...all, [from]: all[from].filter((t) => t.id !== e.guid), [to]: [...(all[to] ?? []), moved] };
          });
        },
        ondelete: (_self, e) => latest.current.onRemove?.([e.guid]),
      });
    });
    return () => {
      alive = false;
      schedule.current = null;
      if (el) el.innerHTML = "";
    };
  }, [type, day]);

  // the tasks changed somewhere else (or loaded), or a delete was undone: the Schedule is handed them
  useEffect(() => {
    if (mine.current) {
      mine.current = false;
      return;
    }
    schedule.current?.setData(eventsOf(tasks, hidden));
  }, [tasks, hidden]);

  return <div ref={box} className="milo-schedule min-h-[32rem] overflow-hidden rounded-xl" />;
}
