"use client";

// What you did and when (migration 0027, `activity`), and the past it's read with: the hours things were started
// (`sessions`) and which tasks each past day finished (`days`). Only ids and times, never a name. Until 0027 has
// been run, nothing is kept here and Milo learns from the days and sessions alone. The phone's lib/db/activity.ts.

import { createClient } from "@/lib/supabase/client";

export async function loadActivity(since) {
  const { data, error } = await createClient()
    .from("activity")
    .select("kind, item_id, block_id, at")
    .gte("at", new Date(since).toISOString())
    .order("at", { ascending: false })
    .limit(1500);
  if (error) return [];
  return data.map((r) => ({ kind: r.kind, item: r.item_id, blockId: r.block_id, at: Date.parse(r.at) }));
}

// kind: done, start, swap ("Not this one") or open. Never in the way: a failed one is simply not learned from
export function saveAct(userId, kind, item = null, blockId = null) {
  if (!userId) return;
  createClient()
    .from("activity")
    .insert({ user_id: userId, kind, item_id: item, block_id: blockId })
    .then(() => {}, () => {});
}

export async function loadStarts(since) {
  const { data, error } = await createClient()
    .from("sessions")
    .select("block_id, task_id, started_at")
    .gte("started_at", new Date(since).toISOString())
    .order("started_at", { ascending: false })
    .limit(1000);
  if (error) return [];
  return data.map((r) => ({ blockId: r.block_id, taskId: r.task_id, startedAt: Date.parse(r.started_at) }));
}

// every date with a block task done, and which; a failed read throws, so it never passes for "no streak"
export async function loadDoneDays() {
  const { data, error } = await createClient().from("days").select("stamp, task_state").limit(2000);
  if (error) throw error;
  const out = new Map();
  for (const r of data) {
    const done = Object.entries(r.task_state ?? {}).filter(([, v]) => v === "done");
    if (done.length) out.set(r.stamp, done.map(([id]) => id));
  }
  return out;
}

// today's feeling (migration 0026); undefined when it couldn't be read
export async function loadFeeling(stamp) {
  const { data, error } = await createClient().from("days").select("feeling").eq("stamp", stamp).maybeSingle();
  return error ? undefined : (data?.feeling ?? null);
}

// only its own column: the rest of the day's row stays as it is
export const saveFeeling = (userId, stamp, feeling) =>
  createClient().from("days").upsert({ user_id: userId, stamp, feeling }, { onConflict: "user_id,stamp" });
