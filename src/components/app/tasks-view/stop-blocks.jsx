"use client";

// Blocks only run where you can see their clock: the Blocks view, and Home, whose Next up
// card shows it. Switching to Tasks, or going to any other page (Notes, Journal, Settings…),
// pauses the running block, so its clock stops and its check-ins go quiet. It keeps its time
// and picks up whenever you start it again.

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { usePreference } from "@/hooks/use-preference";
import { VIEW } from "@/lib/view";
import { useMounted } from "@/hooks/use-mounted";
import { useBlocks } from "../blocks-provider";

export function StopBlocksInTasksView() {
  const view = usePreference(VIEW);
  const { ongoing, start } = useBlocks();
  const path = usePathname();
  // the day itself; its Month and Year pages are somewhere else
  const shown = path === "/home" || (path === "/daily" && view !== "tasks");
  // the saved view reads as the default for a moment on load; act only on the real one
  const mounted = useMounted();

  // start() on the running block is its pause, the same as its pause button
  useEffect(() => {
    if (mounted && !shown && ongoing) start(ongoing.id);
  }, [mounted, shown, ongoing, start]);

  return null;
}
