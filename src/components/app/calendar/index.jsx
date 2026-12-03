"use client";

/* The Calendar page: the month (or a week, or a day) and what's on it, and beside it the side panel (search
   and Coming up — side-panel.jsx). Events are the day tasks that have a time of day, so a task
   given a time in the Tasks view shows here, and an event added here is a day task with a time (saved
   through the same use-day-tasks as the Tasks view).

   Every add, edit and delete goes through the one dialog (new-event.jsx), the same as Home's:
     New event (or C)              the dialog, on the day shown
     a span dragged (Day / Week)   the dialog, on that day and time — nothing's made till it's saved
     + on a month's day            the dialog, on that day
     an event (double-click in Day / Week, click in Month)   Edit event: name, day, time, length, label,
                                   colour, note, Delete
     Delete on an event (Day / Week), or in the dialog   gone at once, for real when the Undo toast closes
   The top (heading, ‹ Today ›, the view menu, New event) stays as the page scrolls. The heading opens the
   month picker. The view menu (Oneg's): Day, Week, Month, Number of days (2–14, Milo's own grid), and View
   settings — Weekends, Week numbers, General settings. Keys: C new · T today · ← → move · D/1 day · W/0
   week · M month · 2–9 that many days · / find · Ctrl Shift E weekends · Ctrl , settings. ?new opens New
   event straight away. Nothing here is overdue or missed. */

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, PanelRight, Plus } from "lucide-react";
import { toast } from "sonner";
import { useDayTasks } from "@/components/app/tasks-view/use-day-tasks";
import { showUndoToast } from "@/components/app/undo-toast";
import { usePreference } from "@/hooks/use-preference";
import { createPreference } from "@/lib/preference";
import { MonthPicker } from "./month-picker";
import { NewEvent } from "./new-event";
import { ScheduleView } from "./schedule";
import { CalendarSide } from "./side-panel";
import { DaysGrid, MonthGrid } from "./views";
import { ViewMenu } from "./view-menu";
import { addDays, keyOf, weekNumber, weekOf } from "./events";

// the back and forward buttons: round and filled, so they're seen
const ROUND =
  "flex size-9 cursor-pointer items-center justify-center rounded-full bg-foreground/[0.06] transition-colors hover:bg-foreground/[0.1]";
// device settings: Saturday and Sunday shown, and the side panel open
const WEEKENDS = createPreference("milo:calendar-weekends", ["on", "off"], "on");
const SIDE = createPreference("milo:calendar-side", ["open", "closed"], "open");
const WEEK_NUMBERS = createPreference("milo:calendar-week-numbers", ["on", "off"], "off");
// typing somewhere: the page's keys stay out of the way
const typing = (el) => el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));

