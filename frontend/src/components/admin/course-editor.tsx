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
  COURSE_CATEGORY_LABELS,
  COURSE_LANGUAGE_LABELS,
  type Course,
  type CourseCategory,
  type CourseLanguage,
} from "@/lib/api/courses";

interface CourseFormState {
  title: string;
  slug: string;
  description: string;
  thumbnailUrl: MediaSelection;
  category: CourseCategory;
  language: CourseLanguage;
  instructorName: string;
  isPublished: boolean;
  orderIndex: number;
}

const EMPTY_FORM: CourseFormState = {
  title: "",
  slug: "",
  description: "",
  thumbnailUrl: null,
  category: "discipleship",
  language: "vi",
  instructorName: "Mục Sư Quản Nhiệm",
  isPublished: true,
  orderIndex: 0,
};

function toFormState(course: Course): CourseFormState {
  return {
    title: course.title,
    slug: course.slug,
    description: course.description ?? "",
    thumbnailUrl: course.thumbnailUrl,
    category: course.category,
    language: course.language,
    instructorName: course.instructorName,
    isPublished: course.isPublished,
    orderIndex: course.orderIndex,
  };
}

export function CourseEditor({ slug }: { slug?: string }) {
  const router = useRouter();
  const { bilingual, isEn } = useLanguage();
  const popup = usePopup();
  const [course, setCourse] = useState<Course | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(Boolean(slug));
  const [saving, setSaving] = useState(false);
  const showLoadError = useEffectEvent((error: unknown) => {
    popup.error(error instanceof ApiError ? error.message : bilingual("Không thể tải khóa học.", "Unable to load course."));
  });

  const categoryOptions = (Object.keys(COURSE_CATEGORY_LABELS) as CourseCategory[]).map((value) => ({
    value, label: isEn ? COURSE_CATEGORY_LABELS[value].en : COURSE_CATEGORY_LABELS[value].vi,
  }));
  const languageOptions = (Object.keys(COURSE_LANGUAGE_LABELS) as CourseLanguage[]).map((value) => ({
    value, label: isEn ? COURSE_LANGUAGE_LABELS[value].en : COURSE_LANGUAGE_LABELS[value].vi,
  }));

  useEffect(() => {
    if (!slug) return;
    const controller = new AbortController();
    apiFetch<Course>(`/courses/admin/by-slug/${encodeURIComponent(slug)}`, { signal: controller.signal })
      .then((record) => {
        if (controller.signal.aborted) return;
        setCourse(record);
        setForm(toFormState(record));
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) showLoadError(error);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [slug]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving || (slug && !course)) return;
    setSaving(true);
    const body = mediaFormBody(
      {
        title: form.title.trim(),
        ...(form.slug.trim() ? { slug: form.slug.trim() } : {}),
        description: form.description.trim() || null,
        category: form.category,
        language: form.language,
        instructorName: form.instructorName.trim() || EMPTY_FORM.instructorName,
        isPublished: form.isPublished,
        orderIndex: form.orderIndex,
      },
      { thumbnailUrl: form.thumbnailUrl },
    );
    try {
      const saved = await apiFetch<Course>(course ? "/courses/" + course.id : "/courses", {
        method: course ? "PATCH" : "POST",
        body,
      });
      popup.success(bilingual("Đã lưu khóa học.", "Course saved."));
      router.replace("/dashboard/courses/" + encodeURIComponent(saved.slug));
    } catch (error) {
      popup.error(error instanceof ApiError ? error.message : bilingual("Không thể lưu khóa học.", "Failed to save course."));
      setSaving(false);
    }
  };

  return (
    <AdminEditorLayout
      title={slug ? bilingual("Chỉnh sửa khóa học", "Edit course") : bilingual("Thêm khóa học", "New course")}
      backHref="/dashboard/courses"
      backLabel={bilingual("Quay lại danh mục khóa học", "Back to courses")}
    >
      {loading ? (
        <p role="status" className="text-sm text-slate-600">{bilingual("Đang tải khóa học…", "Loading course…")}</p>
      ) : (!slug || course) && (
        <form onSubmit={handleSubmit} className="space-y-5">
          <TactileInput
            id="course-title"
            label={bilingual("Tiêu đề khóa học *", "Course title *")}
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
          />

          <AdminMediaField
            id="course-thumbnail"
            label={bilingual("Ảnh bìa", "Cover image")}
            kind="image"
            value={form.thumbnailUrl}
            onChange={(value) => setForm({ ...form, thumbnailUrl: value })}
          />

          <TactileInput
            id="course-slug"
            label={bilingual("Đường dẫn (slug)", "URL slug")}
            hint={bilingual("Để trống để tự tạo từ tiêu đề", "Leave blank to generate from title")}
            value={form.slug}
            onChange={(e) => setForm({ ...form, slug: e.target.value })}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <TactileSelect
              label={bilingual("Chuyên mục", "Category")}
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value as CourseCategory })}
              options={categoryOptions}
            />
            <TactileSelect
              label={bilingual("Ngôn ngữ", "Language")}
              value={form.language}
              onChange={(e) => setForm({ ...form, language: e.target.value as CourseLanguage })}
              options={languageOptions}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <TactileInput
                id="course-instructor"
                label={bilingual("Giảng viên", "Instructor")}
                value={form.instructorName}
                onChange={(e) => setForm({ ...form, instructorName: e.target.value })}
              />
            </div>
            <TactileInput
              id="course-order"
              type="number"
              min={0}
              label={bilingual("Thứ tự hiển thị", "Display order")}
              value={form.orderIndex}
              onChange={(e) => setForm({ ...form, orderIndex: Math.max(0, Number(e.target.value) || 0) })}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="course-description" className="text-xs font-semibold tracking-wide text-slate-800">
              {bilingual("Mô tả", "Description")}
            </label>
            <textarea
              id="course-description"
              rows={4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-4 py-3 text-base sm:text-sm rounded-xl bg-white text-[#2B1200] border border-[#F2B277]/50 placeholder:text-slate-500 focus:outline-none focus:border-[#D96C00] focus:ring-2 focus:ring-[#D96C00]/20"
            />
          </div>

          <label className="flex items-center gap-2.5 min-h-[48px] cursor-pointer text-sm text-slate-800">
            <input
              type="checkbox"
              checked={form.isPublished}
              onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
              className="w-5 h-5 accent-primary-700"
            />
            <span>{bilingual("Xuất bản cho tín hữu xem", "Publish to members")}</span>
          </label>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-amber-100">
            <AdminActionLink href="/dashboard/courses">
              {bilingual("Hủy", "Cancel")}
            </AdminActionLink>
            <TactileButton type="submit" variant="primary" size="compact" disabled={saving}>
              {saving ? bilingual("Đang lưu...", "Saving...") : bilingual("Lưu Khóa Học", "Save Course")}
            </TactileButton>
          </div>
        </form>
      )}
    </AdminEditorLayout>
  );
}
