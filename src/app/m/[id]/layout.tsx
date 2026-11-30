import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftRight } from "lucide-react";
import { getMember } from "@/lib/data";
import { Avatar } from "@/components/avatar";
import { MemberNav } from "@/components/member-nav";

export default async function MemberLayout({ children, params }: LayoutProps<"/m/[id]">) {
  const { id } = await params;
  const member = await getMember(id);
  if (!member) notFound();

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-lg">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
          <Link href={`/m/${member.id}`} className="flex min-w-0 items-center gap-3">
            <Avatar emoji={member.avatar_emoji} color={member.avatar_color} size="md" />
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">Training as</p>
              <p className="truncate font-bold leading-tight">{member.name}</p>
            </div>
          </Link>
          <MemberNav memberId={member.id} variant="top" />
          <Link
            href="/"
            className="ml-auto flex shrink-0 items-center gap-2 rounded-full border border-border bg-card px-3.5 py-2 text-xs font-semibold hover:border-primary/60 md:ml-0"
          >
            <ArrowLeftRight className="size-3.5" /> Switch
          </Link>
        </div>
      </header>
      <main className="pb-safe mx-auto max-w-5xl px-4 pt-5 md:pb-12">{children}</main>
      <MemberNav memberId={member.id} variant="bottom" />
    </div>
  );
}
