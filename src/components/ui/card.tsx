import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("min-w-0 rounded-2xl border border-border bg-card p-4 sm:p-5", className)} {...props} />;
}

export function CardTitle({ className, icon, children }: { className?: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <h2 className={cn("mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground", className)}>
      {icon}
      {children}
    </h2>
  );
}
