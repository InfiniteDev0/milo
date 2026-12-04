import { Suspense } from "react";
import { CalendarView } from "@/components/app/calendar";

export const metadata = {
  title: "Planner — Milo",
};

// The month, a week or a day, and the events on them (day tasks with a time).
export default function Page() {
  return (
    <Suspense>
      <CalendarView />
    </Suspense>
  );
}
