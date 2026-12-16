"use client";

// The "What's new" steps for this update. Each ticks itself when it's actually done somewhere in the
// app (markStep), never by clicking the list. A step can be skipped, and × ends the tour; once it's done
// or ended it never shows again. To show a new update's steps, change VERSION and the STEPS — it shows
// once more for everyone. That's how every update is introduced from now on.

export const VERSION = "dec-15-2026";

// targets: the places the spotlight keeps clear for this step, tried in order — a data-tour name, or a
// selector — so a step on another page first points at the way there (Home or Notes in the sidebar,
// or the Tasks toggle). point: the exact thing to press, in the order they come — the pointer taps the
// first one on screen, so it moves on as you go (the 0:00, then ▶ once it opens). Falls back to targets.
// hint: how to do it, in one line, under the step
const WAY_HOME = ["nav-home"];

export const STEPS = [
  {
    id: "next-up",
    title: "Let Milo pick",
    hint: "Next up on Home is the one thing to do now. Press Start, or the tick if it's done.",
    targets: ["next-up", ...WAY_HOME],
    point: ["next-up", ...WAY_HOME],
  },
  {
    id: "feeling",
    title: "Tell Milo how you feel",
    hint: "On Home, press How are you? On a hard day he goes easier on you.",
    targets: ["feeling", ...WAY_HOME],
    point: ["feeling", ...WAY_HOME],
  },
];

const EVENT = "milo:tour-step";
const REPLAY = "milo:tour-replay";

// Help › Tutorial: the steps again from the start, for anyone, finished or not
export const replayTour = () => window.dispatchEvent(new Event(REPLAY));
export function onReplay(handler) {
  window.addEventListener(REPLAY, handler);
  return () => window.removeEventListener(REPLAY, handler);
}

// call wherever a step is done
export const markStep = (id) => window.dispatchEvent(new CustomEvent(EVENT, { detail: id }));

export function onStep(handler) {
  const listener = (e) => handler(e.detail);
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}
