"use client";

/* One task in a day, dressed as the Blocks board's cards but flat: a thin
   border and no lift — the lift sinks the card 4px on press, which made it jump
   under the pointer as a drag began. The round tick, the name, the time. Under the
   name sit its tools, shown on hover — Sunsama's card:

     0:00 pill   opens the time while you set it: play and Estimated; once started,
                 a play / pause sits beside it instead
     note        opens a note on the card
     subtasks    opens its subtasks, with Add subtask
     repeat      makes it recurring
     move to     into a block, or onto a day from the calendar

   Click the card to keep its tools open; press and move it to drag it onto any
   day — a plain click never drags (dnd-kit waits for a few pixels). Drag pauses while
   anything on it is open, so typing in it never starts a drag. */

import { memo, useCallback, useState } from "react";
import { useDraggable } from "@dnd-kit/core";
import { NotebookPen, Pause, Play, Workflow } from "lucide-react";
import { clock } from "@/lib/duration";
import { cn } from "@/lib/utils";
import { useNow } from "@/lib/time";
import { Strike } from "../strike";
import { InlineName } from "./inline-name";
import { Tick } from "../task-bits";
import { NoteSection, StepCount, SubtasksSection, TimeSection } from "./card-sections";
import { RepeatMenu, timeLabel } from "./repeat-menu";
import { MoveMenu } from "./move-menu";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Tip } from "./tip";
import { NoteMark, Reveal } from "./reveal";
import { LabelChip, LabelMenu } from "./label-menu";

const CARD =
  "group/card flex flex-col rounded-lg border border-foreground/10 bg-card px-3 py-2.5 focus-within:border-(--theme-accent)/40 group-data-[menu-open]/menu:border-(--theme-accent)/40 has-[[data-popup-open]]:border-(--theme-accent)/40";

// the Today blue on hover, the same blue a tool keeps once it holds something
const TOOL = "cursor-pointer transition-colors hover:text-(--theme-accent)";

// the time on a task so far, counting the clock if it's running
export function spentMs(task, now) {
  return (task.actualMs ?? 0) + (task.startedAt && now ? now - task.startedAt : 0);
}

// locked: a finished task shows its time but doesn't open the clock or the estimate
export function TimePill({ ms = 0, active = false, onClick, locked = false }) {
  if (locked) return <span className="shrink-0 rounded-md bg-muted px-1.5 py-0.5 text-[11px] tabular-nums text-muted-foreground/70">{clock(ms)}</span>;
  return (
    <button
      type="button"
      data-tour="time-pill"
      onClick={(e) => {
        e.stopPropagation();
        // the event goes along: inside a tooltip, onClick is the tooltip's merged handler, which needs it
        onClick?.(e);
      }}
      className={cn(
        "shrink-0 cursor-pointer rounded-md px-1.5 py-0.5 text-[11px] tabular-nums transition-colors",
        active ? "bg-foreground/60 text-background" : "bg-muted text-muted-foreground hover:text-(--theme-accent)",
      )}
    >
      {clock(ms)}
    </button>
  );
}

function Tools({ task, origin, open, toggle, onPatch, onMove, always = false }) {
  const steps = task.steps ?? [];
  return (
    <TooltipProvider delay={300}>
    {/* eases open on hover, the accordion's way; kept open while one of its menus is
        (hiding it then took the menu's anchor away and the menu jumped to the corner) */}
    <Reveal show={always || open.any || open.pinned}>
    <div onClick={(e) => e.stopPropagation()} className="flex items-center gap-2.5 text-xs text-muted-foreground">
      {/* a repeat's copy shares its task's label but can't change it there */}
      {origin ? <LabelMenu value={task.categoryId ?? null} onChange={(categoryId) => onPatch({ categoryId })} /> : <LabelChip categoryId={task.categoryId} />}
      <Tip label={task.note ? "Note" : "Add a note"}>
        <button type="button" aria-label="Note" onClick={() => toggle("note")} className={cn(TOOL, (open.note || task.note) && "text-(--theme-accent)")}>
          <NotebookPen className="size-3.5" />
        </button>
      </Tip>
      <Tip label={steps.length ? "Subtasks" : "Add subtasks"}>
        <button
          type="button"
          aria-label="Subtasks"
          onClick={() => toggle("subtasks")}
          className={cn(TOOL, (open.subtasks || steps.length > 0) && "text-(--theme-accent)")}
        >
          <Workflow className="size-3.5" />
        </button>
      </Tip>
      {origin && <RepeatMenu origin={origin} value={task.repeat} rule={task.repeatRule} time={task.atTime} onChange={onPatch} />}
      {origin && onMove && <MoveMenu origin={origin} onMoveToBlock={onMove.toBlock} onMoveToDay={onMove.toDay} />}
      {/* how far through its subtasks, at the end of the row */}
      <StepCount steps={steps} />
    </div>
    </Reveal>
    </TooltipProvider>
  );
}

// dragFrom: the day it can be dragged from; without one (a repeat's copy) it doesn't drag
/* Two layers, for speed. The drag library redraws every draggable on every
   pointer move; this outer one takes those redraws and is nearly free. The card
   itself (CardBody) is memoised, so it only redraws when the task changes. */
