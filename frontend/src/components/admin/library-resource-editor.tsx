"use client";

import { useEffect, useEffectEvent, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AdminActionLink } from "@/components/admin/admin-action-link";
import { AdminEditorLayout } from "@/components/admin/admin-editor-layout";
import { AdminMediaField } from "@/components/admin/admin-media-field";
import { TactileButton } from "@/components/ui/tactile-button";
import { TactileInput } from "@/components/ui/tactile-input";
import { TactileSelect } from "@/components/ui/tactile-select";
import { apiFetch, ApiError } from "@/lib/api/client";
import { mediaFormBody, type MediaSelection } from "@/lib/api/media";
import { useLanguage } from "@/lib/i18n/language-context";
import { usePopup } from "@/components/ui/popup-provider";

import {
  formatVideoDuration,
  LIBRARY_CATEGORY_LABELS,
  LIBRARY_TYPE_LABELS,
  parseVideoDuration,
  type LibraryCategory,
  type LibraryResource,
  type LibraryResourceType,
} from "@/lib/api/library";

interface ResourceFormState {
  type: LibraryResourceType;
  titleVi: string;
  titleEn: string;
  descriptionVi: string;
  descriptionEn: string;
  author: string;
  authorRoleVi: string;
  authorRoleEn: string;
  category: LibraryCategory;
  coverUrl: MediaSelection;
  fileUrl: MediaSelection;
  videoUrl: MediaSelection;
  pages: string;
  fileSize: string;
  format: string;
  duration: string;
  isPublished: boolean;
  orderIndex: number;
}

const TEXTAREA_CLASS =
  "w-full px-4 py-3 text-base sm:text-sm rounded-xl bg-white text-[#2B1200] border border-[#F2B277]/50 placeholder:text-slate-500 focus:outline-none focus:border-[#D96C00] focus:ring-2 focus:ring-[#D96C00]/20";

function emptyForm(type: LibraryResourceType): ResourceFormState {
  return {
    type,
    titleVi: "",
    titleEn: "",
    descriptionVi: "",
    descriptionEn: "",
    author: "",
    authorRoleVi: "",
    authorRoleEn: "",
    category: "discipleship",
    coverUrl: null,
    fileUrl: null,
    videoUrl: null,
    pages: "",
    fileSize: "",
    format: type === "book" ? "PDF" : "",
    duration: "",
    isPublished: true,
    orderIndex: 0,
  };
}

function toFormState(r: LibraryResource): ResourceFormState {
  return {
    type: r.type,
    titleVi: r.titleVi,
    titleEn: r.titleEn ?? "",
    descriptionVi: r.descriptionVi ?? "",
    descriptionEn: r.descriptionEn ?? "",
    author: r.author,
    authorRoleVi: r.authorRoleVi ?? "",
    authorRoleEn: r.authorRoleEn ?? "",
    category: r.category,
    coverUrl: r.coverUrl,
    fileUrl: r.fileUrl,
    videoUrl: r.videoUrl,
    pages: r.pages != null ? String(r.pages) : "",
    fileSize: r.fileSize ?? "",
    format: r.format ?? "",
    duration: r.duration != null ? formatVideoDuration(r.duration) : "",
    isPublished: r.isPublished,
    orderIndex: r.orderIndex,
  };
}

const orNull = (value: string) => value.trim() || null;

