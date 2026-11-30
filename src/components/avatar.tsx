import { cn } from "@/lib/utils";

export const AVATAR_GRADIENTS: Record<string, string> = {
  lime: "from-lime-300 to-emerald-500",
  cyan: "from-cyan-300 to-blue-500",
  orange: "from-amber-300 to-orange-600",
  violet: "from-fuchsia-400 to-violet-600",
  rose: "from-rose-300 to-pink-600",
  amber: "from-yellow-200 to-amber-500",
  emerald: "from-emerald-300 to-teal-600",
  sky: "from-sky-300 to-indigo-500",
};

export function Avatar({ emoji, color, size = "md", className }: { emoji: string; color: string; size?: "sm" | "md" | "lg" | "xl"; className?: string }) {
  const sizes = { sm: "size-8 text-base", md: "size-11 text-xl", lg: "size-16 text-3xl", xl: "size-24 text-5xl" };
  return (
    <div
      className={cn(
        "grid shrink-0 place-items-center rounded-full bg-gradient-to-br shadow-inner ring-2 ring-black/30",
        AVATAR_GRADIENTS[color] ?? AVATAR_GRADIENTS.lime,
        sizes[size],
        className,
      )}
      aria-hidden
    >
      <span className="drop-shadow">{emoji}</span>
    </div>
  );
}
