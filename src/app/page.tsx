import Link from "next/link";
import { cookies } from "next/headers";
import { Users } from "lucide-react";
import { loadGroup, summarize } from "@/lib/data";
import { MemberPicker } from "@/components/members/member-picker";
import { ACTIVE_COOKIE } from "@/lib/constants";

export default async function Home() {
  const [group, jar] = await Promise.all([loadGroup(), cookies()]);
  const summaries = group.map(summarize);
  const lastActive = jar.get(ACTIVE_COOKIE)?.value ?? null;

  return (
    <main className="bg-grid min-h-dvh">
      <div className="mx-auto max-w-5xl px-4 pb-16 pt-10 sm:pt-16">
        <header className="mb-10 flex items-center justify-between">
          <span className="font-display text-lg tracking-[0.2em] text-primary">FITSYNC</span>
          <Link href="/group" className="flex items-center gap-2 rounded-full border border-border bg-card/70 px-4 py-2 text-sm font-medium text-muted-foreground backdrop-blur hover:text-foreground">
            <Users className="size-4" /> Group
          </Link>
        </header>
        <MemberPicker summaries={summaries} lastActive={lastActive} />
      </div>
    </main>
  );
}
