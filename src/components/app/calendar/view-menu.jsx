"use client";

// The Calendar's view menu under "Week ▾", as Oneg's planner has it (laid out as Notion Calendar's):
//   Day 1 or D · Week 0 or W · Month M   (a tick beside the one shown)
//   Number of days ›   2 to 9 days (keys 2 … 9), or Other… (up to 14)
//   View settings ›    Weekends (Ctrl Shift E), Week numbers, General settings (Ctrl ,)
// The side menus open beside their row, on hover or a click — to its left, since the menu sits at the
// page's right edge (to its right they ran off the page and made it scroll). A soft fill, no outlines.

import { useState } from "react";
import { Check, ChevronDown, ChevronLeft } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const ROW =
  "flex h-8 w-full cursor-pointer items-center gap-2 rounded-md px-2 text-start text-[13px] transition-colors hover:bg-foreground/[0.06] data-[open=true]:bg-foreground/[0.06]";
const KEYS = "ms-auto ps-4 text-xs font-medium text-muted-foreground";
const PANEL =
  "absolute end-full top-0 z-10 me-1.5 flex w-48 flex-col gap-0.5 rounded-lg bg-popover p-1.5 text-popover-foreground shadow-xl duration-100 animate-in fade-in-0";

export const VIEWS = [
  { id: "day", label: "Day", keys: "1 / D" },
  { id: "week", label: "Week", keys: "0 / W" },
  { id: "month", label: "Month", keys: "M" },
];

function Tick({ on }) {
  return <span className="grid w-4 shrink-0 place-items-center">{on && <Check className="size-3.5" />}</span>;
}

// view: day, week, month or days (count of them). onView(view, count)
export function ViewMenu({ view, count, weekends, weekNumbers, onView, onWeekends, onWeekNumbers, onSettings }) {
  const [open, setOpen] = useState(false);
  const [sub, setSub] = useState(null);
  const [other, setOther] = useState("");
  const label = view === "days" ? `${count} days` : (VIEWS.find((v) => v.id === view)?.label ?? "Week");
  const close = (next) => {
    setOpen(next);
    if (!next) {
      setSub(null);
      setOther("");
    }
  };
  const pick = (next, n) => {
    onView(next, n);
    close(false);
  };

  return (
    <Popover open={open} onOpenChange={close}>
      <PopoverTrigger
        render={
          <button
            type="button"
            className="flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-foreground/[0.06] px-4 text-sm font-semibold transition-colors hover:bg-foreground/[0.1]"
          >
            {label}
            <ChevronDown className="size-3.5 text-muted-foreground" />
          </button>
        }
      />
      <PopoverContent align="end" sideOffset={6} className="w-56 gap-0.5 border-0 p-1.5 shadow-xl ring-0">
        {VIEWS.map((v) => (
          <button key={v.id} type="button" onMouseEnter={() => setSub(null)} onClick={() => pick(v.id)} className={ROW}>
            <Tick on={view === v.id} />
            {v.label}
            <span className={KEYS}>{v.keys}</span>
          </button>
        ))}

        <div className="my-1 h-px bg-border" />

        {/* Number of days ‹ */}
        <div className="relative" onMouseEnter={() => setSub("days")}>
          <button type="button" data-open={sub === "days"} onClick={() => setSub(sub === "days" ? null : "days")} className={ROW}>
            <Tick on={view === "days"} />
            Number of days
            <ChevronLeft className="ms-auto size-3.5 text-muted-foreground" />
          </button>
          {sub === "days" && (
            <div className={PANEL}>
              {[2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                <button key={n} type="button" onClick={() => pick("days", n)} className={ROW}>
                  <Tick on={view === "days" && count === n} />
                  {n} days
                  <span className={KEYS}>{n}</span>
                </button>
              ))}
              <div className="my-1 h-px bg-border" />
              {/* Other…: a number up to 14, then Enter */}
              <label className="flex h-8 items-center gap-2 px-2 text-[13px]">
                <Tick on={view === "days" && count > 9} />
                <input
                  value={other}
                  onChange={(e) => setOther(e.target.value.replace(/\D/g, "").slice(0, 2))}
                  onKeyDown={(e) => {
                    const n = Number(other);
                    if (e.key === "Enter" && n >= 2 && n <= 14) pick("days", n);
                  }}
                  inputMode="numeric"
                  placeholder="Other…"
                  aria-label="Other number of days"
                  className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-foreground"
                />
                <span className="text-xs text-muted-foreground">2–14</span>
              </label>
            </div>
          )}
        </div>

        <div className="my-1 h-px bg-border" />

        {/* View settings ‹ */}
        <div className="relative" onMouseEnter={() => setSub("settings")}>
          <button type="button" data-open={sub === "settings"} onClick={() => setSub(sub === "settings" ? null : "settings")} className={ROW}>
            <Tick on={false} />
            View settings
            <ChevronLeft className="ms-auto size-3.5 text-muted-foreground" />
          </button>
          {sub === "settings" && (
            <div className={cn(PANEL, "w-60")}>
              <button type="button" role="menuitemcheckbox" aria-checked={weekends} onClick={onWeekends} className={ROW}>
                <Tick on={weekends} />
                Weekends
                <span className={KEYS}>Ctrl Shift E</span>
              </button>
              <button type="button" role="menuitemcheckbox" aria-checked={weekNumbers} onClick={onWeekNumbers} className={ROW}>
                <Tick on={weekNumbers} />
                Week numbers
              </button>
              <div className="my-1 h-px bg-border" />
              <button
                type="button"
                onClick={() => {
                  close(false);
                  onSettings();
                }}
                className={ROW}
              >
                <Tick on={false} />
                General settings
                <span className={KEYS}>Ctrl ,</span>
              </button>
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
