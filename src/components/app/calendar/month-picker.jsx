"use client";

// The Calendar's heading, as a way to jump: click it for the year's twelve months (‹ › to change the year),
// the one shown filled, this month in the accent colour (no outlines); a month picked goes straight to its first day.

import { useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const MONTHS = Array.from({ length: 12 }, (_, m) => new Date(2000, m, 1).toLocaleDateString("en-US", { month: "short" }));
const YEAR_BUTTON = "flex size-8 cursor-pointer items-center justify-center rounded-full hover:bg-muted";

// date: the day shown; onPick(first of a month); children: the heading's words
export function MonthPicker({ date, onPick, children }) {
  const [open, setOpen] = useState(false);
  const [year, setYear] = useState(date.getFullYear());
  const now = new Date();

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        // opens on the year being shown
        if (next) setYear(date.getFullYear());
      }}
    >
      <PopoverTrigger className="mr-auto flex cursor-pointer items-center gap-2 rounded-lg text-2xl font-semibold tracking-tight transition-opacity hover:opacity-80 md:text-3xl">
        {children}
        <ChevronDown className="size-5 text-muted-foreground" />
      </PopoverTrigger>
      {/* no outline: a shadow lifts it */}
      <PopoverContent align="start" sideOffset={8} className="w-72 border-0 p-3 shadow-xl ring-0">
        <div className="flex items-center justify-between pb-2">
          <button type="button" aria-label="Year before" onClick={() => setYear((y) => y - 1)} className={YEAR_BUTTON}>
            <ChevronLeft className="size-4" />
          </button>
          <span className="text-sm font-semibold tabular-nums">{year}</span>
          <button type="button" aria-label="Year after" onClick={() => setYear((y) => y + 1)} className={YEAR_BUTTON}>
            <ChevronRight className="size-4" />
          </button>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {MONTHS.map((name, m) => {
            const shown = year === date.getFullYear() && m === date.getMonth();
            const current = year === now.getFullYear() && m === now.getMonth();
            return (
              <button
                key={name}
                type="button"
                onClick={() => {
                  onPick(new Date(year, m, 1));
                  setOpen(false);
                }}
                className={cn(
                  "h-10 cursor-pointer rounded-lg text-sm transition-colors",
                  shown ? "bg-foreground font-medium text-background" : "bg-foreground/[0.04] hover:bg-foreground/[0.08]",
                  current && !shown && "font-semibold text-(--theme-accent)",
                )}
              >
                {name}
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
