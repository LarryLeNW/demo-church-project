"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, ExternalLink, Eye, Monitor, Pencil, RotateCcw, Smartphone, X } from "lucide-react";
import { AdminMediaField } from "@/components/admin/admin-media-field";
import { TactileButton } from "@/components/ui/tactile-button";
import { TactileSelect } from "@/components/ui/tactile-select";
import { usePopup } from "@/components/ui/popup-provider";
import { ApiError } from "@/lib/api/client";
import type { MediaSelection } from "@/lib/api/media";
import {
  getWebsiteContent,
  publishWebsiteContent,
  websitePages,
  type WebsitePageKey,
  type WebsiteSnapshot,
  type WebsiteTranslations,
} from "@/lib/api/website-content";
import { useAuth } from "@/lib/auth-context";
import { useLanguage } from "@/lib/i18n/language-context";
import type { Language } from "@/lib/i18n/translations";
import { cn } from "@/lib/cn";
import { WebsiteCanvas } from "./website-canvas";

const pages = Object.keys(websitePages) as WebsitePageKey[];
const heroMediaFields = {
  heroVideoUrl: { contentField: "hero.video", fallback: "/hero-potter-video.mp4" },
  heroPosterUrl: { contentField: "hero.poster", fallback: "/hero-potter-bg.jpg" },
} as const;
type HeroMediaKey = keyof typeof heroMediaFields;
type HeroMediaDraft = Partial<Record<HeroMediaKey, MediaSelection>>;
const segmentedButton = "inline-flex min-h-12 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-medium text-slate-700 hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700 aria-pressed:bg-primary-100 aria-pressed:text-primary-950 disabled:cursor-not-allowed disabled:opacity-55 md:pointer-fine:min-h-9";
const toolbarIcon = "min-w-12 md:pointer-fine:min-w-9";

function sameFields(first: Record<string, string>, second: Record<string, string>) {
  const keys = Object.keys(first);
  return keys.length === Object.keys(second).length && keys.every((key) => Object.hasOwn(second, key) && first[key] === second[key]);
}

export default function WebsiteSettingsPage() {
  const { user } = useAuth();
  const { bilingual } = useLanguage();
  if (user?.role !== "admin") {
    return (
      <p role="status" className="rounded-2xl border border-primary-200 bg-white px-5 py-4 text-sm text-slate-700">
        {bilingual("Bạn cần tài khoản quản trị viên để chỉnh sửa nội dung website.", "An administrator account is required to edit website content.")}
      </p>
    );
  }
  return <WebsiteEditor />;
}

