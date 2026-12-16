"use client";

// Next up: the one thing Milo would do now (use-next), across the top of Home's body, so opening Home ends in one
// press. The phone's card (mobile components/home/next-up.tsx), laid on its side:
//   next      Milo, why this one, its name, Start, a tick, and "Not this one"
//   running   its clock counting up, Done and Pause
//   later     nothing until a set time
//   done      the day's finished, said proudly, with tomorrow's first thing. Nothing more is asked of you
// It wears the block's colour; a day task's is near-black.

import { AnimatePresence, motion } from "motion/react";
import { Check, Pause, Play, Shuffle } from "lucide-react";
import { markStep } from "@/components/app/whats-new/steps";
import MiloFace from "@/components/MiloFace";
import { minutesLabel } from "@/lib/duration";

const EASE = [0.22, 1, 0.36, 1];
const at12 = (t) => {
  const [h, m] = t.split(":").map(Number);
  return new Date(2000, 0, 1, h, m || 0).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
};
// 75000 → "01:15"
const ticking = (ms) => {
  const s = Math.floor(Math.max(0, ms) / 1000);
  const two = (n) => String(n).padStart(2, "0");
  const h = Math.floor(s / 3600);
  return `${h ? `${h}:` : ""}${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
};
const things = (n) => `${n} ${n === 1 ? "thing" : "things"}`;

// what the card says: the small line, then the big one
function words(n) {
  if (n.state === "done") return [`You showed up for ${things(n.count)} today`, "That's everything. Go enjoy it."];
  if (n.state === "later") return [`Nothing until ${at12(n.at)}`, `Then ${n.title}`];
  const title = n.title || "Untitled";
  // the time you gave it has gone by: said, never counted against you
  if (n.state === "running") return [n.minutes && n.spent >= n.minutes * 60000 ? `That's your ${minutesLabel(n.minutes)}. Finish, or keep going` : n.why, title];
  return [n.minutes ? `${n.why} · ${minutesLabel(n.minutes)}` : n.why, title];
}
const moodOf = (n) =>
  n.state === "running" ? "focused" : n.state === "done" ? "proud" : n.state === "later" || n.why?.startsWith("A small") ? "happy" : "content";

function Round({ label, onClick, ink, children }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-full transition-[filter,scale] hover:brightness-110 active:scale-95"
      style={{ backgroundColor: `color-mix(in srgb, ${ink} 14%, transparent)` }}
    >
      {children}
    </button>
  );
}

function Main({ label, icon: Icon, onClick, ink, bg, fill }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full px-8 text-base font-semibold transition-[opacity,scale] hover:opacity-90 active:scale-[0.98] sm:flex-none"
      style={{ backgroundColor: ink, color: bg }}
    >
      <Icon className="size-4.5" strokeWidth={2.6} fill={fill ? "currentColor" : "none"} />
      {label}
    </button>
  );
}

export function NextUp({ next: n, canPass, pass, start, pause, finish }) {
  if (n.state === "none") return null;
  const bg = n.block?.bg ?? "#1c1c1c";
  const ink = n.block?.ink ?? "#ffffff";
  const running = n.state === "running";
  const [small, big] = words(n);
  const go = (what) => () => {
    markStep("next-up");
    what(n.key);
  };

  return (
    <section
      aria-label="Next up"
      data-tour="next-up"
      className="shrink-0 overflow-hidden rounded-[28px] p-3.5 transition-colors duration-300"
      style={{ backgroundColor: bg, color: ink }}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={n.key ?? n.state}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2, ease: EASE }}
          className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:gap-5"
        >
          <div className="flex min-w-0 flex-1 items-center gap-3.5">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#f3f2ee]">
              <MiloFace mood={moodOf(n)} reactToScroll={false} className="size-11" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium opacity-70">{small}</p>
              <p className="line-clamp-2 text-xl leading-tight font-bold tracking-tight [overflow-wrap:anywhere]">{big}</p>
            </div>
            {running && <span className="text-xl font-bold tabular-nums">{ticking(n.spent)}</span>}
            {n.state === "next" && !n.event && canPass && (
              <Round label="Not this one" ink={ink} onClick={() => pass(n.key)}>
                <Shuffle className="size-4.5" />
              </Round>
            )}
          </div>

          {(running || n.state === "next") && (
            <div className="flex items-center gap-2">
              {running || n.event ? (
                <Main label="Done" icon={Check} ink={ink} bg={bg} onClick={go(finish)} />
              ) : (
                <Main label={n.begun ? "Pick up" : "Start"} icon={Play} fill ink={ink} bg={bg} onClick={go(start)} />
              )}
              {running && (
                <Round label="Pause" ink={ink} onClick={() => pause(n.key)}>
                  <Pause className="size-4.5" fill="currentColor" />
                </Round>
              )}
              {n.state === "next" && !n.event && (
                <Round label="Done" ink={ink} onClick={go(finish)}>
                  <Check className="size-5" strokeWidth={2.6} />
                </Round>
              )}
            </div>
          )}
          {n.state === "done" && n.tomorrow && (
            <p className="max-w-full truncate rounded-full bg-white/12 px-5 py-3 text-[15px] font-medium">Tomorrow: {n.tomorrow}</p>
          )}
        </motion.div>
      </AnimatePresence>
    </section>
  );
}