// onMove: { toBlock(blockId), toDay(date) }; a repeat's copy has none
// renaming: its name is a box; onRename asks to start (double-click), onRenamed says it ended
// grip: a handle drawn before its tick (Home's cards, dragged into an order of their own)
export function TaskCard({ task, origin, dragFrom, lifted = false, renaming = false, onRename, onRenamed, onToggle, onPatch, onMove, grip = null }) {
  const [open, setOpen] = useState(OPEN_NONE);
  const any = open.time || open.note || open.subtasks;
  const toggle = useCallback((part) => setOpen((o) => ({ ...o, [part]: !o[part] })), []);

  const { setNodeRef, attributes, listeners } = useDraggable({
    id: task.id,
    data: { from: dragFrom },
    disabled: !dragFrom || any || renaming,
  });

  return (
    <CardBody
      nodeRef={setNodeRef}
      attributes={attributes}
      listeners={listeners}
      task={task}
      origin={origin}
      lifted={lifted}
      renaming={renaming}
      onRename={onRename}
      onRenamed={onRenamed}
      open={open}
      toggle={toggle}
      onToggle={onToggle}
      onPatch={onPatch}
      onMove={onMove}
      grip={grip}
    />
  );
}

// pinned: clicked open, so its tools stay showing without hovering
const OPEN_NONE = { time: false, note: false, subtasks: false, pinned: false };

const CardBody = memo(function CardBody({ nodeRef, attributes, listeners, task, origin, lifted, renaming, onRename, onRenamed, open, toggle, onToggle, onPatch, onMove, grip }) {
  const any = open.time || open.note || open.subtasks;
  const running = Boolean(task.startedAt);
  const now = useNow(running, 1000);
  const ms = spentMs(task, now);
  const steps = task.steps ?? [];

  // starting closes the time panel: it's only for setting the time
  const play = () => {
    if (!running && open.time) toggle("time");
    onPatch(running ? { actualMs: spentMs(task, Date.now()), startedAt: null } : { startedAt: Date.now() });
  };
  // started at some point: pause and play live beside its time from then on
  const started = !task.done && (running || (task.actualMs ?? 0) > 0);

  return (
    <div
      ref={nodeRef}
      data-task-card
      {...attributes}
      {...listeners}
      // a click pins its tools open (and unpins them); there's no sheet any more
      onClick={() => toggle("pinned")}
      // a pointer, not a hand: the grab hand only shows while it's carried. Faded where it was meanwhile
      className={cn(CARD, "cursor-pointer select-none outline-none", lifted && "opacity-40")}
    >
      <div className="flex items-start gap-2.5">
        {grip}
        <Tick done={task.done} onToggle={onToggle} className="mt-0.5 size-4" />
        <InlineName
          value={task.title}
          editing={renaming}
          onEdit={onRename}
          onSave={(title) => onPatch({ title })}
          onStop={onRenamed}
          className={cn("min-w-0 flex-1 [overflow-wrap:anywhere] text-sm", task.done && "text-foreground/40")}
          inputClassName="min-w-0 flex-1 text-sm"
        >
          <Strike id={task.id} done={task.done} className="align-top">{task.title}</Strike>
        </InlineName>
        {/* it has a note: said on the card itself, so you don't have to hover to know */}
        <NoteMark count={task.note?.trim() ? 1 : 0} />
        {/* its time of day, so you can see it without hovering (the label lives in the tools row) */}
        {task.atTime && (
          <span className="mt-0.5 shrink-0 rounded-sm bg-(--theme-accent)/12 px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-(--theme-accent)">{timeLabel(task.atTime)}</span>
        )}
        <TooltipProvider delay={300}>
          <Tip label={running ? "Time · the clock is running" : "Time: track it, or estimate it"}>
            <TimePill ms={ms} active={open.time || running} onClick={() => toggle("time")} locked={task.done} />
          </Tip>
          {started && (
            <Tip label={running ? "Pause" : "Carry on"}>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  play();
                }}
                aria-label={running ? "Pause the clock" : "Start the clock again"}
                className="-ms-1 flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                {running ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
              </button>
            </Tip>
          )}
        </TooltipProvider>
      </div>

      <Tools task={task} origin={origin} open={{ ...open, any }} toggle={toggle} onPatch={onPatch} onMove={onMove} />

      {/* open parts, and the subtasks, which stay on the card whenever it has some */}
      {(any || steps.length > 0) && (
        <div onClick={(e) => e.stopPropagation()} className="flex cursor-default flex-col gap-2 pt-2">
          {open.time && (
            <TimeSection
              running={running}
              minutes={task.minutes}
              onPlay={play}
              onEstimate={(m) => onPatch({ minutes: m })}
            />
          )}
          {(open.subtasks || steps.length > 0) && (
            <SubtasksSection
              steps={steps}
              adding={open.subtasks}
              onChange={(next) => onPatch({ steps: next })}
              onDone={() => toggle("subtasks")}
            />
          )}
          {open.note && <NoteSection note={task.note} onChange={(note) => onPatch({ note })} />}
        </div>
      )}
    </div>
  );
});

// a card being written: the name is a field, and the tools are always showing
export function DraftCard({ onSave, onCancel }) {
  return (
    <div className={CARD}>
      <div className="flex items-center gap-2.5">
        <input
          autoFocus
          aria-label="Task name"
          data-tour="draft-input"
          placeholder="Task name"
          onBlur={(e) => (e.target.value.trim() ? onSave(e.target.value.trim()) : onCancel())}
          onKeyDown={(e) => {
            if (e.key === "Escape") onCancel();
            if (e.key === "Enter" && e.currentTarget.value.trim()) onSave(e.currentTarget.value.trim());
          }}
          className="min-w-0 flex-1 rounded-sm border border-dashed border-[#a855f7] bg-transparent px-2 py-1 text-sm outline-none placeholder:text-muted-foreground"
        />
        <TimePill />
      </div>
      <div className="flex items-center gap-2.5 pt-2 text-xs text-muted-foreground">
        <span>Select label</span>
        <NotebookPen className="size-3.5" />
        <Workflow className="size-3.5" />
      </div>
    </div>
  );
}
