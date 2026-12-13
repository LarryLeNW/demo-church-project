"use client";

import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { maxWebsiteTextLength, type WebsitePageKey, type WebsitePreviewMessage, type WebsiteTranslations } from "@/lib/api/website-content";
import { useAuth } from "@/lib/auth-context";
import { LanguageProvider, useLanguage } from "@/lib/i18n/language-context";
import type { Language } from "@/lib/i18n/translations";

type PreviewState = Extract<WebsitePreviewMessage, { type: "sam-website-sync" }>;
const ContentContext = createContext<{
  published: WebsiteTranslations;
  preview: PreviewState | null;
} | null>(null);

export function WebsiteContentProvider({
  page,
  published,
  previewLanguage,
  children,
}: {
  page: WebsitePageKey;
  published: WebsiteTranslations;
  previewLanguage?: Language;
  children: ReactNode;
}) {
  const { user } = useAuth();
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const canPreview = user?.role === "admin" && previewLanguage;
  const currentPreview = canPreview && preview?.page === page && preview.language === previewLanguage ? preview : null;

  useEffect(() => {
    if (!canPreview || window.parent === window) return;

    function receive(event: MessageEvent<WebsitePreviewMessage>) {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      const message = event.data;
      if (message?.type === "sam-website-sync" && message.page === page && message.language === previewLanguage) {
        setPreview(message);
      }
    }

    // Links stay visible so the canvas looks like the public page.
    function keepCanvasOpen(event: MouseEvent) {
      if (event.target instanceof Element && event.target.closest("a[href]")) event.preventDefault();
    }

    window.addEventListener("message", receive);
    document.addEventListener("click", keepCanvasOpen, true);
    document.addEventListener("auxclick", keepCanvasOpen, true);
    const ready: WebsitePreviewMessage = { type: "sam-website-ready", page, language: canPreview };
    window.parent.postMessage(ready, window.location.origin);
    return () => {
      window.removeEventListener("message", receive);
      document.removeEventListener("click", keepCanvasOpen, true);
      document.removeEventListener("auxclick", keepCanvasOpen, true);
    };
  }, [canPreview, page, previewLanguage]);

  const content = (
    <ContentContext.Provider value={{ published, preview: currentPreview }}>
      {children}
    </ContentContext.Provider>
  );

  if (!previewLanguage) return content;
  return <LanguageProvider previewLanguage={previewLanguage}>{content}</LanguageProvider>;
}

export function websiteText(field: string, vi: string, en = vi) {
  return <WebsiteText key={field} field={field} vi={vi} en={en} />;
}

export function useWebsiteValue(field: string, vi: string, en = vi) {
  const context = useContext(ContentContext);
  const { isEn } = useLanguage();
  const fallback = isEn ? en : vi;
  const fields = context?.preview?.overrides ?? context?.published[isEn ? "en" : "vi"];
  return fields?.[field] ?? fallback;
}

export function useWebsitePreview() {
  return Boolean(useContext(ContentContext)?.preview);
}

export function useWebsiteMediaEditor() {
  const preview = useContext(ContentContext)?.preview;
  if (!preview?.editing) return null;

  return () => {
    if (window.parent === window) return;
    const message: WebsitePreviewMessage = {
      type: "sam-website-media-open",
      page: preview.page,
      language: preview.language,
    };
    window.parent.postMessage(message, window.location.origin);
  };
}

function WebsiteText({ field, vi, en }: { field: string; vi: string; en: string }) {
  const context = useContext(ContentContext);
  const { bilingual, isEn } = useLanguage();
  const fallback = bilingual(vi, en);
  const fields = context?.preview?.overrides ?? context?.published[isEn ? "en" : "vi"];
  const override = fields && Object.hasOwn(fields, field) ? fields[field] : undefined;
  const value = override ?? fallback;
  if (context?.preview?.editing) {
    return <EditableWebsiteText value={value} fallback={fallback} field={field} preview={context.preview} />;
  }
  return override === undefined ? fallback : <span className="wrap-anywhere whitespace-pre-wrap">{value}</span>;
}

function EditableWebsiteText({
  value,
  fallback,
  field,
  preview,
}: {
  value: string;
  fallback: string;
  field: string;
  preview: PreviewState;
}) {
  const element = useRef<HTMLSpanElement>(null);
  const { bilingual } = useLanguage();

  useLayoutEffect(() => {
    const target = element.current;
    if (target && document.activeElement !== target && target.textContent !== value) {
      target.textContent = value;
    }
  }, [value]);

  return (
    <span
      ref={element}
      contentEditable="plaintext-only"
      role="textbox"
      aria-multiline="true"
      aria-label={bilingual("Chỉnh sửa: ", "Edit: ") + fallback.slice(0, 100)}
      data-website-field={field}
      data-placeholder={bilingual("Nhập nội dung", "Enter text")}
      spellCheck
      onInput={(event) => {
        const target = event.currentTarget;
        const input = target.innerText.slice(0, maxWebsiteTextLength);
        if (target.innerText !== input) target.textContent = input;
        const change: WebsitePreviewMessage = {
          type: "sam-website-change",
          page: preview.page,
          language: preview.language,
          field,
          value: input === fallback ? null : input,
        };
        window.parent.postMessage(change, window.location.origin);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") event.currentTarget.blur();
      }}
      className="cursor-text rounded-sm wrap-anywhere whitespace-pre-wrap underline decoration-current/50 decoration-dashed underline-offset-4 focus:outline-2 focus:outline-offset-2 focus:outline-current empty:inline-block empty:min-w-6 empty:before:content-[attr(data-placeholder)]"
    />
  );
}
