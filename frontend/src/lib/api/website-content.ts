import type { Language } from "@/lib/i18n/translations";
import { apiFetch } from "./client";
import { mediaFormBody, type MediaSelection } from "./media";

export const websitePages = {
  home: { href: "/", vi: "Trang chủ", en: "Home" },
  about: { href: "/about", vi: "Giới thiệu", en: "About" },
  isomvn: { href: "/isomvn", vi: "ISOM VN", en: "ISOM VN" },
} as const;

export type WebsitePageKey = keyof typeof websitePages;
export type WebsiteTranslations = Record<"vi" | "en", Record<string, string>>;
export type WebsiteSnapshot = { revision: number; content: WebsiteTranslations };
export const emptyWebsiteSnapshot: WebsiteSnapshot = { revision: 0, content: { vi: {}, en: {} } };

export function getWebsiteContent(page: WebsitePageKey, signal?: AbortSignal) {
  return apiFetch<WebsiteSnapshot>(`/website-content/${page}`, { auth: false, signal });
}

export function publishWebsiteContent(
  page: WebsitePageKey,
  data: WebsiteSnapshot,
  media: Record<string, MediaSelection> = {},
) {
  return apiFetch<WebsiteSnapshot>(`/website-content/${page}`, {
    method: "PUT",
    body: mediaFormBody(data, media),
  });
}

export type WebsitePreviewMessage = { page: WebsitePageKey; language: Language } & (
  | { type: "sam-website-ready" }
  | { type: "sam-website-media-open" }
  | { type: "sam-website-sync"; overrides: Record<string, string>; editing: boolean }
  | { type: "sam-website-change"; field: string; value: string | null }
);

export const maxWebsiteTextLength = 4000;
