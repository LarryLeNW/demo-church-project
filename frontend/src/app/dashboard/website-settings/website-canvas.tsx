"use client";

import { useEffect, useRef, useState } from "react";
import { TactileButton } from "@/components/ui/tactile-button";
import { maxWebsiteTextLength, websitePages, type WebsitePageKey, type WebsitePreviewMessage } from "@/lib/api/website-content";
import { useLanguage } from "@/lib/i18n/language-context";
import type { Language } from "@/lib/i18n/translations";
import { cn } from "@/lib/cn";

interface WebsiteCanvasProps {
  page: WebsitePageKey;
  title: string;
  language: Language;
  device: "desktop" | "phone";
  editing: boolean;
  overrides: Record<string, string>;
  mediaOverrides?: Record<string, string>;
  onChange: (field: string, value: string | null) => void;
  onOpenMediaEditor?: () => void;
}

export function WebsiteCanvas({ page, title, language, device, editing, overrides, mediaOverrides, onChange, onOpenMediaEditor }: WebsiteCanvasProps) {
  const { bilingual } = useLanguage();
  const frame = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    function receive(event: MessageEvent<WebsitePreviewMessage>) {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return;
      const message = event.data;
      if (message?.page !== page || message.language !== language) return;
      if (message.type === "sam-website-ready") {
        setReady(true);
      } else if (message.type === "sam-website-media-open") {
        onOpenMediaEditor?.();
      } else if (
        message.type === "sam-website-change" &&
        typeof message.field === "string" &&
        message.field.length <= 100 &&
        /^[a-z][a-zA-Z0-9]*(\.[a-zA-Z0-9]+)*$/.test(message.field) &&
        (message.value === null || (typeof message.value === "string" && message.value.length <= maxWebsiteTextLength))
      ) {
        onChange(message.field, message.value);
      }
    }

    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [page, language, onChange, onOpenMediaEditor]);

  useEffect(() => {
    if (!ready) return;
    const update: WebsitePreviewMessage = {
      type: "sam-website-sync",
      page,
      language,
      overrides: mediaOverrides ? { ...overrides, ...mediaOverrides } : overrides,
      editing,
    };
    frame.current?.contentWindow?.postMessage(update, window.location.origin);
  }, [ready, page, language, overrides, mediaOverrides, editing]);

  useEffect(() => {
    if (ready) return;
    const timer = window.setTimeout(() => setTimedOut(true), 12_000);
    return () => window.clearTimeout(timer);
  }, [attempt, ready]);

  return (
    <section aria-label={bilingual("Trang đang chỉnh sửa", "Page being edited")} className="relative rounded-2xl border border-[#dfd5c9] bg-[#f2ebe1] p-1 sm:p-2">
      <iframe
        key={attempt}
        ref={frame}
        title={bilingual(`Xem trước ${title}`, `${title} preview`)}
        src={`${websitePages[page].href}?websitePreview=${language}`}
        className={cn("mx-auto block h-[76dvh] min-h-[26rem] w-full rounded-xl bg-[#FBF9F5]", device === "phone" && "max-w-[390px]")}
      />

      {!ready && (
        <div className="absolute inset-1 grid place-items-center rounded-xl bg-[#FBF9F5] p-4 sm:inset-2">
          {timedOut ? (
            <div role="alert" className="text-center">
              <p className="mb-3 text-sm text-slate-700">{bilingual("Không thể mở khung chỉnh sửa.", "Unable to open the editor preview.")}</p>
              <TactileButton type="button" variant="secondary" onClick={() => {
                setTimedOut(false);
                setAttempt((previous) => previous + 1);
              }}>
                {bilingual("Thử lại", "Retry")}
              </TactileButton>
            </div>
          ) : (
            <p role="status" className="text-sm text-slate-700">{bilingual("Đang mở bản xem trước…", "Opening the page preview…")}</p>
          )}
        </div>
      )}
    </section>
  );
}
