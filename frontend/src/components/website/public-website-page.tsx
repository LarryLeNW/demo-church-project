import type { ReactNode } from "react";
import { emptyWebsiteSnapshot, getWebsiteContent, type WebsitePageKey } from "@/lib/api/website-content";
import { WebsiteContentProvider } from "./website-content-provider";

export interface WebsitePageProps {
  searchParams: Promise<{ websitePreview?: string | string[] }>;
}

export async function PublicWebsitePage({
  page,
  searchParams,
  children,
}: WebsitePageProps & { page: WebsitePageKey; children: ReactNode }) {
  const { websitePreview } = await searchParams;
  const language = websitePreview === "VI" || websitePreview === "EN" ? websitePreview : undefined;
  const snapshot = await getWebsiteContent(page, AbortSignal.timeout(2500)).catch(() => emptyWebsiteSnapshot);

  return (
    <WebsiteContentProvider page={page} published={snapshot.content} previewLanguage={language}>
      {children}
    </WebsiteContentProvider>
  );
}
