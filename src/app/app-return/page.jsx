// The phone app's way back from signing in. Supabase sends Google and email-link sign-ins here (?to= the
// app's address, ?n= a random id only the phone knows, plus the one-time code). The code is left with
// Supabase under that id (put_sign_in, migration 0025) and the phone picks it up when you go back to it, so
// nothing depends on Chrome opening the app (on some Android phones it won't, or it opens the Play Store).
// Elsewhere the page also tries the app's own address (exp://, milo://; never anything else) straight away.

import { headers } from "next/headers";
import { Return } from "./return";

export const metadata = { title: "Back to Milo" };

// no # allowed in the app's address
const APP = /^(exp|milo):\/\/[^#\s]*$/;
const ID = /^[0-9a-f]{32,64}$/;

// the code, left for the phone; false if it couldn't be
async function keep(id, code) {
  try {
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/rpc/put_sign_in`, {
      method: "POST",
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ p_id: id, p_code: code }),
      cache: "no-store",
    });
    return res.ok;
  } catch {
    return false;
  }
}

export default async function AppReturn({ searchParams }) {
  const p = await searchParams;
  const android = /Android/i.test((await headers()).get("user-agent") ?? "");
  const to = typeof p.to === "string" && APP.test(p.to) ? p.to : null;
  const code = typeof p.code === "string" && p.code.length <= 512 ? p.code : null;
  const kept = code && typeof p.n === "string" && ID.test(p.n) ? await keep(p.n, code) : false;
  const pass = new URLSearchParams();
  for (const k of ["code", "error", "error_description"]) if (typeof p[k] === "string") pass.set(k, p[k]);
  const target = to && !android ? `${to}${to.includes("?") ? "&" : "?"}${pass.toString()}` : null;
  const signedIn = !!code && (kept || !!target);
  const failed = typeof p.error_description === "string" || (!!code && !signedIn);
  return <Return target={target} signedIn={signedIn} failed={failed} />;
}