export function LibraryResourceEditor({
  resourceId,
  initialType = "book",
}: {
  resourceId?: string;
  initialType?: LibraryResourceType;
}) {
  const router = useRouter();
  const { bilingual, isEn } = useLanguage();
  const popup = usePopup();
  const [form, setForm] = useState(() => emptyForm(initialType));
  const [loading, setLoading] = useState(Boolean(resourceId));
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const showLoadError = useEffectEvent((error: unknown) => {
    popup.error(error instanceof ApiError ? error.message : bilingual("Không thể tải tài liệu.", "Unable to load resource."));
  });

  const categoryOptions = (Object.keys(LIBRARY_CATEGORY_LABELS) as LibraryCategory[]).map((value) => ({
    value, label: isEn ? LIBRARY_CATEGORY_LABELS[value].en : LIBRARY_CATEGORY_LABELS[value].vi,
  }));
  const typeOptions = (Object.keys(LIBRARY_TYPE_LABELS) as LibraryResourceType[]).map((value) => ({
    value, label: isEn ? LIBRARY_TYPE_LABELS[value].en : LIBRARY_TYPE_LABELS[value].vi,
  }));

  useEffect(() => {
    if (!resourceId) return;
    const controller = new AbortController();
    apiFetch<LibraryResource>("/library/admin/" + encodeURIComponent(resourceId), { signal: controller.signal })
      .then((record) => {
        if (!controller.signal.aborted) setForm(toFormState(record));
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setLoadFailed(true);
          showLoadError(error);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [resourceId]);

  const handleBookFileChange = (file: MediaSelection) => {
    setForm((current) => ({
      ...current,
      fileUrl: file,
      ...(file instanceof File
        ? {
            format: file.name.toLowerCase().endsWith(".epub") ? "EPUB" : "PDF",
            fileSize: file.size < 1024 * 1024
              ? Math.max(1, Math.round(file.size / 1024)) + " KB"
              : (file.size / (1024 * 1024)).toFixed(1) + " MB",
          }
        : { fileSize: file && !(current.fileUrl instanceof File) ? current.fileSize : "" }),
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving || loading || loadFailed) return;

    const isBook = form.type === "book";
    const duration = isBook ? null : parseVideoDuration(form.duration);
    if (!isBook && form.duration.trim() && duration === null) {
      popup.warning(bilingual(
        "Thời lượng không hợp lệ. Nhập dạng 42:15, 1:05:30 hoặc số phút.",
        "Invalid duration. Use 42:15, 1:05:30 or a number of minutes.",
      ));
      return;
    }

    const body = mediaFormBody(
      {
        type: form.type,
        titleVi: form.titleVi.trim(),
        titleEn: orNull(form.titleEn),
        descriptionVi: orNull(form.descriptionVi),
        descriptionEn: orNull(form.descriptionEn),
        author: form.author.trim(),
        authorRoleVi: orNull(form.authorRoleVi),
        authorRoleEn: orNull(form.authorRoleEn),
        category: form.category,
        pages: isBook && form.pages.trim() ? Math.max(0, Math.round(Number(form.pages) || 0)) : null,
        fileSize: isBook ? orNull(form.fileSize) : null,
        format: isBook ? orNull(form.format) : null,
        duration,
        isPublished: form.isPublished,
        orderIndex: form.orderIndex,
      },
      { coverUrl: form.coverUrl, fileUrl: isBook ? form.fileUrl : null, videoUrl: isBook ? null : form.videoUrl },
    );

    setSaving(true);
    try {
      await apiFetch<LibraryResource>(resourceId ? "/library/" + resourceId : "/library", {
        method: resourceId ? "PATCH" : "POST",
        body,
      });
      popup.success(bilingual("Đã lưu tài liệu.", "Resource saved."));
      router.replace("/dashboard/library");
    } catch (error) {
      popup.error(error instanceof ApiError ? error.message : bilingual("Không thể lưu tài liệu.", "Failed to save resource."));
      setSaving(false);
    }
  };

  const title = resourceId
    ? bilingual("Chỉnh sửa tài liệu", "Edit resource")
    : form.type === "book"
      ? bilingual("Thêm sách", "New book")
      : bilingual("Thêm video", "New video");

  return (
    <AdminEditorLayout
      title={title}
      backHref="/dashboard/library"
      backLabel={bilingual("Quay lại thư viện", "Back to library")}
    >
      {loading ? (
        <p role="status" className="text-sm text-slate-600">{bilingual("Đang tải tài liệu…", "Loading resource…")}</p>
      ) : !loadFailed && (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <TactileInput
              id="res-title-vi"
              label={bilingual("Tiêu đề tiếng Việt *", "Vietnamese title *")}
              value={form.titleVi}
              onChange={(e) => setForm({ ...form, titleVi: e.target.value })}
              maxLength={200}
              required
            />
            <TactileInput
              id="res-title-en"
              label={bilingual("Tiêu đề tiếng Anh", "English title")}
              value={form.titleEn}
              onChange={(e) => setForm({ ...form, titleEn: e.target.value })}
              maxLength={200}
            />
          </div>

          <TactileInput
            id="res-author"
            label={form.type === "book" ? bilingual("Tác giả *", "Author *") : bilingual("Diễn giả *", "Speaker *")}
            value={form.author}
            onChange={(e) => setForm({ ...form, author: e.target.value })}
            maxLength={150}
            required
          />

          <AdminMediaField
            id="res-cover"
            label={bilingual("Ảnh bìa", "Cover image")}
            kind="image"
            value={form.coverUrl}
            onChange={(value) => setForm({ ...form, coverUrl: value })}
          />

          {form.type === "book" ? (
            <>
              <AdminMediaField
                id="res-file"
                label={bilingual("Tệp sách", "Book file")}
                kind="book"
                value={form.fileUrl}
                onChange={handleBookFileChange}
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <TactileInput
                  id="res-pages"
                  type="number"
                  min={0}
                  label={bilingual("Số trang", "Pages")}
                  value={form.pages}
                  onChange={(e) => setForm({ ...form, pages: e.target.value })}
                />
                <TactileInput
                  id="res-format"
                  label={bilingual("Định dạng", "Format")}
                  placeholder="PDF"
                  value={form.format}
                  onChange={(e) => setForm({ ...form, format: e.target.value })}
                  maxLength={20}
                />
                <TactileInput
                  id="res-size"
                  label={bilingual("Dung lượng", "File size")}
                  placeholder="3.4 MB"
                  value={form.fileSize}
                  onChange={(e) => setForm({ ...form, fileSize: e.target.value })}
                  maxLength={30}
                />
              </div>
            </>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <AdminMediaField
                  id="res-video"
                  label="Video"
                  kind="video"
                  value={form.videoUrl}
                  onChange={(value) => setForm({ ...form, videoUrl: value })}
                />
              </div>
              <TactileInput
                id="res-duration"
                label={bilingual("Thời lượng", "Duration")}
                placeholder="42:15"
                hint={bilingual("phút:giây", "min:sec")}
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: e.target.value })}
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <TactileSelect
              label={bilingual("Loại tài liệu", "Resource type")}
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value as LibraryResourceType })}
              options={typeOptions}
            />
            <TactileSelect
              label={bilingual("Chủ đề", "Topic")}
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value as LibraryCategory })}
              options={categoryOptions}
            />
            <TactileInput
              id="res-order"
              type="number"
              min={0}
              label={bilingual("Thứ tự hiển thị", "Display order")}
              value={form.orderIndex}
              onChange={(e) => setForm({ ...form, orderIndex: Math.max(0, Number(e.target.value) || 0) })}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <TactileInput
              id="res-role-vi"
              label={bilingual("Chức vụ (tiếng Việt)", "Role (Vietnamese)")}
              value={form.authorRoleVi}
              onChange={(e) => setForm({ ...form, authorRoleVi: e.target.value })}
              maxLength={200}
            />
            <TactileInput
              id="res-role-en"
              label={bilingual("Chức vụ (tiếng Anh)", "Role (English)")}
              value={form.authorRoleEn}
              onChange={(e) => setForm({ ...form, authorRoleEn: e.target.value })}
              maxLength={200}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="res-desc-vi" className="text-xs font-semibold tracking-wide text-slate-800">
                {bilingual("Mô tả tiếng Việt", "Vietnamese description")}
              </label>
              <textarea
                id="res-desc-vi"
                rows={4}
                value={form.descriptionVi}
                onChange={(e) => setForm({ ...form, descriptionVi: e.target.value })}
                className={TEXTAREA_CLASS}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="res-desc-en" className="text-xs font-semibold tracking-wide text-slate-800">
                {bilingual("Mô tả tiếng Anh", "English description")}
              </label>
              <textarea
                id="res-desc-en"
                rows={4}
                value={form.descriptionEn}
                onChange={(e) => setForm({ ...form, descriptionEn: e.target.value })}
                className={TEXTAREA_CLASS}
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 min-h-[48px] cursor-pointer text-sm text-slate-800">
            <input
              type="checkbox"
              checked={form.isPublished}
              onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
              className="w-5 h-5 accent-primary-700"
            />
            <span>{bilingual("Hiển thị trên trang Thư Viện công khai", "Show on the public Library page")}</span>
          </label>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-amber-100">
            <AdminActionLink href="/dashboard/library">
              {bilingual("Hủy", "Cancel")}
            </AdminActionLink>
            <TactileButton type="submit" variant="primary" size="compact" disabled={saving}>
              {saving ? bilingual("Đang lưu...", "Saving...") : bilingual("Lưu Tài Liệu", "Save Resource")}
            </TactileButton>
          </div>
        </form>
      )}
    </AdminEditorLayout>
  );
}
