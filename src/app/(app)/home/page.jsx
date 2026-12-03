import { HomeBody } from "@/components/app/home";

export const metadata = {
  title: "Home — Milo",
};

// The greeting, your notes in a row, then the day: its tasks and notes beside its events by the hour.
export default function Page() {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <HomeBody />
    </div>
  );
}
