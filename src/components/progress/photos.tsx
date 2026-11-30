"use client";

import { Camera, Trash2 } from "lucide-react";
import { useRef } from "react";
import { deletePhoto, uploadPhoto } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ErrorText, useAction } from "@/components/use-action";
import { prettyDate } from "@/lib/dates";
import type { ProgressPhoto } from "@/lib/types";

/** Downscale on the device before upload so photos stay small and EXIF/location data is stripped. */
async function shrink(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1440 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
    return blob ? new File([blob], "photo.jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}

export function Photos({ memberId, photos, date, editable }: { memberId: string; photos: ProgressPhoto[]; date: string; editable: boolean }) {
  const up = useAction();
  const del = useAction();
  const form = useRef<HTMLFormElement>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const file = fd.get("photo");
    if (file instanceof File && file.size) fd.set("photo", await shrink(file));
    up.exec(() => uploadPhoto(memberId, fd), () => form.current?.reset());
  }

  return (
    <div className="space-y-4">
      {editable && (
        <form ref={form} onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
          <input type="hidden" name="date" value={date} />
          <Input type="file" name="photo" accept="image/jpeg,image/png,image/webp" capture="environment" required className="pt-2.5" aria-label="Photo" />
          <Input name="caption" maxLength={120} placeholder="Caption (optional)" />
          <Button type="submit" disabled={up.pending}>
            <Camera /> {up.pending ? "Uploading…" : "Upload"}
          </Button>
        </form>
      )}
      <ErrorText error={up.error ?? del.error} />
      {photos.length ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[...photos].reverse().map((p) => (
            <figure key={p.id} className="group relative overflow-hidden rounded-xl bg-muted">
              {/* eslint-disable-next-line @next/next/no-img-element -- served from a private, auth-less route */}
              <img src={`/api/photos/${p.id}`} alt={p.caption ?? `Progress photo ${p.date}`} loading="lazy" className="aspect-[3/4] w-full object-cover" />
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 p-2 text-[11px]">
                {prettyDate(p.date)}
                {p.caption && ` · ${p.caption}`}
              </figcaption>
              {editable && (
                <button
                  type="button"
                  aria-label="Delete photo"
                  onClick={() => confirm("Delete this photo?") && del.exec(() => deletePhoto(memberId, p.id))}
                  className="absolute right-2 top-2 rounded-full bg-black/60 p-1.5 opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100 max-sm:opacity-100"
                >
                  <Trash2 className="size-3.5" />
                </button>
              )}
            </figure>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">No progress photos yet.</p>
      )}
    </div>
  );
}
