"use client";

import { Droplets } from "lucide-react";
import { addWater } from "@/app/actions";
import { ErrorText, useAction } from "@/components/use-action";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Ring } from "@/components/ring";

export function WaterCard({ memberId, date, ml, target }: { memberId: string; date: string; ml: number; target: number }) {
  const { pending, error, exec } = useAction();
  const add = (n: number) => exec(() => addWater(memberId, { date, ml: n }));
  return (
    <Card>
      <CardTitle icon={<Droplets className="size-4 text-sky-400" />}>Water</CardTitle>
      <div className="flex items-center gap-4">
        <Ring value={ml} max={target} color="#38bdf8" size={96}>
          <div>
            <div className="text-lg font-bold">{(ml / 1000).toFixed(1)}L</div>
            <div className="text-[10px] text-muted-foreground">of {(target / 1000).toFixed(1)}L</div>
          </div>
        </Ring>
        <div className="grid flex-1 grid-cols-2 gap-2">
          {[250, 500, 750].map((n) => (
            <Button key={n} variant="secondary" size="sm" disabled={pending} onClick={() => add(n)}>
              +{n}ml
            </Button>
          ))}
          <Button variant="ghost" size="sm" disabled={pending || ml <= 0} onClick={() => add(-250)} aria-label="Undo 250 ml">
            −250
          </Button>
        </div>
      </div>
      <ErrorText error={error} />
    </Card>
  );
}
