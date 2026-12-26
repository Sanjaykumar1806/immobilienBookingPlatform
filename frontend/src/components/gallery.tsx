"use client";

import Image from "next/image";
import { useState } from "react";
import { Grid3x3 } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { imageUrl } from "@/lib/api";
import type { ListingImage } from "@/lib/types";
import { cn } from "@/lib/utils";

function Img({ src, alt, sizes, priority }: { src: string; alt: string; sizes: string; priority?: boolean }) {
  const url = imageUrl(src);
  return (
    <Image
      src={url}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      className="object-cover transition duration-500 hover:brightness-90"
      unoptimized={!url.startsWith("https://images.unsplash.com")}
    />
  );
}

export function Gallery({ images, title }: { images: ListingImage[]; title: string }) {
  const [open, setOpen] = useState(false);
  const shown = images.slice(0, 5);

  if (images.length === 0) {
    return <div className="grid h-80 place-items-center rounded-3xl bg-muted text-muted-foreground">No photos yet</div>;
  }

  return (
    <>
      <div
        className={cn(
          "relative grid h-[22rem] gap-2 overflow-hidden rounded-3xl sm:h-[28rem]",
          shown.length >= 5 ? "grid-cols-4 grid-rows-2" : shown.length > 1 ? "grid-cols-2" : "grid-cols-1",
        )}
      >
        {shown.map((img, i) => (
          <button
            key={img.id}
            type="button"
            onClick={() => setOpen(true)}
            className={cn(
              "relative overflow-hidden bg-muted",
              i === 0 && shown.length >= 5 && "col-span-4 row-span-2 sm:col-span-2",
              i > 0 && shown.length >= 5 && "hidden sm:block",
            )}
            aria-label={`Open photo ${i + 1}`}
          >
            <Img src={img.url} alt={`${title} photo ${i + 1}`} priority={i === 0} sizes={i === 0 ? "(min-width: 640px) 50vw, 100vw" : "25vw"} />
          </button>
        ))}
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="absolute right-4 bottom-4 flex items-center gap-2 rounded-lg border border-foreground/20 bg-background px-4 py-2 text-sm font-semibold shadow-md transition hover:bg-muted"
        >
          <Grid3x3 className="size-4" /> Show all {images.length} photos
        </button>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
          <DialogTitle>{title}</DialogTitle>
          <div className="grid gap-3 sm:grid-cols-2">
            {images.map((img, i) => (
              <div key={img.id} className={cn("relative aspect-[4/3] overflow-hidden rounded-xl", i % 3 === 0 && "sm:col-span-2 sm:aspect-[16/9]")}>
                <Img src={img.url} alt={`${title} photo ${i + 1}`} sizes="(min-width: 640px) 900px, 100vw" />
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
