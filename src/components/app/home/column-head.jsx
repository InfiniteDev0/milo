"use client";

// The head of one of Home's three columns (Events, Notes, Tasks), as a category's card has it: the name in a
// filled pill, its buttons across from it, and under them what it shows and how many (once it has loaded).

export function ColumnHead({ title, sub, count, unit, children }) {
  return (
    <>
      <div className="flex h-8 items-center justify-between gap-2">
        <h2 className="truncate rounded-lg bg-foreground/[0.06] px-3 py-1.5 text-sm font-medium">{title}</h2>
        <div className="flex shrink-0 items-center gap-1.5">{children}</div>
      </div>
      <div className="flex items-center justify-between gap-2 text-xs text-foreground/45">
        <span className="min-w-0 truncate">{sub}</span>
        {count != null && (
          <span className="shrink-0 tabular-nums">
            {count} {unit}
            {count === 1 ? "" : "s"}
          </span>
        )}
      </div>
    </>
  );
}

// "today", or "Friday, Dec 4", for what a column says it shows
export const dayWords = (date, today) =>
  today ? "today" : date.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
