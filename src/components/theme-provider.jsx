"use client";

// next-themes was already a dependency and sonner was already calling useTheme()
// with no provider above it. This is that provider.

import { usePathname } from "next/navigation";
import { ThemeProvider as NextThemes } from "next-themes";

// the public site and sign-in are always light, whatever the app is set to
const ALWAYS_LIGHT = ["/about", "/pricing", "/features", "/auth", "/signup"];
const isAlwaysLight = (path) => path === "/" || ALWAYS_LIGHT.some((p) => path.startsWith(p));

// next-themes draws a small script that sets the theme before the page paints. React 19.2 warns about any
// script a component renders on the client (where it would never run anyway). So the server sends the real
// script, as before, and the browser's own render marks it a data block, which React leaves alone (the
// script carries suppressHydrationWarning, so the different type isn't a mismatch)
const SCRIPT = typeof window === "undefined" ? undefined : { type: "application/json" };

export function ThemeProvider({ children }) {
  const path = usePathname() ?? "";
  return (
    <NextThemes
      attribute="class"
      defaultTheme="light"
      enableSystem
      forcedTheme={isAlwaysLight(path) ? "light" : undefined}
      // the palette is flat colour, nothing to cross-fade, and the transition
      // would show as a wash down the page
      disableTransitionOnChange
      scriptProps={SCRIPT}
    >
      {children}
    </NextThemes>
  );
}
