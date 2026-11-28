"use client";

import { X } from "lucide-react";
import { Dialog as D } from "radix-ui";

/**
 * A card that opens over the page. On phones it fills the screen from the
 * bottom (a sheet); on wider screens it is a centred card.
 */
export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-[rgba(13,35,20,.5)] data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <D.Content
          className="fixed inset-x-0 bottom-0 z-50 flex max-h-[94dvh] flex-col rounded-t-[22px] bg-background shadow-[0_-20px_50px_-20px_rgba(0,0,0,.45)] outline-none data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom sm:inset-x-auto sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:max-h-[88dvh] sm:w-[min(560px,calc(100vw-32px))] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-[22px] sm:data-[state=closed]:slide-out-to-bottom-0 sm:data-[state=closed]:zoom-out-95 sm:data-[state=open]:slide-in-from-bottom-0 sm:data-[state=open]:zoom-in-95"
        >
          <div className="flex items-start justify-between gap-3 border-b px-5 pt-5 pb-4">
            <div>
              <D.Title className="font-heading text-[28px] leading-tight text-forest">{title}</D.Title>
              {description ? <D.Description className="mt-0.5 text-muted-foreground">{description}</D.Description> : <D.Description className="sr-only">{title}</D.Description>}
            </div>
            <D.Close aria-label="Close" className="grid size-11 shrink-0 place-items-center rounded-xl bg-tint text-forest hover:bg-line">
              <X className="size-5" />
            </D.Close>
          </div>
          <div className="overflow-y-auto px-5 pt-4">{children}</div>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
