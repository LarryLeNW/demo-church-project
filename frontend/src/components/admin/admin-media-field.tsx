"use client";

import { useRef, useState } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import type { MediaSelection } from "@/lib/api/media";
import { TactileInput } from "@/components/ui/tactile-input";
import { usePopup } from "@/components/ui/popup-provider";

const mediaOptions = {
  image: { accept: ".jpg,.jpeg,.png,.webp", formats: "JPEG, PNG, WebP", maxMb: 8 },
  book: { accept: ".pdf,.epub", formats: "PDF, EPUB", maxMb: 30 },
  pdf: { accept: ".pdf", formats: "PDF", maxMb: 30 },
  video: { accept: ".mp4,.webm", formats: "MP4, WebM", maxMb: 120 },
};

interface AdminMediaFieldProps {
  id: string;
  label: string;
  kind: keyof typeof mediaOptions;
  value: MediaSelection;
  onChange: (value: MediaSelection) => void;
}

const EXTERNAL_URL_LIMIT = 500;

export function AdminMediaField({ id, label, kind, value, onChange }: AdminMediaFieldProps) {
  const { bilingual } = useLanguage();
  const popup = usePopup();
  const { accept, formats, maxMb } = mediaOptions[kind];
  const input = useRef<HTMLInputElement>(null);
  const externalUrl = typeof value === "string" && /^https?:\/\//i.test(value) ? value : null;
  const [source, setSource] = useState<"file" | "link">(externalUrl ? "link" : "file");
  const [invalidLinkDraft, setInvalidLinkDraft] = useState<string | null>(null);
  const currentUrl = typeof value === "string" && /^(https?:\/\/|\/(?![/\\]))/i.test(value)
    ? value
    : null;

  return (
    <div className="min-w-0 space-y-1.5">
      <label htmlFor={id} className="block text-xs font-semibold text-slate-800">{label}</label>
      <fieldset className="flex min-w-0 flex-wrap gap-x-4">
        <legend className="sr-only">{bilingual(`Nguồn cho ${label}`, `Source for ${label}`)}</legend>
        {([
          ["file", bilingual("Tải tệp lên", "Upload file")],
          ["link", bilingual("Dán liên kết", "Paste link")],
        ] as const).map(([option, text]) => (
          <label key={option} className="inline-flex min-h-12 cursor-pointer items-center gap-2 text-xs font-medium text-slate-800 md:pointer-fine:min-h-8">
            <input
              type="radio"
              name={`${id}-source`}
              value={option}
              checked={source === option}
              onChange={() => {
                setSource(option);
                setInvalidLinkDraft(null);
              }}
              className="size-4 accent-primary-700"
            />
            {text}
          </label>
        ))}
      </fieldset>
      {source === "link" ? (
        <TactileInput
          id={id}
          type="url"
          inputSize="compact"
          placeholder="https://"
          autoComplete="off"
          value={invalidLinkDraft ?? externalUrl ?? ""}
          aria-invalid={invalidLinkDraft !== null || undefined}
          onInvalid={(event) => {
            event.preventDefault();
            popup.warning(`${label}. ${event.currentTarget.validationMessage}`);
          }}
          onChange={(event) => {
            const field = event.currentTarget;
            const url = field.value.trim();
            const invalid = url !== "" && (!/^https?:\/\/[^/\\\s]/i.test(url) || /\s/.test(url) || !URL.canParse(url));
            const message = url.length > EXTERNAL_URL_LIMIT
              ? bilingual("Liên kết tối đa 500 ký tự.", "Use a link of up to 500 characters.")
              : invalid
                ? bilingual("Nhập liên kết HTTP hoặc HTTPS hợp lệ.", "Enter a valid HTTP or HTTPS link.")
                : "";
            field.setCustomValidity(message);
            setInvalidLinkDraft(message ? field.value : null);
            if (!message && (url || externalUrl)) onChange(url || null);
          }}
        />
      ) : (
        <>
          <input
            ref={input}
            id={id}
            type="file"
            accept={accept}
            aria-describedby={`${id}-details`}
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              if (file.size > maxMb * 1024 * 1024) {
                event.target.value = "";
                popup.warning(bilingual(`Tệp vượt quá ${maxMb} MB.`, `File exceeds ${maxMb} MB.`));
              } else {
                onChange(file);
              }
            }}
            className="w-full rounded-xl border border-amber-200 bg-white p-1.5 text-sm text-slate-700 file:mr-2.5 file:min-h-10 file:cursor-pointer file:rounded-lg file:border-0 file:bg-amber-50 file:px-3 file:text-xs file:font-semibold file:text-primary-800 focus-visible:outline-2 focus-visible:outline-primary-700"
          />
          <div id={`${id}-details`} className="text-xs text-slate-600">
            {formats} · {bilingual(`Tối đa ${maxMb} MB`, `Up to ${maxMb} MB`)}
          </div>
        </>
      )}
      {value && invalidLinkDraft === null && (
        <div className="flex flex-wrap items-center gap-x-4 text-xs">
          {currentUrl && (
            <a href={currentUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center font-semibold text-primary-800 underline">
              {externalUrl
                ? bilingual("Mở liên kết", "Open link")
                : bilingual("Xem tệp hiện tại", "View current file")}
            </a>
          )}
          {value instanceof File && !input.current?.files?.length && (
            <span className="max-w-full break-all text-slate-700">{value.name}</span>
          )}
          <button
            type="button"
            className="min-h-12 cursor-pointer font-semibold text-rose-800 hover:underline"
            onClick={() => {
              if (input.current) input.current.value = "";
              onChange(null);
            }}
          >
            {externalUrl ? bilingual("Bỏ liên kết", "Remove link") : bilingual("Bỏ tệp", "Remove file")}
          </button>
        </div>
      )}
    </div>
  );
}
