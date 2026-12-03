"use client";

// Manasik's sidebar: black, or the theme colour, deepening downward; folds to an icon rail. The open/fold button on top,
// then the pages; Settings pinned at the bottom.

import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import { SidebarToggle } from "./toggle";
import { NAV_BOTTOM, NAV_MAIN, NavMain } from "./nav";

// the sidebar's colour tokens re-pointed for this subtree only, so the page keeps its theme
const BLACK_SIDEBAR_CLASS = [
  // --rail is a colour or a gradient, so it goes in as the whole background
  "[&>[data-sidebar=sidebar]]:[background:var(--rail)]",
  "data-[mobile=true]:[background:var(--rail)]",
  "text-sidebar-foreground",
  // its words and lines (globals.css, --rail-ink…): light on the black, grey or coloured rail
  "[--sidebar-foreground:var(--rail-ink)]",
  "[--sidebar-accent:var(--rail-wash)]",
  "[--sidebar-accent-foreground:var(--rail-ink)]",
  "[--sidebar-border:var(--rail-line)]",
  "[--sidebar-ring:var(--rail-ring)]",
].join(" ");

export function AppSidebar({ className, ...props }) {
  return (
    <Sidebar collapsible="icon" className={cn(BLACK_SIDEBAR_CLASS, className)} {...props}>
      {/* folded: the rail sits close — little room above », around the line, or before the pages */}
      <SidebarHeader className="group-data-[collapsible=icon]:pt-1.5 group-data-[collapsible=icon]:pb-0">
        <SidebarToggle />
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={NAV_MAIN} />
      </SidebarContent>
      <SidebarFooter>
        <NavMain items={NAV_BOTTOM} />
      </SidebarFooter>
    </Sidebar>
  );
}
