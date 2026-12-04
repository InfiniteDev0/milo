// The phone app's way back from signing in. Chrome on Android won't let a site open an app on its own
// unless you've just tapped, so Supabase sends Google and email-link sign-ins here first (?to= the app's
// address, plus the sign-in code); this page hands them on to the app, with a button in case Chrome wants a
// tap. Only the app's own addresses (exp://, milo://) are passed on, never anywhere else. On Android the link
// is an intent:// naming the app (Expo Go, or Milo once it's built): Chrome may ignore a bare exp:// link.

import { headers } from "next/headers";
import { Return } from "./return";

export const metadata = { title: "Back to Milo" };

// no # allowed: it would let a crafted link add its own intent fields
const APP = /^(exp|milo):\/\/([^#\s]*)$/;
const PACKAGE = { exp: "host.exp.exponent", milo: "app.milo.mobile" };

export default async function AppReturn({ searchParams }) {
  const p = await searchParams;
  const android = /Android/i.test((await headers()).get("user-agent") ?? "");
  const m = typeof p.to === "string" ? p.to.match(APP) : null;
  if (!m) return <Return target={null} />;
  const pass = new URLSearchParams();
  for (const k of ["code", "error", "error_description"]) if (typeof p[k] === "string") pass.set(k, p[k]);
  const [, scheme, rest] = m;
  const path = `${rest}${rest.includes("?") ? "&" : "?"}${pass.toString()}`;
  const target = android
    ? `intent://${path}#Intent;scheme=${scheme};package=${PACKAGE[scheme]};end`
    : `${scheme}://${path}`;
  return <Return target={target} />;
}
