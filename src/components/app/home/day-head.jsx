"use client";

// The day Home shows, as the phone's sky has it: the weekday large and bold ("Fri") with a red dot when it's
// today, ‹ › right after it in clear round buttons (and Today, while you're on another day), and across from
// them the date over its year ("December 04" / "2026"). A new day glides in from the side you moved to, out of
// a blur; the buttons slide along as the weekday's width changes. Near-black on the morning sky, white on the
// night one.

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { sameDay } from "@/components/app/calendar/events";
import { cn } from "@/lib/utils";

const GLIDE = {
  enter: (d) => ({ opacity: 0, x: 28 * d, filter: "blur(6px)" }),
  show: { opacity: 1, x: 0, filter: "blur(0px)" },
  leave: (d) => ({ opacity: 0, x: -28 * d, filter: "blur(6px)" }),
};
const MOVE = { duration: 0.32, ease: [0.22, 1, 0.36, 1] };
// a clear round button on the sky: frosted white on the morning, a white tint on the night
const CLEAR =
  "flex cursor-pointer items-center justify-center rounded-full bg-white/55 text-neutral-900 backdrop-blur-sm transition-colors hover:bg-white/80 night:bg-white/12 night:text-white night:hover:bg-white/22";

// a piece of the heading that glides when the day changes
function Glide({ day, dir, className, children }) {
  return (
    <div className={cn("overflow-hidden", className)}>
      <AnimatePresence mode="popLayout" initial={false} custom={dir}>
        <motion.div key={day} custom={dir} variants={GLIDE} initial="enter" animate="show" exit="leave" transition={MOVE}>
          {children}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

export function DayHead({ date, onDay }) {
  // which way the day moved: the new one comes in from that side
  const [dir, setDir] = useState(1);
  const today = sameDay(date, new Date());
  const key = date.toDateString();
  const step = (n) => {
    setDir(n);
    const next = new Date(date);
    next.setDate(next.getDate() + n);
    onDay(next);
  };
  // back to today, gliding in from the side it's on
  const home = () => {
    const now = new Date();
    setDir(now > date ? 1 : -1);
    onDay(now);
  };

  return (
    <div className="flex items-start justify-between gap-4 text-neutral-900 night:text-white">
      <div className="flex items-center gap-4">
        <Glide day={key} dir={dir}>
          <p className="flex items-center gap-3 text-5xl leading-none font-bold tracking-tight">
            {date.toLocaleDateString("en-US", { weekday: "short" })}
            {today && <span aria-label="Today" className="size-3.5 rounded-full bg-red-500" />}
          </p>
        </Glide>
        {/* ‹ › right after the weekday, sliding along as its width changes */}
        <motion.div layout transition={MOVE} className="flex items-center gap-2">
          <button type="button" aria-label="Day before" onClick={() => step(-1)} className={cn(CLEAR, "size-10")}>
            <ChevronLeft className="size-5" />
          </button>
          <button type="button" aria-label="Day after" onClick={() => step(1)} className={cn(CLEAR, "size-10")}>
            <ChevronRight className="size-5" />
          </button>
          {!today && (
            <button type="button" onClick={home} className={cn(CLEAR, "h-10 px-4 text-sm font-medium")}>
              Today
            </button>
          )}
        </motion.div>
      </div>
      <Glide day={key} dir={dir} className="text-right">
        <p className="text-xl leading-snug font-medium text-neutral-900/65 night:text-white/45">
          {date.toLocaleDateString("en-US", { month: "long" })} {String(date.getDate()).padStart(2, "0")}
          <br />
          {date.getFullYear()}
        </p>
      </Glide>
    </div>
  );
}
