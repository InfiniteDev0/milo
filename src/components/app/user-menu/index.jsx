"use client";

/* You, at the end of the top bar, and everything that belongs to you — laid
   out as Oneg's menu: you at the top (Profile shows on hover), the switches for
   how loud Milo is, settings, then Trash and Log out. What isn't built yet is
   listed anyway, marked Soon. Your day (Personal Tools, tools.js) was taken out
   on 5 Nov at the user's ask, to come back later; tools.js stays, the top bar's
   pinned tools still read it. */

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  BookOpen,
  GraduationCap,
  Bell,
  ChevronDown,
  CircleHelp,
  Command,
  Download,
  LogOut,
  PaintRoller,
  Settings,
  Trash2,
  Volume2,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { usePreference } from "@/hooks/use-preference";
import { signOut } from "@/lib/auth";
import { SOUND, playTask } from "@/lib/sound";
import { MuteMenu } from "./mute-menu";
import { Photo } from "./photo";
import { replayTour } from "../whats-new/steps";
import { MenuStats } from "./stats";
import { Gap, ICON_CLASS, PANEL_CLASS, ROW_CLASS, Row, SoonRow, Switch } from "./rows";
import { useInstall } from "./use-install";
import { ThemesDialog } from "./themes-dialog";

export function UserMenu({ user }) {
  const router = useRouter();
  const install = useInstall();
  const sound = usePreference(SOUND) === "on";
  const [leaving, setLeaving] = useState(false);
  // Themes opens a dialog of its own, over the page once the menu has closed
  const [themes, setThemes] = useState(false);

  const logOut = async () => {
    setLeaving(true);
    try {
      await signOut();
      // refresh() clears the cached render, so nothing of this account lingers
      router.replace("/auth");
      router.refresh();
    } catch {
      setLeaving(false);
    }
  };

  return (
    <>
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Your account"
        className="flex cursor-pointer items-center gap-0.5 rounded-sm p-0.5 pe-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground aria-expanded:bg-muted dark:hover:bg-white/10"
      >
        <Photo user={user} className="size-6 rounded-sm" />
        <ChevronDown className="size-3.5 shrink-0" />
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className={`scrollbar-pill w-70 max-w-[calc(100vw-1rem)] ${PANEL_CLASS}`}
      >
        {/* you, as Oneg has you: your picture with a green dot, your name and email; Profile shows on hover */}
        <Link
          href="/profile"
          className="group flex w-full items-center justify-between gap-3 rounded-xl p-2 transition-colors hover:bg-accent"
        >
          <span className="flex min-w-0 items-center gap-3">
            <span className="relative shrink-0">
              <Photo user={user} className="size-10 rounded-full" />
              <span className="absolute end-0 bottom-0 size-3 rounded-full border-2 border-background bg-emerald-500" />
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-[13px] leading-tight font-medium">{user.name || "You"}</span>
              {user.email && <span className="truncate text-[12px] text-muted-foreground">{user.email}</span>}
            </span>
          </span>
          <span className="shrink-0 rounded-full px-3 py-1 text-[12px] font-medium opacity-0 transition-all duration-300 group-hover:bg-foreground group-hover:text-background group-hover:opacity-100">
            Profile
          </span>
        </Link>

        {/* your two counts, then the Leaderboard and your place on it */}
        <div className="pt-1.5">
          <MenuStats />
        </div>

        <Gap />

        {/* how loud Milo is allowed to be */}
        <MuteMenu />
        <Row
          icon={Volume2}
          closeOnClick={false}
          onClick={() => {
            SOUND.set(sound ? "off" : "on");
            // turning it on plays the smallest cue, so you hear what you chose
            if (!sound) playTask();
          }}
          end={<Switch on={sound} />}
        >
          Sound effects
        </Row>

        <Gap />
        <Row icon={Settings} href="/settings">Settings</Row>
        <Row icon={Bell} href="/settings?tab=interruptions">Notifications</Row>
        <Row icon={PaintRoller} onClick={() => setThemes(true)}>Themes</Row>
        <Row icon={Command} href="/settings?tab=shortcuts">Keyboard shortcuts</Row>
        {install ? (
          <Row icon={Download} onClick={install} end={<ArrowUpRight className="size-4 text-muted-foreground" />}>
            Install Milo
          </Row>
        ) : (
          <SoonRow icon={Download}>Install Milo</SoonRow>
        )}
        {/* Help: the tutorial (the What's new steps, replayed from the start) and, later, docs */}
        <DropdownMenuSub>
          <DropdownMenuSubTrigger className={`${ROW_CLASS} data-popup-open:bg-accent [&>svg:last-child]:text-muted-foreground`}>
            <CircleHelp className={ICON_CLASS} />
            <span className="flex-1">Help</span>
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent sideOffset={6} className={`w-52 ${PANEL_CLASS}`}>
            <Row icon={GraduationCap} onClick={replayTour}>
              Tutorial
            </Row>
            <SoonRow icon={BookOpen}>Docs</SoonRow>
          </DropdownMenuSubContent>
        </DropdownMenuSub>


        <Gap />
        <Row icon={Trash2} href="/trash">Trash</Row>
        <Row icon={LogOut} disabled={leaving} onClick={logOut}>
          {leaving ? "Logging out…" : "Log out"}
        </Row>
      </DropdownMenuContent>
    </DropdownMenu>
    <ThemesDialog open={themes} onOpenChange={setThemes} />
    </>
  );
}
