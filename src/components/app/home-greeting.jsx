"use client";

// Home's top, staying put while the page's body scrolls up over it and hides it (as the phone's does): the
// day (day-head.jsx), then "Good evening, (your picture) Abdiaziz. You have (icon) 4 events, (icon) 2 tasks
// and (icon) 4 blocks on today." — the words between in grey, what's yours in full — every count shown (zero
// too) once it has loaded, never before, so a failed read never reads as an empty day; then what's been done:
// done, time spent, notes written. It sits on a sky, edge to edge, with the page's body over its foot on
// round corners. Both skies are Aceternity's cloud shader (ui/cloud-shader.jsx), and which one goes by the
// clock, never the theme: by day (6am to 6pm) white clouds drifting across a blue sky under the sun
// (public/sun-small.png) and its warm light; by night fewer, dim blue-grey clouds with moonlit edges over the
// phone's navy, a small moon in the corner glow, and the stars twinkling over them, now and then a shooting one.
// <html data-sky> (layout.js) marks day or night before paint, and the styles follow it (the night: variant);
// until the page is live, plain gradients stand in. Events are the day's tasks with a time, tasks the rest,
// blocks its lineup.

import { useEffect, useSyncExternalStore } from "react";
import { CircleCheck, NotebookPen, Timer } from "lucide-react";
import Image from "next/image";
import { keyOf, sameDay } from "@/components/app/calendar/events";
import { tasksOn } from "@/lib/day-ahead";
import { stampOf } from "@/lib/stamp";
import { CloudShader } from "@/components/ui/cloud-shader";
import { ShootingStars } from "@/components/ui/shooting-stars";
import { StarsBackground } from "@/components/ui/stars-background";
import { cn } from "@/lib/utils";
import { useBlocks } from "./blocks-provider";
import { CalendarMarkIcon, CheckSquareIcon, LayersIcon } from "./home/count-icons";
import { DayHead } from "./home/day-head";
import { Feeling } from "./home/feeling";
import { notesFrom } from "./home/notes-row";
import { Roll } from "./home/roll";
import { StreakFlame } from "./home/streak-flame";
import { useNotes } from "./notes-provider";
import { Photo } from "./user-menu/photo";
import { useUser } from "./user-provider";

