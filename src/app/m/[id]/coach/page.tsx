import { notFound } from "next/navigation";
import { getMember } from "@/lib/data";
import { coachEnabled } from "@/lib/coach";
import { CoachChat } from "@/components/coach-chat";

export default async function CoachPage({ params }: PageProps<"/m/[id]/coach">) {
  const { id } = await params;
  const member = await getMember(id);
  if (!member) notFound();
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl tracking-tight">AI Coach</h1>
        <p className="text-sm text-muted-foreground">Personal advice from your own data. Not medical advice.</p>
      </div>
      <CoachChat memberId={id} name={member.name} aiEnabled={coachEnabled()} />
    </div>
  );
}
