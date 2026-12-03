"use client";

// Home's Notes column: the notes that belong to the day shown — one left for that day, or else one written
// on it (as the Day ahead counts them) — newest first, as cards down the column. Each card: where the note
// lives and how long ago, its title, then the note itself trailing off into a blur at its foot; a card opens
// the note in the notes sheet. + writes a new day note (on a day still to come, one left waiting for it) and
// opens it there; there's none for a day gone by. A tick on a card (under the pointer, and while any is
// ticked) selects it, and the Notes page's bar comes up: Select all, Move to, Delete (with Undo).

import { NotebookText } from "lucide-react";
import { useBlocks } from "@/components/app/blocks-provider";
import { AddButton } from "@/components/app/notes/category-panel";
import { useCategories } from "@/components/app/categories-provider";
import { useNotes } from "@/components/app/notes-provider";
import { SelectBox } from "@/components/app/notes/select-box";
import { SelectionBar } from "@/components/app/notes/selection-bar";
import { useSelection } from "@/components/app/notes/use-selection";
import { cn } from "@/lib/utils";
import { dateOf, nextStamp, stampOf } from "@/lib/stamp";
import { ColumnHead, dayWords } from "./column-head";

// "now", "5m ago", "3h ago", "2d ago", then the date
export const ago = (ms) => {
  const m = Math.round((Date.now() - ms) / 60000);
  if (m < 1) return "now";
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  return d < 7 ? `${d}d ago` : new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

// the notes that belong to a day: one left for it, or else one written on it
export function notesFrom(notes, date) {
  const stamp = stampOf(date);
  const from = dateOf(stamp).getTime();
  const to = dateOf(nextStamp(stamp)).getTime();
  return notes.filter((n) => (n.showOn ? n.showOn === stamp : n.createdAt >= from && n.createdAt < to));
}

// opens the notes sheet on a note
// fresh: it was just made here, so if it's closed still empty it goes
const openInSheet = (note, fresh = false) =>
  window.dispatchEvent(new CustomEvent("milo:open-notes", { detail: { noteId: note.id, blockId: note.blockId, fresh } }));

// ticked / ticking: whether it's selected, and whether any is (then a click ticks rather than opens)
function NoteCard({ note, home, onOpen, ticked, ticking, onTick }) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={ticking ? onTick : onOpen}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          (ticking ? onTick : onOpen)();
        }
      }}
      className={cn(
        "group/card relative flex h-44 w-full shrink-0 cursor-pointer flex-col overflow-hidden rounded-2xl bg-foreground/[0.05] p-4 text-left transition-colors hover:bg-foreground/[0.08]",
      )}
    >
      {/* the tick (the Notes page's own), at its top right: under the pointer, and while any is ticked */}
      <span
        className={cn(
          "absolute top-3 right-3 z-10 transition-opacity",
          ticking ? "opacity-100" : "opacity-0 group-hover/card:opacity-100 focus-within:opacity-100",
        )}
      >
        <SelectBox checked={ticked} onToggle={onTick} />
      </span>
      <span className="flex items-center gap-1.5 pe-7 text-sm text-foreground/80">
        <NotebookText className="size-4" />
        <span className="flex-1 truncate">{home}</span>
        <span className="text-muted-foreground">{ago(note.updatedAt)}</span>
      </span>
      <span className="mt-3 line-clamp-1 text-base font-medium">{note.title?.trim() || "New note"}</span>
      <span className="mt-1 text-sm leading-[1.5] whitespace-pre-line text-foreground/75">{note.text || ""}</span>
      {/* the foot: blurred deeper and deeper, then faded into the card */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-20 backdrop-blur-[3px]"
        style={{ maskImage: "linear-gradient(to bottom, transparent, black 70%)" }}
      />
      {/* picked: an outline in the theme's colour, drawn over the blurred foot so it stays clean */}
      {ticked && <span aria-hidden className="pointer-events-none absolute inset-0 rounded-2xl ring-2 ring-(--theme-accent) ring-inset" />}
    </div>
  );
}

export function NotesRow({ date }) {
  const { notes, hydrated, loadFailed, addNote, moveNotes, removeNotes, fileNotes } = useNotes();
  const categories = useCategories();
  const { blockById } = useBlocks();
  const stamp = stampOf(date);
  const from = dateOf(stamp).getTime();
  const todayStart = dateOf(stampOf(new Date())).getTime();
  const today = from === todayStart;
  const ahead = from > todayStart;
  const list = notesFrom(notes, date).sort((a, b) => b.updatedAt - a.updatedAt);

  const { selected, toggle, clear, selectAll } = useSelection(new Set(list.map((n) => n.id)));
  const add = () => {
    const note = addNote({ blockId: null, showOn: ahead ? stamp : null });
    if (note) openInSheet(note, true);
  };

  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-3">
      <ColumnHead
        title="Notes"
        sub={`Notes ${today ? "from today" : `${ahead ? "for" : "from"} ${dayWords(date)}`}`}
        count={hydrated && !loadFailed ? list.length : null}
        unit="note"
      >
        {hydrated && !loadFailed && (today || ahead) && <AddButton label="New note" onClick={add} />}
      </ColumnHead>
      {loadFailed ? (
        <p className="py-6 text-center text-xs text-foreground/35">Your notes couldn&apos;t be reached just now.</p>
      ) : !hydrated ? (
        <div className="flex flex-col gap-3">
          {[0, 1].map((i) => (
            <div key={i} className="h-44 animate-pulse rounded-2xl bg-foreground/[0.05]" />
          ))}
        </div>
      ) : list.length ? (
        <div className="scrollbar-pill flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto">
          {list.map((n) => (
            <NoteCard
              key={n.id}
              note={n}
              home={n.blockId ? (blockById[n.blockId]?.name ?? "Notebook") : "Day notes"}
              onOpen={() => openInSheet(n)}
              ticked={selected.has(n.id)}
              ticking={selected.size > 0}
              onTick={() => toggle(n.id)}
            />
          ))}
        </div>
      ) : (
        <p className="py-6 text-center text-xs text-foreground/35">No notes from this day.</p>
      )}
      {selected.size > 0 && (
        <SelectionBar
          count={selected.size}
          total={list.length}
          onSelectAll={selectAll}
          onMove={(block) => {
            moveNotes([...selected], block);
            clear();
          }}
          onDelete={() => {
            removeNotes([...selected]);
            clear();
          }}
          onClear={clear}
          categories={categories.hydrated && !categories.loadFailed ? categories : undefined}
          onFile={(category) => {
            fileNotes([...selected], category);
            clear();
          }}
        />
      )}
    </section>
  );
}
