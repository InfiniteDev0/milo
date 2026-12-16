"use client";

/* Home: the greeting and the day's heading (‹ › moves it), on its sky (morning or night), then the body over
   them — that day's events, notes and tasks in three columns. On a narrow screen they stack.
   Scrolling slides the body up over the greeting and hides it, as the phone's card covers its sky; the
   body's top corners start big and round over the sky and tighten as it rises, down to the window's own
   corner once it's shut, so it fits that corner. On today, Next up (next-up.jsx) sits across the body's top.
   Nothing here counts what's left or missed. */

import { useEffect, useRef, useState } from "react";
import { HomeGreeting } from "@/components/app/home-greeting";
import { useBlocks } from "@/components/app/blocks-provider";
import { keyOf, sameDay } from "@/components/app/calendar/events";
import { alsoDone } from "@/components/app/celebrate";
import { useDayTasks } from "@/components/app/tasks-view/use-day-tasks";
import { gentle } from "@/lib/feelings";
import { stampToday } from "@/lib/stamp";
import { cn } from "@/lib/utils";
import { DayLists } from "./day-lists";
import { DayTimeline } from "./day-timeline";
import { NextUp } from "./next-up";
import { NotesRow } from "./notes-row";
import { useFeeling } from "./use-feeling";
import { useNext } from "./use-next";
import { useRecord } from "./use-record";
import { useStreak } from "./use-streak";
import { useTick } from "./use-tick";

// how round the body's top corners are over the open sky
const OPEN = 48;
// how far the body overlaps the sky's foot (-mt-12): as deep as the curve, so the whole curve shows sky
const OVERLAP = 48;

export function HomeBody() {
  const day = useDayTasks();
  const [date, setDate] = useState(() => new Date());
  const body = useRef(null);
  const blocks = useBlocks();
  const feel = useFeeling(day.userId, stampToday());
  const soft = gentle(feel.feeling);
  const record = useRecord(day.userId);
  const ready = day.hydrated && !day.loadFailed && blocks.hydrated && !blocks.loadFailed;
  const streak = useStreak({ record, dayTasks: day.tasks, blockTasks: blocks.tasks, ready, soft });
  // today's own tasks done, then with the blocks'
  const dayDone = (day.tasks[keyOf(new Date())] ?? []).filter((t) => t.done).length;
  const { tick, cheer } = useTick({ day, doneToday: dayDone + blocks.tasks.filter((t) => t.status === "done").length });
  const nextUp = useNext({ day, record, kept: streak.kept, soft, tick, cheer });
  useEffect(() => alsoDone(dayDone), [dayDone]);

  // Home opens with the greeting showing, never part-way scrolled under the body
  useEffect(() => {
    const page = body.current?.parentElement;
    if (page) page.scrollTop = 0;
  }, []);

  // the corners follow the scroll, straight onto the element (no re-render): OPEN over the open sky,
  // tightening as the body rises, to the window's own corner (the sidebar inset's) once the greeting is hidden
  useEffect(() => {
    const el = body.current;
    const page = el?.parentElement;
    if (!el || !page) return;
    const inset = el.closest('[data-slot="sidebar-inset"]');
    const follow = () => {
      const shut = Number.parseFloat(inset ? getComputedStyle(inset).borderTopLeftRadius : "0") || 0;
      const room = (el.previousElementSibling?.offsetHeight ?? 0) - OVERLAP;
      const risen = room > 0 ? Math.min(1, Math.max(0, page.scrollTop / room)) : 1;
      el.style.setProperty("--round", `${OPEN - (OPEN - shut) * risen}px`);
    };
    follow();
    page.addEventListener("scroll", follow, { passive: true });
    window.addEventListener("resize", follow);
    return () => {
      page.removeEventListener("scroll", follow);
      window.removeEventListener("resize", follow);
    };
  }, []);

  return (
    <>
      <HomeGreeting day={day} date={date} onDay={setDate} streak={streak} feel={feel} />
      <div
        ref={body}
        className={cn(
          // over the greeting: the window's full height on a wide screen, so scrolling hides just the greeting
          "relative z-30 flex flex-col gap-6 bg-card px-4 pt-6 pb-6 md:px-6 lg:h-full lg:shrink-0 dark:bg-neutral-950",
          // over the sky's foot, its corners big over the open sky and tightening as it rises (above)
          "-mt-12 rounded-t-[var(--round,48px)]",
        )}
      >
        {sameDay(date, new Date()) && <NextUp {...nextUp} />}
        {/* the day's events, notes and tasks, side by side and all the same width, each scrolls on its own; the
            line between two sits in the middle of the gap between them (not as padding inside one, which made the
            first column wider) */}
        <div className="grid min-h-0 flex-1 gap-8 lg:grid-cols-3 lg:grid-rows-[minmax(0,1fr)] lg:gap-16">
          <div className="flex max-h-[28rem] min-h-0 flex-col lg:max-h-none">
            <DayTimeline
              date={date}
              tasks={day.tasks}
              ready={day.hydrated && !day.loadFailed}
              failed={day.loadFailed}
              setTasks={day.setTasks}
              canWrite={day.canWrite}
            />
          </div>
          <div className="relative flex max-h-[28rem] min-h-0 flex-col lg:max-h-none lg:before:absolute lg:before:inset-y-0 lg:before:-left-8 lg:before:w-px lg:before:bg-foreground/8">
            <NotesRow date={date} />
          </div>
          <div className="relative flex max-h-[28rem] min-h-0 flex-col lg:max-h-none lg:before:absolute lg:before:inset-y-0 lg:before:-left-8 lg:before:w-px lg:before:bg-foreground/8">
            <DayLists date={date} tick={tick} {...day} />
          </div>
        </div>
      </div>
    </>
  );
}