export function CalendarView() {
  const { tasks, setTasks, canWrite, loadFailed } = useDayTasks();
  const [view, setView] = useState("month");
  // Number of days: how many
  const [count, setCount] = useState(3);
  const show = (next, n) => {
    setView(next);
    if (next === "days" && n) setCount(n);
  };
  const [date, setDate] = useState(() => new Date());
  const weekends = usePreference(WEEKENDS) === "on";
  const side = usePreference(SIDE) === "open";
  const weekNumbers = usePreference(WEEK_NUMBERS) === "on";
  const [query, setQuery] = useState("");
  const search = useRef(null);
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  // the dialog: null shut; { day, preset } a new event; { key, task } one being edited
  const [form, setForm] = useState(() => (params.has("new") ? { day: new Date() } : null));
  // events waiting out a delete's Undo: hidden everywhere, deleted for real when the toast closes
  const [gone, setGone] = useState(() => new Set());
  useEffect(() => {
    if (params.has("new")) router.replace(pathname, { scroll: false });
  }, [params, router, pathname]);

  const step = (n) =>
    setDate((d) =>
      view === "month"
        ? new Date(d.getFullYear(), d.getMonth() + n, 1)
        : addDays(d, view === "week" ? 7 * n : view === "days" ? count * n : n),
    );
  const openDay = (d) => {
    setDate(d);
    setView("day");
  };
  // an event by id, wherever it sits
  const find = (id) => {
    for (const [key, list] of Object.entries(tasks)) {
      const task = list.find((t) => t.id === id);
      if (task) return { key, task };
    }
    return null;
  };
  const openEvent = (id) => {
    const hit = find(id);
    if (hit?.task.atTime) setForm(hit);
  };

  // New event, or an edit (which can move it to another day): a day task with a time
  const save = ({ title, day, time, minutes, note, categoryId, color }) => {
    if (!canWrite) {
      toast("Your tasks haven't loaded yet, so this can't be kept. Try again in a moment.");
      return false;
    }
    const to = keyOf(day);
    if (!form?.task) {
      setTasks((all) => ({ ...all, [to]: [{ id: crypto.randomUUID(), title, done: false, atTime: time, minutes, note, categoryId, color }, ...(all[to] ?? [])] }));
      return true;
    }
    const { key: from, task } = form;
    setTasks((all) => {
      const old = (all[from] ?? []).find((t) => t.id === task.id);
      if (!old) return all;
      const next = { ...old, title, atTime: time, minutes, note, categoryId, color };
      if (to === from) return { ...all, [from]: all[from].map((t) => (t.id === task.id ? next : t)) };
      return { ...all, [from]: all[from].filter((t) => t.id !== task.id), [to]: [next, ...(all[to] ?? [])] };
    });
    return true;
  };
  // gone at once, deleted for real only when the Undo toast closes
  const remove = (ids) => {
    if (!canWrite || !ids.length) return;
    const going = new Set(ids);
    const names = ids.map((id) => find(id)?.task.title || "Untitled").join(", ");
    setGone((g) => new Set([...g, ...going]));
    const unhide = () => setGone((g) => new Set([...g].filter((id) => !going.has(id))));
    showUndoToast({
      title: going.size === 1 ? "Event deleted" : `${going.size} events deleted`,
      hint: names,
      onUndo: unhide,
      onCommit: () => {
        setTasks((all) => Object.fromEntries(Object.entries(all).map(([k, list]) => [k, list.filter((t) => !going.has(t.id))])));
        unhide();
      },
    });
  };

  // the page's keys, while nothing's being typed and no dialog is up
  const latest = useRef({});
  useEffect(() => {
    latest.current = { form, step, router };
  });
  useEffect(() => {
    const onKey = (e) => {
      if (latest.current.form || typing(document.activeElement) || e.altKey || e.metaKey) return;
      if (e.ctrlKey) {
        if (e.shiftKey && e.key.toLowerCase() === "e") {
          e.preventDefault();
          WEEKENDS.set(WEEKENDS.get() === "on" ? "off" : "on");
        }
        // General settings
        if (!e.shiftKey && e.key === ",") {
          e.preventDefault();
          latest.current.router.push("/settings");
        }
        return;
      }
      // 2 … 9: that many days
      if (/^[2-9]$/.test(e.key)) {
        e.preventDefault();
        show("days", Number(e.key));
        return;
      }
      const act = {
        c: () => setForm({ day: new Date() }),
        t: () => setDate(new Date()),
        arrowleft: () => latest.current.step(-1),
        arrowright: () => latest.current.step(1),
        d: () => setView("day"),
        1: () => setView("day"),
        w: () => setView("week"),
        0: () => setView("week"),
        m: () => setView("month"),
        "/": () => {
          SIDE.set("open");
          setTimeout(() => search.current?.focus(), 0);
        },
      }[e.key.toLowerCase()];
      if (!act) return;
      e.preventDefault();
      act();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const span = (a, b) => `${a.toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${b.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
  const heading =
    (view === "month"
      ? date.toLocaleDateString("en-US", { month: "long", year: "numeric" })
      : view === "week"
        ? span(weekOf(date), addDays(weekOf(date), weekends ? 6 : 4))
        : view === "days"
          ? span(date, addDays(date, count - 1))
          : date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })) +
    // with week numbers on, the week's number after a week or a span of days
    (weekNumbers && (view === "week" || view === "days") ? ` · Week ${weekNumber(view === "week" ? weekOf(date) : date)}` : "");

  return (
    <div className="flex min-h-0 flex-1">
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto px-4 pb-10 md:px-10">
        {/* the top stays as the page scrolls under it */}
        <header className="sticky top-0 z-30 -mx-4 mb-3 flex flex-wrap items-center gap-3 bg-card px-4 pt-6 pb-4 md:-mx-10 md:px-10 dark:bg-neutral-950">
          {/* the heading: click it for any month */}
          <MonthPicker date={date} onPick={setDate}>
            <h1>{heading}</h1>
          </MonthPicker>
          <div className="flex items-center gap-1.5">
            <button type="button" aria-label="Back" onClick={() => step(-1)} className={ROUND}>
              <ChevronLeft className="size-4" />
            </button>
            <button type="button" onClick={() => setDate(new Date())} className="h-9 cursor-pointer rounded-full bg-foreground/[0.06] px-4 text-sm font-medium transition-colors hover:bg-foreground/[0.1]">
              Today
            </button>
            <button type="button" aria-label="Forward" onClick={() => step(1)} className={ROUND}>
              <ChevronRight className="size-4" />
            </button>
          </div>
          <ViewMenu
            view={view}
            count={count}
            weekends={weekends}
            weekNumbers={weekNumbers}
            onView={show}
            onWeekends={() => WEEKENDS.set(weekends ? "off" : "on")}
            onWeekNumbers={() => WEEK_NUMBERS.set(weekNumbers ? "off" : "on")}
            onSettings={() => router.push("/settings")}
          />
          <button type="button" onClick={() => setForm({ day: date })} className="flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-foreground px-4 text-sm font-medium text-background">
            <Plus className="size-4" />
            New event
          </button>
          {!side && (
            <button type="button" onClick={() => SIDE.set("open")} aria-label="Open the side panel" title="Open the side panel" className={ROUND}>
              <PanelRight className="size-4" />
            </button>
          )}
        </header>

        {/* a failed read never shows as an empty calendar */}
        {loadFailed ? (
          <p className="py-16 text-center text-sm text-muted-foreground">Your calendar couldn&apos;t be reached just now. It&apos;ll be here when the connection is back.</p>
        ) : view === "month" ? (
          <MonthGrid
            tasks={tasks}
            date={date}
            weekends={weekends}
            weekNumbers={weekNumbers}
            hidden={gone}
            onDay={openDay}
            onAdd={(d) => setForm({ day: d })}
            onOpen={(e) => openEvent(e.id)}
          />
        ) : view === "days" ? (
          // Number of days: Milo's own grid — click an event to open it, empty time for New event there
          <DaysGrid
            tasks={tasks}
            start={date}
            count={count}
            hidden={gone}
            onOpen={openEvent}
            onSlot={(day, time) => setForm({ day, preset: { time, minutes: 60 } })}
          />
        ) : (
          // Day and Week: CalendarJS's Schedule — drag a span for New event, drag an event to move or stretch it
          <ScheduleView
            tasks={tasks}
            setTasks={setTasks}
            canWrite={canWrite}
            date={date}
            type={view === "week" && !weekends ? "weekdays" : view}
            hidden={gone}
            onSpan={({ day, time, minutes }) => setForm({ day, preset: { time, minutes } })}
            onOpen={openEvent}
            onRemove={remove}
          />
        )}
      </div>

      {side && (
        <CalendarSide
          searchRef={search}
          tasks={tasks}
          hidden={gone}
          query={query}
          onQuery={setQuery}
          onOpen={openEvent}
          onFold={() => SIDE.set("closed")}
        />
      )}

      <NewEvent
        open={form !== null}
        onOpenChange={(o) => !o && setForm(null)}
        day={form?.task ? new Date(form.key) : (form?.day ?? date)}
        preset={form?.preset}
        initial={
          form?.task
            ? {
                title: form.task.title,
                time: form.task.atTime,
                minutes: form.task.minutes ?? 60,
                note: form.task.note ?? "",
                categoryId: form.task.categoryId ?? null,
                color: form.task.color ?? null,
              }
            : undefined
        }
        onAdd={save}
        onDelete={form?.task ? () => remove([form.task.id]) : undefined}
      />
    </div>
  );
}
