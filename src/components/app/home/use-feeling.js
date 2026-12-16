"use client";

// Today's feeling, shared with the phone (days.feeling, migration 0026). known is false until it's been read, and
// stays so if it couldn't be: then Home doesn't ask, since the answer couldn't be kept.

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { celebrateFeeling } from "@/components/app/celebrate";
import { loadFeeling, saveFeeling } from "@/lib/db/activity";
import { isFeeling } from "@/lib/feelings";

export function useFeeling(userId, stamp) {
  const [read, setRead] = useState(null);

  useEffect(() => {
    if (!userId) return;
    let alive = true;
    loadFeeling(stamp).then((f) => {
      if (alive && f !== undefined) setRead({ stamp, feeling: isFeeling(f) ? f : null });
    });
    return () => {
      alive = false;
    };
  }, [userId, stamp]);

  const known = read?.stamp === stamp;
  const feeling = known ? read.feeling : null;
  // Milo's toasts go by it
  useEffect(() => celebrateFeeling(feeling), [feeling]);

  const setFeeling = async (f) => {
    setRead({ stamp, feeling: f });
    const { error } = await saveFeeling(userId, stamp, f);
    if (error) toast("Milo heard you, but it couldn't be saved. Try again in a moment.");
  };

  return { feeling, known, setFeeling };
}
