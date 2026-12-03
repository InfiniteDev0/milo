"use client";

// The pages, as Manasik's sidebar lists them: icon and name side by side when
// open, the name small under the icon on the folded rail.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { maskStyle } from "@/lib/mask";
import { cn } from "@/lib/utils";
import {
  SidebarGroup,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";

export const NAV_MAIN = [
  // Home is the day at a glance; Tasks is the Tasks and Blocks views
  { href: "/home", label: "Home", icon: "/home.svg" },
  { href: "/daily", label: "Tasks", icon: "/tasks.svg" },
  { href: "/notes", label: "Notes", icon: "/pencil.svg" },
  { href: "/calendar", label: "Calendar", icon: "/calendar.svg" },
  // Journal is parked for now; the page still works at /journal
  // { href: "/journal", label: "Journal", icon: "/notes.svg" },
];

export const NAV_BOTTOM = [{ href: "/settings", label: "Settings", icon: "/seetings.svg" }];

// the svg is a mask, so colour comes from state (the --rail-icon tokens): grey, yellow→pink on hover, yellow→green
// when active; on a coloured rail white, then black. No tile behind it, ever
function NavIcon({ src }) {
  return (
    <span className="flex shrink-0 items-center justify-center transition-colors duration-200 group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:rounded-xl">
      <span
        aria-hidden
        style={maskStyle(src)}
        // a springy lift under the pointer (no tilt)
        className="size-5 shrink-0 bg-(--rail-icon) transition-transform group-data-[collapsible=icon]:size-[18px] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover/menu-button:scale-115 group-hover/menu-button:bg-(image:--rail-icon-hover) group-data-active/menu-button:bg-(image:--rail-icon-active)!"
      />
    </span>
  );
}

// bigger than shadcn's defaults; folded, the name sits small (10px) right under the icon tile, no gap, the icon a
// touch smaller
const NAV_ITEM_CLASS = [
  "h-10 gap-3 px-3 text-[15px]",
  "group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:size-auto! group-data-[collapsible=icon]:h-auto! group-data-[collapsible=icon]:w-12! group-data-[collapsible=icon]:flex-col group-data-[collapsible=icon]:gap-0 group-data-[collapsible=icon]:bg-transparent! group-data-[collapsible=icon]:p-0!",
  "group-data-[collapsible=icon]:[&>span:last-child]:text-[10px] group-data-[collapsible=icon]:[&>span:last-child]:leading-none",
  "text-sidebar-foreground/70 hover:text-sidebar-foreground data-active:text-sidebar-foreground",
  // no fill behind it, under the pointer or when it's the page you're on: the icon's colour says which
  "bg-transparent! hover:bg-transparent! active:bg-transparent! data-active:bg-transparent!",
].join(" ");

export function NavMain({ items, className }) {
  const pathname = usePathname();
  const isActive = (href) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <SidebarGroup className={cn("group-data-[collapsible=icon]:pt-1.5", className)}>
      {/* folded: each icon-and-name pair with clear room between them */}
      <SidebarMenu className="gap-1 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:gap-4">
        {items.map((item) => (
          <SidebarMenuItem key={item.href} data-tour={`nav-${item.label.toLowerCase()}`}>
            <SidebarMenuButton
              isActive={isActive(item.href)}
              className={NAV_ITEM_CLASS}
              render={<Link href={item.href} />}
            >
              <NavIcon src={item.icon} />
              <span>{item.label}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  );
}
