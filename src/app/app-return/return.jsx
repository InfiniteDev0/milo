"use client";

// Tries the app straight away, and shows "Back to Milo" for Chrome to open it on a tap.

import { useEffect } from "react";

export function Return({ target }) {
  useEffect(() => {
    if (target) window.location.replace(target);
  }, [target]);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-background px-8 text-center">
      {target ? (
        <>
          <h1 className="text-2xl font-semibold tracking-tight">You&apos;re signed in</h1>
          <p className="max-w-xs text-[15px] text-muted-foreground">Taking you back to Milo. If nothing happens, tap below.</p>
          <a href={target} className="rounded-full bg-foreground px-6 py-3 text-[15px] font-medium text-background">
            Back to Milo
          </a>
        </>
      ) : (
        <>
          <h1 className="text-2xl font-semibold tracking-tight">This link is for the Milo app</h1>
          <p className="max-w-xs text-[15px] text-muted-foreground">Open it on the phone where you asked to sign in.</p>
        </>
      )}
    </main>
  );
}
