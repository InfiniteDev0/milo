"use client";

/* What Milo says when you finish something.
 *
 * Varied on purpose, warm and specific: the same sentence every time stops registering after a day. When a
 * task's name says what it was, he talks about that (lib/task-lines). On a tired or low day he makes a gentle
 * fuss of every small thing. The streak has its own toast (home/use-streak). The subline is the true count,
 * which only ever goes up.
 */

import { toast } from "sonner";
import MiloFace from "@/components/MiloFace";
import { gentle } from "@/lib/feelings";
import { lineFor } from "@/lib/task-lines";

const FIRST = [
  "First one down.",
  "That's one.",
  "Off the mark.",
];

const ORDINARY = [
  "Nice. That's done.",
  "One more off the pile.",
  "Done.",
  "That's another.",
  "Milo saw that.",
  "Good one.",
  "Ticked.",
];

const LONG_TASK = [
  "That was a long one.",
  "Big one, done.",
  "That took a while. Worth it.",
];

const RUN = [
  "Two in a row.",
  "Three in a row now.",
  "You're rolling.",
  "Another one, back to back.",
];

// on a tired or low day (the check-in)
const GENTLE_FIRST = ["Look at you, showing up anyway.", "That one counts double today.", "On a day like this? Huge."];
const GENTLE = ["Proud of you. Seriously.", "See? You did a thing.", "Small steps still count.", "That took effort today. Nice."];
let soft = false;
export const celebrateFeeling = (feeling) => {
  soft = gentle(feeling);
};
// the day's tasks done, told by Home: the blocks only know their own, and the count must never go down
let dayDone = 0;
export const alsoDone = (n) => {
  dayDone = n;
};

// how long, short: "3m", or "under a minute"
const shortTime = (ms) => (ms < 60000 ? "under a minute" : `${Math.round(ms / 60000)}m`);

let lastPicked = null;

/** Never the same line twice running — repetition is what kills the effect. */
function pick(list) {
  const options = list.length > 1 ? list.filter((l) => l !== lastPicked) : list;
  const choice = options[Math.floor(Math.random() * options.length)];
  lastPicked = choice;
  return choice;
}

/**
 * @param task           the task just finished
 * @param block          the block it belongs to
 * @param doneToday      how many things have been finished today, including this
 * @param blockComplete  did this finish every task in its block
 * @param run            consecutive completions without a gap
 * @param spentMs        how long its clock ran, if it ran: finishing under the estimate is said so.
 *                       Going over is never said — nothing in Milo is late
 * @returns the Milo pose to hold for a moment
 */
export function celebrateTask({ task, block, doneToday, blockComplete, run, spentMs = 0 }) {
  const total = doneToday + (block ? dayDone : 0);
  const about = lineFor(task.title ?? task.name);
  let headline;
  let mood = "happy";

  if (blockComplete) {
    // The biggest moment in the product: a whole block finished.
    headline = `${block.name}, all done!`;
    mood = "proud";
  } else if (task.minutes > 0 && spentMs > 0 && spentMs < task.minutes * 60000) {
    // done before the time it was given
    headline = spentMs < 60000 ? `Done in under a minute. You gave it ${task.minutes}m.` : `Done in ${shortTime(spentMs)}, under the ${task.minutes}m you gave it.`;
    mood = "proud";
  } else if (soft) {
    headline = pick(total === 1 ? GENTLE_FIRST : GENTLE);
    mood = total === 1 ? "proud" : "happy";
  } else if (about) {
    headline = about;
    mood = total === 1 ? "proud" : "happy";
  } else if (total === 1) {
    headline = pick(FIRST);
    mood = "content";
  } else if (task.minutes >= 60) {
    headline = pick(LONG_TASK);
    mood = "proud";
  } else if (run >= 2) {
    headline = pick(RUN);
    mood = "proud";
  } else {
    headline = pick(ORDINARY);
  }

  toast.custom(
    () => (
      <div className="relative flex items-center gap-3 overflow-hidden rounded-2xl bg-chrome py-2.5 pl-2.5 pr-5">
        <span className="relative flex size-11 shrink-0 items-center justify-center rounded-xl bg-chip">
          <MiloFace
            mood={mood}
            instant
            gaze={false}
            blink={false}
            reactToScroll={false}
            className="size-10 touch-none select-none"
          />
        </span>
        <div className="relative flex flex-col">
          <span className="text-sm text-chrome-ink [overflow-wrap:anywhere]">{headline}</span>
          {/* the promise, verbatim, and a number that only counts up */}
          <span className="text-xs text-chrome-ink/45">
            You showed up for {total} {total === 1 ? "thing" : "things"} today.
          </span>
        </div>
      </div>
    ),
    {
      unstyled: true,
      // one id means a new completion REPLACES the last toast instead of
      // stacking a pile of them up the screen
      id: "milo-celebrate",
      duration: blockComplete ? 5000 : 3000,
    },
  );

  return mood;
}
