// The phone app's way back from signing in. Chrome on Android won't let a site open an app on its own
// unless you've just tapped, so Supabase sends Google and email-link sign-ins here first (?to= the app's
// address, plus the sign-in code); this page hands them on to the app, with a button in case Chrome wants a
// tap. Only the app's own addresses (exp://, milo://) are passed on, never anywhere else.

import { Return } from "./return";

export const metadata = { title: "Back to Milo" };

const APP = /^(exp|milo):\/\//;

export default async function AppReturn({ searchParams }) {
  const p = await searchParams;
  const to = typeof p.to === "string" && APP.test(p.to) ? p.to : null;
  const pass = new URLSearchParams();
  for (const k of ["code", "error", "error_description"]) if (typeof p[k] === "string") pass.set(k, p[k]);
  const target = to ? `${to}${to.includes("?") ? "&" : "?"}${pass.toString()}` : null;
  return <Return target={target} />;
}
