"use client";

// Signed in: go back to Milo (it picks the sign-in up when you're back). Off Android it also tries the app
// straight away, with a button in case the browser wants a tap.

import { useEffect } from "react";

export function Return({ target, signedIn, failed }) {
  useEffect(() => {
    if (target) window.location.replace(target);
  }, [target]);

  const [head, line] = signedIn
    ? ["You're signed in", "Close this page and go back to Milo. You're in."]
    : failed
      ? ["That didn't sign you in", "Go back to Milo and try again."]
      : ["This link is for the Milo app", "Open it on the phone where you asked to sign in."];

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-background px-8 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">{head}</h1>
      <p className="max-w-xs text-[15px] text-muted-foreground">{line}</p>
      {target && signedIn && (
        <a href={target} className="rounded-full bg-foreground px-6 py-3 text-[15px] font-medium text-background">
          Back to Milo
        </a>
      )}
    </main>
  );
}
