"use client";

import { TriangleAlert } from "lucide-react";
import { AlertDialog as A } from "radix-ui";
import { useCallback, useRef, useState } from "react";

export type ConfirmOptions = {
  /** Short question, e.g. "Undo this sale?". */
  title?: string;
  /** What will happen, in plain words. */
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Red button for things that remove or stop something. Default true. */
  danger?: boolean;
};

/**
 * The app's own "are you sure?" card, used instead of the browser's alert box.
 * Cancel has focus when it opens, so a stray Enter never confirms by accident.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  onConfirm,
  title = "Are you sure?",
  message,
  confirmLabel = "Yes, continue",
  cancelLabel = "Cancel",
  danger = true,
}: ConfirmOptions & { open: boolean; onOpenChange: (open: boolean) => void; onConfirm: () => void }) {
  return (
    <A.Root open={open} onOpenChange={onOpenChange}>
      <A.Portal>
        <A.Overlay className="fixed inset-0 z-[60] bg-[rgba(13,35,20,.5)] data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <A.Content className="fixed top-1/2 left-1/2 z-[60] w-[min(420px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 rounded-[22px] bg-white p-6 shadow-[0_30px_60px_-20px_rgba(0,0,0,.45)] outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95">
          <span className={`grid size-11 place-items-center rounded-full ${danger ? "bg-bad-bg text-bad" : "bg-tint text-forest"}`}>
            <TriangleAlert className="size-5" />
          </span>
          <A.Title className="mt-4 font-heading text-[24px] leading-tight text-forest">{title}</A.Title>
          <A.Description className="mt-1.5 text-[15.5px] leading-relaxed text-muted-foreground">{message}</A.Description>
          <div className="mt-6 grid grid-cols-2 gap-2.5">
            <A.Cancel className="h-12 rounded-xl border border-input bg-white text-[16px] font-semibold text-ink outline-none hover:bg-canvas focus-visible:ring-3 focus-visible:ring-ring/50">
              {cancelLabel}
            </A.Cancel>
            <A.Action
              onClick={onConfirm}
              className={`h-12 rounded-xl text-[16px] font-semibold text-white outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${danger ? "bg-bad hover:bg-bad/90" : "bg-forest hover:bg-forest-2"}`}
            >
              {confirmLabel}
            </A.Action>
          </div>
        </A.Content>
      </A.Portal>
    </A.Root>
  );
}

/**
 * Ask before doing something:
 *
 *   const { confirm, dialog } = useConfirm();
 *   if (!(await confirm({ message: "Remove this?" }))) return;
 *   ...render {dialog} once in the component
 */
export function useConfirm() {
  const [options, setOptions] = useState<ConfirmOptions>();
  const resolver = useRef<(ok: boolean) => void>(undefined);

  const confirm = useCallback((o: ConfirmOptions | string) => {
    setOptions(typeof o === "string" ? { message: o } : o);
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const settle = (ok: boolean) => {
    resolver.current?.(ok);
    resolver.current = undefined;
    setOptions(undefined);
  };

  const dialog = options ? (
    <ConfirmDialog {...options} open onOpenChange={(open) => !open && settle(false)} onConfirm={() => settle(true)} />
  ) : null;

  return { confirm, dialog };
}