function WebsiteEditor() {
  const { bilingual, lang } = useLanguage();
  const popup = usePopup();
  const [page, setPage] = useState<WebsitePageKey>("home");
  const [language, setLanguage] = useState<Language>(lang);
  const [device, setDevice] = useState<"desktop" | "phone">("desktop");
  const [editing, setEditing] = useState(true);
  const [snapshots, setSnapshots] = useState<Partial<Record<WebsitePageKey, WebsiteSnapshot>>>({});
  const [drafts, setDrafts] = useState<Partial<Record<WebsitePageKey, WebsiteTranslations>>>({});
  const [mediaDrafts, setMediaDrafts] = useState<Partial<Record<WebsitePageKey, HeroMediaDraft>>>({});
  const [mediaPreviewByPage, setMediaPreviewByPage] = useState<Partial<Record<WebsitePageKey, Record<string, string>>>>({});
  const [mediaEditorOpen, setMediaEditorOpen] = useState(false);
  const mediaDialog = useRef<HTMLDialogElement>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [loadError, setLoadError] = useState<WebsitePageKey | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ page: WebsitePageKey; kind: "success" | "error" | "conflict" } | null>(null);
  const snapshot = snapshots[page];
  const draft = drafts[page];
  const mediaDraft = mediaDrafts[page];
  const hasPageMediaDraft = Boolean(mediaDraft && Object.keys(mediaDraft).length > 0);
  const hasPageDraft = Boolean(draft || hasPageMediaDraft);
  const hasConflict = notice?.page === page && notice.kind === "conflict";
  const hasDrafts = Object.keys(drafts).length > 0 || Object.values(mediaDrafts).some((item) => item && Object.keys(item).length > 0);
  const content = draft ?? snapshot?.content;
  const locale = language === "EN" ? "en" : "vi";
  const pageTitle = bilingual(websitePages[page].vi, websitePages[page].en);
  const heroVideoValue = mediaDraft && Object.hasOwn(mediaDraft, "heroVideoUrl")
    ? mediaDraft.heroVideoUrl ?? null
    : content?.vi[heroMediaFields.heroVideoUrl.contentField] ?? heroMediaFields.heroVideoUrl.fallback;
  const heroPosterValue = mediaDraft && Object.hasOwn(mediaDraft, "heroPosterUrl")
    ? mediaDraft.heroPosterUrl ?? null
    : content?.vi[heroMediaFields.heroPosterUrl.contentField] ?? heroMediaFields.heroPosterUrl.fallback;

  useEffect(() => {
    const dialog = mediaDialog.current;
    if (!dialog) return;
    if (mediaEditorOpen && !dialog.open) dialog.showModal();
    else if (!mediaEditorOpen && dialog.open) dialog.close();
  }, [mediaEditorOpen]);

  useEffect(() => {
    if (page !== "home" || !editing) setMediaEditorOpen(false);
  }, [page, editing]);

  useEffect(() => {
    if (snapshot) return;
    const controller = new AbortController();
    const { signal } = controller;

    getWebsiteContent(page, signal)
      .then((result) => {
        if (!signal.aborted) {
          setSnapshots((previous) => ({ ...previous, [page]: result }));
        }
      })
      .catch(() => {
        if (!signal.aborted) setLoadError(page);
      });
    return () => controller.abort();
  }, [loadAttempt, page, snapshot]);

  useEffect(() => {
    if (!hasDrafts) return;
    function protectDraft(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", protectDraft);
    return () => window.removeEventListener("beforeunload", protectDraft);
  }, [hasDrafts]);

  useEffect(() => {
    const currentDraft = mediaDrafts[page];
    const overrides: Record<string, string> = {};
    const objectUrls: string[] = [];

    for (const field of Object.keys(heroMediaFields) as HeroMediaKey[]) {
      if (!currentDraft || !Object.hasOwn(currentDraft, field)) continue;
      const selection = currentDraft[field];
      const { contentField, fallback } = heroMediaFields[field];
      if (typeof File !== "undefined" && selection instanceof File) {
        const objectUrl = URL.createObjectURL(selection);
        objectUrls.push(objectUrl);
        overrides[contentField] = objectUrl;
      } else if (typeof selection === "string" && selection) {
        overrides[contentField] = selection;
      } else {
        overrides[contentField] = fallback;
      }
    }

    setMediaPreviewByPage((previous) => {
      const next = { ...previous };
      if (Object.keys(overrides).length) next[page] = overrides;
      else delete next[page];
      return next;
    });

    return () => objectUrls.forEach((objectUrl) => URL.revokeObjectURL(objectUrl));
  }, [mediaDrafts, page]);

  const updateDraft = useCallback((field: string, value: string | null) => {
    if (!snapshot) return;
    setNotice((previous) => previous?.kind === "conflict" ? previous : null);
    setDrafts((previous) => {
      const current = previous[page] ?? snapshot.content;
      const fields = { ...current[locale] };
      if (value === null) delete fields[field];
      else fields[field] = value;

      if (sameFields(fields, current[locale])) return previous;
      const next = { ...current, [locale]: fields };
      const updated = { ...previous };
      if (sameFields(next.vi, snapshot.content.vi) && sameFields(next.en, snapshot.content.en)) delete updated[page];
      else updated[page] = next;
      return updated;
    });
  }, [locale, page, snapshot]);

  const updateHeroMedia = useCallback((field: HeroMediaKey, value: MediaSelection) => {
    setNotice((previous) => previous?.kind === "conflict" ? previous : null);
    setMediaDrafts((previous) => ({
      ...previous,
      [page]: { ...previous[page], [field]: value },
    }));
  }, [page]);

  function retryLoad() {
    setLoadError(null);
    setLoadAttempt((attempt) => attempt + 1);
  }

  function selectPage(value: string) {
    const key = pages.find((candidate) => candidate === value);
    if (!key || key === page) return;
    setLoadError(null);
    setPage(key);
  }

  function pageHasUnpublishedChanges(key: WebsitePageKey) {
    return Boolean(drafts[key] || (mediaDrafts[key] && Object.keys(mediaDrafts[key]!).length > 0));
  }

  async function publish() {
    if ((!draft && !hasPageMediaDraft) || !snapshot || saving || hasConflict) return;
    setSaving(true);
    setNotice(null);
    try {
      const result = await publishWebsiteContent(
        page,
        { revision: snapshot.revision, content: draft ?? snapshot.content },
        mediaDraft ?? {},
      );
      setSnapshots((previous) => ({ ...previous, [page]: result }));
      setDrafts((previous) => {
        if (previous[page] !== draft) return previous;
        const remaining = { ...previous };
        delete remaining[page];
        return remaining;
      });
      setMediaDrafts((previous) => {
        if (previous[page] !== mediaDraft) return previous;
        const remaining = { ...previous };
        delete remaining[page];
        return remaining;
      });
      setNotice({ page, kind: "success" });
    } catch (error) {
      setNotice({ page, kind: error instanceof ApiError && error.status === 409 ? "conflict" : "error" });
    } finally {
      setSaving(false);
    }
  }

  async function discardDraft(reloadPublished: boolean) {
    const accepted = await popup.confirm(bilingual(
      "Bỏ các thay đổi chưa xuất bản của trang này ở cả hai ngôn ngữ?",
      "Discard unpublished changes to this page in both languages?",
    ), { confirmLabel: bilingual("Bỏ thay đổi", "Discard changes"), destructive: true });
    if (!accepted) return;

    setDrafts((previous) => {
      const remaining = { ...previous };
      delete remaining[page];
      return remaining;
    });
    setMediaDrafts((previous) => {
      const remaining = { ...previous };
      delete remaining[page];
      return remaining;
    });
    setNotice(null);
    if (reloadPublished) {
      setSnapshots((previous) => {
        const remaining = { ...previous };
        delete remaining[page];
        return remaining;
      });
      retryLoad();
    }
  }

  return (
    <div className="space-y-2 sm:space-y-3">
      <section aria-label={bilingual("Công cụ chỉnh sửa website", "Website editing controls")} className="@container rounded-2xl border border-[#dfd5c9] bg-white">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-1.5 gap-y-1 p-1.5 sm:p-2 @[56rem]:flex @[56rem]:gap-2">
          <div className="min-w-0 @[34rem]:hidden">
            <TactileSelect
              aria-label={bilingual("Trang cần chỉnh sửa", "Page to edit")}
              mode="native"
              selectSize="compact"
              value={page}
              disabled={saving}
              onValueChange={selectPage}
              className="truncate focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700"
            >
              {pages.map((key) => (
                <option key={key} value={key}>
                  {bilingual(websitePages[key].vi, websitePages[key].en)}
                  {pageHasUnpublishedChanges(key) ? bilingual(" (bản nháp)", " (draft)") : ""}
                </option>
              ))}
            </TactileSelect>
          </div>

          <div role="group" aria-label={bilingual("Trang cần chỉnh sửa", "Page to edit")} className="hidden min-w-0 flex-wrap gap-0.5 @[34rem]:flex">
            {pages.map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={page === key}
                disabled={saving}
                onClick={() => selectPage(key)}
                className={segmentedButton}
              >
                {bilingual(websitePages[key].vi, websitePages[key].en)}
                {pageHasUnpublishedChanges(key) && (
                  <>
                    <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-primary-700" />
                    <span className="sr-only">{bilingual(", có thay đổi chưa xuất bản", ", unpublished changes")}</span>
                  </>
                )}
              </button>
            ))}
          </div>

          <div role="group" aria-label={bilingual("Ngôn ngữ nội dung", "Content language")} className="flex justify-self-end gap-0.5 @[56rem]:border-l @[56rem]:border-[#eee5da] @[56rem]:pl-2">
            <button type="button" aria-label="Tiếng Việt" aria-pressed={language === "VI"} onClick={() => setLanguage("VI")} className={cn(segmentedButton, toolbarIcon)}>
              <span className="@[34rem]:hidden">VI</span><span className="hidden @[34rem]:inline">Tiếng Việt</span>
            </button>
            <button type="button" aria-label="English" aria-pressed={language === "EN"} onClick={() => setLanguage("EN")} className={cn(segmentedButton, toolbarIcon)}>
              <span className="@[34rem]:hidden">EN</span><span className="hidden @[34rem]:inline">English</span>
            </button>
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-x-1 gap-y-0.5 @[56rem]:border-l @[56rem]:border-[#eee5da] @[56rem]:pl-2">
            <div role="group" aria-label={bilingual("Chế độ hiển thị", "Editor mode")} className="flex gap-0.5">
              <button type="button" aria-label={bilingual("Chỉnh chữ", "Edit text")} aria-pressed={editing} onClick={() => setEditing(true)} className={cn(segmentedButton, toolbarIcon)}>
                <Pencil aria-hidden="true" className="hidden size-3.5 max-[340px]:block @[34rem]:block" />
                <span className="max-[340px]:hidden">{bilingual("Chỉnh chữ", "Edit text")}</span>
              </button>
              <button type="button" aria-label={bilingual("Xem trước", "Preview")} aria-pressed={!editing} onClick={() => setEditing(false)} className={cn(segmentedButton, toolbarIcon)}>
                <Eye aria-hidden="true" className="hidden size-3.5 max-[340px]:block @[34rem]:block" />
                <span className="max-[340px]:hidden">{bilingual("Xem trước", "Preview")}</span>
              </button>
            </div>
            <div role="group" aria-label={bilingual("Kích thước xem trước", "Preview viewport")} className="hidden gap-0.5 @[34rem]:flex">
              <button type="button" aria-label={bilingual("Máy tính", "Desktop")} aria-pressed={device === "desktop"} onClick={() => setDevice("desktop")} className={cn(segmentedButton, toolbarIcon)}>
                <Monitor aria-hidden="true" className="size-4" />
              </button>
              <button type="button" aria-label={bilingual("Điện thoại", "Phone")} aria-pressed={device === "phone"} onClick={() => setDevice("phone")} className={cn(segmentedButton, toolbarIcon)}>
                <Smartphone aria-hidden="true" className="size-4" />
              </button>
            </div>
          </div>

          <div className="ml-auto flex shrink-0 items-center gap-1">
            <a
              href={websitePages[page].href}
              target="_blank"
              rel="noreferrer"
              aria-label={bilingual("Trang công khai", "Public page")}
              title={bilingual("Trang công khai", "Public page")}
              className={cn(segmentedButton, toolbarIcon, "text-primary-800")}
            >
              <span className="hidden @[34rem]:inline">{bilingual("Trang công khai", "Public page")}</span>
              <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
            </a>
            <TactileButton type="button" size="compact" onClick={() => void publish()} disabled={!hasPageDraft || saving || hasConflict} className="px-3 whitespace-nowrap">
              {saving ? bilingual("Đang lưu…", "Saving…") : bilingual("Xuất bản", "Publish")}
            </TactileButton>
          </div>
        </div>
      </section>

      {(editing || hasPageDraft) && (
        <div className="flex flex-wrap items-center justify-between gap-x-3 px-1 text-xs text-slate-700">
          {editing && <p className="py-0.5">{bilingual("Bấm vào chữ gạch dưới để sửa.", "Click underlined text to edit.")}</p>}
          {hasPageDraft && (
            <div className="ml-auto flex flex-wrap items-center gap-x-1">
              <span role="status" className="font-medium text-primary-900">{bilingual("Chưa xuất bản", "Unpublished changes")}</span>
              <button type="button" onClick={() => void discardDraft(hasConflict)} disabled={saving} className={cn(segmentedButton, "text-primary-800")}>
                <RotateCcw aria-hidden="true" className="size-3.5" />
                {bilingual("Bỏ thay đổi", "Discard changes")}
              </button>
            </div>
          )}
        </div>
      )}

      {notice?.page === page && (
        <div role={notice.kind === "success" ? "status" : "alert"} className={cn(
          "flex items-start gap-2 rounded-xl px-4 py-3 text-sm",
          notice.kind === "success" ? "bg-emerald-50 text-emerald-900" : "bg-rose-50 text-rose-900",
        )}>
          {notice.kind === "success" && <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0" />}
          {notice.kind === "success" && bilingual("Đã xuất bản nội dung.", "Content published.")}
          {notice.kind === "error" && bilingual("Chưa thể xuất bản. Các thay đổi vẫn còn trong bản chỉnh sửa. Hãy thử lại.", "Publishing failed. Your edits are still in the draft. Try again.")}
          {notice.kind === "conflict" && bilingual("Có bản xuất bản mới hơn. Bạn có thể sao chép phần đang sửa, rồi bấm Bỏ thay đổi để tải bản mới.", "A newer version was published. Copy any edits you want to keep, then discard changes to load the latest version.")}
        </div>
      )}

      {page === "home" && content && editing && (
        <dialog
          ref={mediaDialog}
          aria-labelledby="website-home-hero-media-heading"
          onClose={() => setMediaEditorOpen(false)}
          onCancel={(event) => {
            event.preventDefault();
            setMediaEditorOpen(false);
          }}
          className="fixed inset-0 m-auto max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-2xl overflow-y-auto rounded-2xl bg-[#FBF9F5] p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/55"
        >
          <div className="flex items-start justify-between gap-4 border-b border-[#e8dfd4] px-5 py-4 sm:px-6">
            <div className="space-y-1">
              <h2 id="website-home-hero-media-heading" className="font-serif text-lg font-semibold text-slate-900">
                {bilingual("Video nền trang chủ", "Homepage hero video")}
              </h2>
              <p className="text-sm leading-relaxed text-slate-700">
                {bilingual(
                  "Tải MP4/WebM lên hoặc dán liên kết video trực tiếp. Bản xem trước cập nhật ngay; nhấn Xuất bản để áp dụng cho website.",
                  "Upload MP4/WebM or paste a direct video link. Preview updates immediately; publish to apply it to the website.",
                )}
              </p>
            </div>
            <button
              type="button"
              aria-label={bilingual("Đóng", "Close")}
              onClick={() => setMediaEditorOpen(false)}
              className="grid size-12 shrink-0 place-items-center rounded-xl text-slate-700 hover:bg-[#f0e9df] focus-visible:outline-2 focus-visible:outline-primary-700"
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          </div>
          <div className="space-y-5 px-5 py-5 sm:px-6">
            <fieldset disabled={saving} className="grid min-w-0 gap-5 border-0 p-0 md:grid-cols-2">
              <legend className="sr-only">{bilingual("Tệp video và ảnh nền", "Video and fallback image")}</legend>
              <AdminMediaField
                id="website-home-hero-video"
                label={bilingual("Video nền", "Background video")}
                kind="video"
                value={heroVideoValue}
                onChange={(value) => updateHeroMedia("heroVideoUrl", value)}
              />
              <AdminMediaField
                id="website-home-hero-poster"
                label={bilingual("Ảnh tĩnh khi video chưa phát", "Still image while video loads")}
                kind="image"
                value={heroPosterValue}
                onChange={(value) => updateHeroMedia("heroPosterUrl", value)}
              />
            </fieldset>
          </div>
          <div className="flex justify-end border-t border-[#e8dfd4] px-5 py-3 sm:px-6">
            <TactileButton type="button" variant="secondary" onClick={() => setMediaEditorOpen(false)}>
              {bilingual("Xong", "Done")}
            </TactileButton>
          </div>
        </dialog>
      )}

      {content ? (
        <WebsiteCanvas
          key={`${page}-${language}`}
          page={page}
          title={pageTitle}
          language={language}
          device={device}
          editing={editing && !saving}
          overrides={content[locale]}
          mediaOverrides={mediaPreviewByPage[page]}
          onChange={updateDraft}
          onOpenMediaEditor={() => {
            if (page === "home" && editing && !saving) setMediaEditorOpen(true);
          }}
        />
      ) : loadError === page ? (
        <div role="alert" className="rounded-2xl border border-primary-200 bg-white p-5">
          <p className="mb-3 text-sm text-slate-700">{bilingual("Không thể tải nội dung đã xuất bản.", "Unable to load published content.")}</p>
          <TactileButton type="button" variant="secondary" onClick={retryLoad}>{bilingual("Thử lại", "Retry")}</TactileButton>
        </div>
      ) : (
        <div role="status" className="min-h-64 rounded-2xl border border-primary-200 bg-white p-5 text-sm text-slate-700">
          {bilingual("Đang tải nội dung website…", "Loading website content…")}
        </div>
      )}
    </div>
  );
}
