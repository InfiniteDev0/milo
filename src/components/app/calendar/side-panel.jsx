"use client";

// The Calendar's side, as Oneg's planner has it (laid out as Notion Calendar's), with no lines or outlines:
//   the top        Search events (the ones that match, each opening its Edit event), and fold the side away
//   Coming up      the next five events, soonest first, each in its colour
// Coming up folds; open or shut is kept on this device (a preference, never data).

import { ChevronDown, PanelRight, Search, X } from "lucide-react";
import { usePreference } from "@/hooks/use-preference";
import { createPreference } from "@/lib/preference";
import { cn } from "@/lib/utils";
import { clockOf, minsOf } from "./events";
import { EVENT_COLOURS } from "./new-event";

const FOLDS = {
  upcoming: createPreference("milo:calendar-fold-upcoming", ["open", "shut"], "open"),
};
const ROW = "-mx-2 flex cursor-pointer items-start gap-2.5 rounded-lg px-2 py-1.5 text-start transition-colors hover:bg-foreground/[0.05]";

// every event (a day task with a time): its day and start as one moment, for sorting and "when"
function allEvents(tasks, hidden) {
  const out = [];
  for (const [key, list] of Object.entries(tasks)) {
    for (const t of list) {
      if (!t.atTime || hidden?.has(t.id)) continue;
      const day = new Date(key);
      const start = minsOf(t.atTime);
      out.push({ ...t, day, start, at: day.getTime() + start * 60000 });
    }
  }
  return out;
}

// "Today 10:00 AM", "Tomorrow 8:00 AM", "Tue, Dec 8 · 9:30 AM"
function whenOf(e) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Math.round((e.day.getTime() - today.getTime()) / 86400000);
  const time = clockOf(e.start);
  if (days === 0) return `Today ${time}`;
  if (days === 1) return `Tomorrow ${time}`;
  return `${e.day.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })} · ${time}`;
}

function EventRow({ e, onOpen }) {
  return (
    <button type="button" onClick={() => onOpen(e.id)} className={ROW}>
      <span className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: e.color ?? EVENT_COLOURS[0] }} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className={cn("truncate text-[13px] font-medium", e.done && "text-muted-foreground line-through")}>{e.title || "Untitled"}</span>
        <span className="truncate text-[11px] text-muted-foreground">{whenOf(e)}</span>
      </span>
    </button>
  );
}

// a section that folds: its heading with a chevron at the end
function Fold({ id, title, children }) {
  const pref = FOLDS[id];
  const open = usePreference(pref) === "open";
  return (
    <section className="flex flex-col gap-1 rounded-xl px-3 py-2.5">
      <button
        type="button"
        onClick={() => pref.set(open ? "shut" : "open")}
        aria-expanded={open}
        className="-mx-2 flex cursor-pointer items-center justify-between rounded-lg px-2 py-1 text-start transition-colors hover:bg-foreground/[0.05]"
      >
        <span className="text-sm font-semibold">{title}</span>
        <ChevronDown className={cn("size-4 text-muted-foreground transition-transform duration-200", !open && "-rotate-90")} />
      </button>
      {open && <div className="flex flex-col gap-1 pt-1">{children}</div>}
    </section>
  );
}

// searchRef: the search box, for "/". onOpen(id): an event's Edit event
export function CalendarSide({ searchRef, tasks, hidden, query, onQuery, onOpen, onFold }) {
  const events = allEvents(tasks, hidden);
  const words = query.trim().toLowerCase();
  const found = words
    ? events.filter((e) => [e.title, e.note].some((s) => s?.toLowerCase().includes(words))).sort((a, b) => b.at - a.at)
    : [];
  // from the start of this minute on, soonest first
  const now = new Date();
  now.setSeconds(0, 0);
  const next = events
    .filter((e) => e.at + (e.minutes || 60) * 60000 > now.getTime())
    .sort((a, b) => a.at - b.at)
    .slice(0, 5);

  return (
    <aside className="hidden w-80 shrink-0 flex-col bg-foreground/[0.025] lg:flex">
      <div className="flex h-16 shrink-0 items-center gap-1.5 px-3 pt-2">
        <label className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-lg bg-foreground/[0.05] px-2.5 text-muted-foreground focus-within:bg-foreground/[0.08]">
          <Search className="size-4 shrink-0" />
          <input
            ref={searchRef}
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && onQuery("")}
            placeholder="Search events"
            aria-label="Search events"
            className="min-w-0 flex-1 bg-transparent text-[13px] text-foreground outline-none placeholder:text-muted-foreground"
          />
          {query && (
            <button type="button" onClick={() => onQuery("")} aria-label="Clear the search" className="grid size-5 cursor-pointer place-items-center rounded hover:text-foreground">
              <X className="size-3.5" />
            </button>
          )}
        </label>
        <button
          type="button"
          onClick={onFold}
          aria-label="Fold the side panel"
          title="Fold the side panel"
          className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground"
        >
          <PanelRight className="size-4.5" />
        </button>
      </div>

      <div className="scrollbar-pill flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-1 pb-4">
        {words ? (
          <section className="flex flex-col gap-1 px-3 py-2.5">
            <span className="pb-1 text-xs text-muted-foreground">
              {found.length ? `${found.length} ${found.length === 1 ? "event" : "events"}` : "No events match that."}
            </span>
            {found.map((e) => (
              <EventRow key={e.id} e={e} onOpen={onOpen} />
            ))}
          </section>
        ) : (
          <>
            <Fold id="upcoming" title="Coming up">
              {next.length === 0 ? (
                <p className="text-xs leading-relaxed text-muted-foreground">Nothing set for a time from here on.</p>
              ) : (
                next.map((e) => <EventRow key={e.id} e={e} onOpen={onOpen} />)
              )}
            </Fold>

          </>
        )}
      </div>
    </aside>
  );
}
