"use client";

// "How are you?" on Home's sky: Milo's face and how you said you feel today. A press opens his question, five of
// his faces to pick from; then he answers in that mood, hyped on a good day, gentle on a hard one. The phone's
// feeling-sheet.tsx.

import { useState } from "react";
import { markStep } from "@/components/app/whats-new/steps";
import MiloFace from "@/components/MiloFace";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { askLine, FEELINGS, feelingOf, replyFor } from "@/lib/feelings";
import { playTask } from "@/lib/sound";
import { cn } from "@/lib/utils";

// Milo on his tile, still
const Face = ({ mood, className }) => (
  <span className={cn("flex shrink-0 items-center justify-center rounded-[28%] bg-[#f3f2ee]", className)}>
    <MiloFace mood={mood} instant gaze={false} blink={false} reactToScroll={false} className="size-[92%]" />
  </span>
);

export function Feeling({ feeling, onPick }) {
  const [open, setOpen] = useState(false);
  // what he answered, once you've picked; a new opening asks again
  const [said, setSaid] = useState(null);

  const show = (on) => {
    if (on) setSaid(null);
    setOpen(on);
  };
  const pick = (id) => {
    onPick(id);
    markStep("feeling");
    playTask();
    setSaid({ id, ...replyFor(id) });
  };

  return (
    <>
      <button type="button" data-tour="feeling" onClick={() => show(true)} className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap transition-opacity hover:opacity-75">
        <Face key={feeling ?? "none"} mood={feeling ? feelingOf(feeling).mood : "content"} className="size-6" />
        {feeling ? `Feeling ${feelingOf(feeling).label.toLowerCase()}` : "How are you?"}
      </button>
      <Dialog open={open} onOpenChange={show}>
        <DialogContent className="flex flex-col items-center gap-0 rounded-3xl p-8 text-center sm:max-w-md">
          {said ? (
            <>
              <Face key={said.id} mood={feelingOf(said.id).mood} className="size-24" />
              <DialogTitle className="mt-5 text-2xl font-bold tracking-tight">{said.line}</DialogTitle>
              <DialogDescription className="mt-2 text-base">{said.nudge}</DialogDescription>
              <button type="button" onClick={() => show(false)} className="mt-7 h-12 w-full cursor-pointer rounded-full bg-foreground font-semibold text-background transition-opacity hover:opacity-90">
                Thanks, Milo
              </button>
            </>
          ) : (
            <>
              <Face mood="content" className="size-20" />
              <DialogTitle className="mt-5 text-2xl font-bold tracking-tight">{askLine()}</DialogTitle>
              <DialogDescription className="sr-only">Pick the face that fits.</DialogDescription>
              <div className="mt-7 flex w-full justify-between">
                {FEELINGS.map((f) => (
                  <button key={f.id} type="button" onClick={() => pick(f.id)} className="group flex cursor-pointer flex-col items-center gap-2 text-sm font-medium text-foreground/60">
                    <span className={cn("rounded-[22px] p-1.5 transition-colors group-hover:bg-foreground/8", feeling === f.id && "bg-foreground/8")}>
                      <Face mood={f.mood} className="size-12" />
                    </span>
                    {f.label}
                  </button>
                ))}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
