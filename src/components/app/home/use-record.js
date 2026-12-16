"use client";

// What's behind you, read once when Home opens: which tasks each past day finished, when things were started, and
// what you did at what time. The streak and Next up both read it. known is false until the days are in (or if they
// couldn't be read), so a failed read never looks like a lost streak.

import { useEffect, useState } from "react";
import { loadActivity, loadDoneDays, loadStarts } from "@/lib/db/activity";

const BACK = 120 * 86400000;
const NONE = { past: null, starts: [], acts: [], known: false };

export function useRecord(userId) {
  const [read, setRead] = useState(NONE);

  useEffect(() => {
    if (!userId) return;
    let alive = true;
    const since = Date.now() - BACK;
    Promise.all([loadDoneDays(), loadStarts(since), loadActivity(since)])
      .then(([past, starts, acts]) => {
        if (alive) setRead({ past, starts, acts, known: true });
      })
      .catch((err) => console.warn("[milo] could not read your past days", err));
    return () => {
      alive = false;
    };
  }, [userId]);

  return read;
}
