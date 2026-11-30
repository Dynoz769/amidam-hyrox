"use client";

import { Apple, Bot, Dumbbell, Home, LineChart, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const items = [
  { href: "", label: "Home", icon: Home },
  { href: "/workouts", label: "Train", icon: Dumbbell },
  { href: "/nutrition", label: "Fuel", icon: Apple },
  { href: "/progress", label: "Progress", icon: LineChart },
  { href: "/coach", label: "Coach", icon: Bot },
];

export function MemberNav({ memberId, variant }: { memberId: string; variant: "top" | "bottom" }) {
  const path = usePathname();
  const base = `/m/${memberId}`;
  const links = [...items.map((i) => ({ ...i, href: base + i.href })), { href: "/group", label: "Group", icon: Users }];
  const isActive = (href: string) => (href === base ? path === base : path.startsWith(href));

  if (variant === "top") {
    return (
      <nav className="mx-auto hidden items-center gap-1 md:flex">
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={cn("rounded-full px-3.5 py-2 text-sm font-medium text-muted-foreground hover:text-foreground", isActive(l.href) && "bg-muted text-foreground")}
          >
            {l.label}
          </Link>
        ))}
      </nav>
    );
  }

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg md:hidden">
      <div className="mx-auto grid max-w-md grid-cols-6">
        {links.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className={cn("flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium text-muted-foreground", isActive(href) && "text-primary")}>
            <Icon className="size-5" />
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
