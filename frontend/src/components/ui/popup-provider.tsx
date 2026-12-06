"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AlertCircle, CheckCircle2, TriangleAlert } from "lucide-react";
import { TactileButton } from "@/components/ui/tactile-button";
import { useLanguage } from "@/lib/i18n/language-context";

type NoticeKind = "success" | "error" | "warning";
type ConfirmationOptions = { destructive?: boolean; confirmLabel?: string };
type Popup = { message: string } & (
  | { kind: NoticeKind }
  | { kind: "confirm"; options: ConfirmationOptions; resolve: (confirmed: boolean) => void }
);

interface PopupActions {
  success: (message: string) => void;
  error: (message: string) => void;
  warning: (message: string) => void;
  confirm: (message: string, options?: ConfirmationOptions) => Promise<boolean>;
}

const PopupContext = createContext<PopupActions | null>(null);

const appearance = {
  success: { icon: CheckCircle2, color: "bg-emerald-50 text-emerald-800", title: ["Thành công", "Success"] },
  error: { icon: AlertCircle, color: "bg-rose-50 text-rose-800", title: ["Có lỗi xảy ra", "Something went wrong"] },
  warning: { icon: TriangleAlert, color: "bg-amber-50 text-amber-900", title: ["Lưu ý", "Warning"] },
  confirm: { icon: TriangleAlert, color: "bg-amber-50 text-amber-900", title: ["Xác nhận", "Confirm action"] },
} as const;

export function PopupProvider({ children }: { children: ReactNode }) {
  const { bilingual } = useLanguage();
  const [queue, setQueue] = useState<Popup[]>([]);
  const dialog = useRef<HTMLDialogElement>(null);
  const displayed = useRef<Popup | null>(null);
  const active = queue[0];

  const actions = useMemo<PopupActions>(() => {
    const show = (kind: NoticeKind, message: string) => {
      if (!message.trim()) return;
      setQueue((pending) => pending.some((item) => item.kind === kind && item.message === message)
        ? pending
        : [...pending, { kind, message }]);
    };
    return {
      success: (message) => show("success", message),
      error: (message) => show("error", message),
      warning: (message) => show("warning", message),
      confirm: (message, options = {}) => new Promise((resolve) => {
        setQueue((pending) => [...pending, { kind: "confirm", message, options, resolve }]);
      }),
    };
  }, []);

  useEffect(() => {
    const element = dialog.current;
    if (active && element && !element.open) {
      displayed.current = active;
      element.showModal();
    }
  }, [active]);

  const dismiss = (confirmed: boolean) => {
    if (!active || displayed.current !== active) return;
    displayed.current = null;
    dialog.current?.close();
    setQueue((pending) => pending.slice(1));
    if (active.kind === "confirm") active.resolve(confirmed);
  };

  const style = active && appearance[active.kind];
  const confirmation = active?.kind === "confirm" ? active : null;

  return (
    <PopupContext.Provider value={actions}>
      {children}
      {active && style && (
        <dialog
          ref={dialog}
          role={active.kind === "success" ? undefined : "alertdialog"}
          aria-labelledby="popup-title"
          aria-describedby="popup-message"
          onKeyDown={(event) => {
            if (event.key !== "Escape") return;
            event.preventDefault();
            event.stopPropagation();
            dismiss(false);
          }}
          onCancel={(event) => {
            event.preventDefault();
            // Let the browser finish cancelling the top dialog before closing it.
            window.setTimeout(() => dismiss(false), 0);
          }}
          className="fixed inset-0 m-auto max-h-none w-[calc(100%_-_2rem)] max-w-md overflow-hidden rounded-2xl bg-white text-slate-900 shadow-2xl backdrop:bg-slate-950/45"
        >
          <div className="flex max-h-[calc(100dvh_-_2rem)] flex-col">
            <div className="min-h-0 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
              <div className={`mb-3 grid size-10 place-items-center rounded-xl ${style.color}`}>
                <style.icon aria-hidden="true" className="size-5" />
              </div>
              <h2 id="popup-title" className="font-scripture text-xl font-bold">
                {bilingual(style.title[0], style.title[1])}
              </h2>
              <p id="popup-message" className="mt-2 text-sm leading-relaxed wrap-break-word whitespace-pre-line text-slate-700">
                {active.message}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-amber-100 px-5 py-3 sm:px-6">
              {confirmation && (
                <TactileButton type="button" variant="secondary" size="md" onClick={() => dismiss(false)}>
                  {bilingual("Hủy", "Cancel")}
                </TactileButton>
              )}
              <TactileButton
                type="button"
                variant={confirmation?.options.destructive ? "crimson" : "primary"}
                size="md"
                onClick={() => dismiss(true)}
              >
                {confirmation
                  ? confirmation.options.confirmLabel ?? bilingual("Xác nhận", "Confirm")
                  : bilingual("Đóng", "Close")}
              </TactileButton>
            </div>
          </div>
        </dialog>
      )}
    </PopupContext.Provider>
  );
}

export function usePopup() {
  const actions = useContext(PopupContext);
  if (!actions) throw new Error("usePopup must be used within PopupProvider");
  return actions;
}