const greeting = (h) => (h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening");
// false on the server and while the page hydrates, true once it's live: the clock that matters is the
// browser's, so anything drawn from it waits for this, or the browser's first render wouldn't match the server's
const never = () => () => {};
const useLive = () => useSyncExternalStore(never, () => true, () => false);
const many = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`;
// a count with its number rolling: "3 tasks"
const rolled = (n, one) => (
  <>
    <Roll n={n} /> {one}
    {n === 1 ? "" : "s"}
  </>
);
const spent = (ms) => {
  const m = Math.round(ms / 60000);
  return m < 60 ? many(m, "min") : `${Math.floor(m / 60)}h ${m % 60}m`;
};
// the skies' stand-ins, top to foot, until the shader draws: day, and the phone's night (by the clock)
const SKY =
  "bg-[linear-gradient(180deg,#7fb6ea_0%,#a9cff3_32%,#d4e7f7_62%,#f6dfcb_88%,#fbe6d4_100%)] night:bg-[linear-gradient(180deg,#000105_0%,#01030b_25%,#030817_50%,#061127_78%,#08182d_100%)]";
// what's yours: near-black on the morning, white on the night
const OWN = "text-neutral-900 night:text-white";

// a count with its icon, in white
function Count({ icon: Icon, children }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap align-bottom", OWN)}>
      <Icon className="size-[1.05em] shrink-0" />
      {/* the words flow as text, the number rolling inside them */}
      <span>{children}</span>
    </span>
  );
}

// one of what's been done today, its icon in colour
function Did({ icon: Icon, colour, children }) {
  return (
    <span className="flex items-center gap-1.5 whitespace-nowrap">
      <Icon className="size-5" style={{ color: colour }} />
      <span>{children}</span>
    </span>
  );
}

// day: what useDayTasks gives (tasks by day, hydrated, loadFailed). date: the day Home shows — the counts
// follow it (today's time spent only shows on today) — and onDay moves it. streak: useStreak, said once it's known.
// feel: useFeeling, the check-in
export function HomeGreeting({ day, date, onDay, streak, feel }) {
  const user = useUser();
  const blocks = useBlocks();
  const live = useLive();
  const { notes, hydrated: notesIn, loadFailed: notesFailed } = useNotes();
  const now = new Date();
  const hour = now.getHours();
  // which sky's clouds: day or night by the clock — once the page is live (till then the gradients stand in)
  const sky = live ? (hour >= 18 || hour < 6 ? "dark" : "light") : undefined;
  // the mark the styles follow, kept current, so the sky turns at 6 while you're here
  useEffect(() => {
    const mark = () => {
      const h = new Date().getHours();
      document.documentElement.dataset.sky = h >= 18 || h < 6 ? "night" : "day";
    };
    mark();
    const t = setInterval(mark, 60000);
    return () => clearInterval(t);
  }, []);
  const first = user?.name?.trim().split(/[\s@]+/)[0] ?? "";
  const name = first ? `${first.charAt(0).toUpperCase()}${first.slice(1)}` : "";

  const isToday = sameDay(date, now);
  const past = !isToday && date < now;
  const stamp = stampOf(date);
  const list = day.tasks[keyOf(date)] ?? [];
  const events = list.filter((t) => t.atTime).length;
  const ready = day.hydrated && !day.loadFailed && blocks.hydrated && !blocks.loadFailed;
  // the day's blocks: today's lineup, or on another day the blocks with something on it
  const dayBlocks = isToday
    ? blocks.dayBlocks.length
    : blocks.lineup.filter((b) => tasksOn(blocks.tasks, b.id, stamp, !past).length > 0).length;
  const done =
    list.filter((t) => t.done).length +
    (isToday ? blocks.tasks.filter((t) => t.status === "done" && blocks.isToday(t)).length : 0);
  const written = notesFrom(notes, date).length;
  const when = isToday ? "today" : date.toLocaleDateString("en-US", { weekday: "long" });

  return (
    <header
      className={cn(
        // shrink-0: the body under it is the window's full height, and without this the column squeezes the
        // greeting down to its padding, hiding everything in it. pb: the body rises over the sky's foot (index.jsx)
        "sticky top-0 z-20 shrink-0 overflow-hidden px-4 pt-10 pb-24 md:px-6",
        SKY,
      )}
    >
      {/* the clouds; then by day the sun's warm glow over them, by night the moon and the stars */}
      {sky === "light" && <CloudShader className="absolute inset-0 min-h-0" />}
      {sky === "dark" && (
        <CloudShader
          className="absolute inset-0 min-h-0"
          count={4}
          speed={0.7}
          cloudColor="#2b3856"
          skyTopColor="#01030b"
          skyBottomColor="#0a1a33"
          glowColor="#b9c8ff"
          glowStrength={0.16}
        />
      )}
      <div aria-hidden className="pointer-events-none absolute inset-0 night:hidden">
        {/* the sun's warm light, round the sun */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_78%_8%,rgba(255,206,140,0.6),rgba(255,226,180,0.22)_22%,transparent_48%)]" />
        {/* the sun (public/sun-small.png: sun.png shrunk), where the shader's glow is: its bright disc as big as
            the moon (~36px of the 246px picture), its halo faded out in an oval so its faint haze shows no box,
            and laid on the sky as light (screen) so it brightens what's under it */}
        <Image
          src="/sun-small.png"
          alt=""
          width={246}
          height={164}
          className="absolute top-[8%] left-[78%] h-auto w-[246px] max-w-none -translate-x-1/2 -translate-y-1/2 mix-blend-screen [mask-image:radial-gradient(ellipse_closest-side,black_45%,transparent)]"
        />
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-0 hidden night:block">
        <StarsBackground starDensity={0.0004} />
        <ShootingStars />
        {/* the moon (public/moon1-small.png: moon1.png's moon, cropped to its square and shrunk to 160px), where
            the shader's glow is, with a soft halo. The moon fills about 90% of its square, so it's drawn a little
            larger than the halo's circle to sit exactly in it */}
        <span className="absolute top-[8%] left-[78%] size-9 -translate-x-1/2 -translate-y-1/2 rounded-full shadow-[0_0_28px_8px_rgba(205,218,255,0.28)]">
          <Image
            src="/moon1-small.png"
            alt=""
            width={40}
            height={40}
            className="absolute top-1/2 left-1/2 size-10 max-w-none -translate-x-1/2 -translate-y-1/2"
          />
        </span>
      </div>
      {/* as the phone's sky: the day on top, then the sentence, then what's been done */}
      <div className="relative">
        <DayHead date={date} onDay={onDay} />
      </div>
      <div className="relative mt-10 flex flex-col gap-5">
        <h1 className="max-w-3xl text-2xl leading-[1.6] font-semibold tracking-tight text-neutral-900/60 night:text-white/50">
          {greeting(hour)},{" "}
          {user && <Photo user={user} className="mx-0.5 inline-flex size-[1.25em] -translate-y-px align-middle" />}
          {name && <span className={OWN}> {name}</span>}.
          {ready && (
            <>
              {" "}You {past ? "had" : "have"}{" "}
              <Count icon={CalendarMarkIcon}>{rolled(events, "event")},</Count>{" "}
              <Count icon={CheckSquareIcon}>{rolled(list.length - events, "task")}</Count> and{" "}
              <Count icon={LayersIcon}>{rolled(dayBlocks, "block")}</Count> on {when}.
              {/* lit once something's done today, grey while it's still at risk */}
              {isToday && streak.known && (
                <>
                  {" "}{streak.days > 0 ? "Your streak is" : "Finish one thing to start a"}{" "}
                  <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap align-bottom", OWN)}>
                    <StreakFlame lit={streak.today} className="size-[1.05em] shrink-0" />
                    <span>{streak.days > 0 ? rolled(streak.days, "day") : "streak"}.</span>
                  </span>
                </>
              )}
            </>
          )}
        </h1>
        {ready && (
          <div className="flex flex-wrap items-center gap-x-8 gap-y-2 text-base text-neutral-900/80 night:text-white/85">
            {isToday && feel.known && <Feeling feeling={feel.feeling} onPick={feel.setFeeling} />}
            <Did icon={CircleCheck} colour="#3ddc97"><Roll n={done} /> done</Did>
            {isToday && <Did icon={Timer} colour="#8b5cf6">{spent(blocks.spentToday(now.getTime()))}</Did>}
            {notesIn && !notesFailed && <Did icon={NotebookPen} colour="#38bdf8">{rolled(written, "note")}</Did>}
          </div>
        )}
      </div>
    </header>
  );
}
