"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  Video,
  FileText,
  MessageCircleQuestion,
  X,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n/language-context";
import { usePopup } from "@/components/ui/popup-provider";
import { apiFetch, ApiError } from "@/lib/api/client";
import { mediaFormBody, type MediaSelection } from "@/lib/api/media";
import { formatDuration, type Course, type Lesson } from "@/lib/api/courses";
import { BentoCard } from "@/components/ui/bento-card";
import { TactileButton } from "@/components/ui/tactile-button";
import { TactileInput } from "@/components/ui/tactile-input";
import { AdminMediaField } from "@/components/admin/admin-media-field";
import { CourseAssessmentManager, CourseEnrollmentManager } from "@/components/admin/course-learning-admin";

interface LessonFormState {
  title: string;
  slug: string;
  videoUrl: MediaSelection;
  durationMinutes: number;
  scriptureReference: string;
  studyGuidePdfUrl: MediaSelection;
  discussionQuestionsText: string;
  orderIndex: number;
}

const TEXTAREA_CLASS =
  "w-full px-4 py-3 text-base sm:text-sm rounded-xl bg-white text-[#2B1200] border border-[#F2B277]/50 placeholder:text-slate-500 focus:outline-none focus:border-[#D96C00] focus:ring-2 focus:ring-[#D96C00]/20";

function toFormState(lesson: Lesson): LessonFormState {
  return {
    title: lesson.title,
    slug: lesson.slug,
    videoUrl: lesson.videoUrl,
    durationMinutes: Math.round((lesson.duration || 0) / 60),
    scriptureReference: lesson.scriptureReference ?? "",
    studyGuidePdfUrl: lesson.studyGuidePdfUrl,
    discussionQuestionsText: (lesson.discussionQuestions ?? []).join("\n"),
    orderIndex: lesson.orderIndex,
  };
}

export default function AdminCourseDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { isEn, bilingual } = useLanguage();
  const popup = usePopup();

  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyLessonId, setBusyLessonId] = useState<string | null>(null);

  // Modal tạo / sửa bài học: null = đóng, "new" = tạo mới, Lesson = đang sửa
  const [editing, setEditing] = useState<Lesson | "new" | null>(null);
  const [form, setForm] = useState<LessonFormState | null>(null);
  const [saving, setSaving] = useState(false);

  const lessonDialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = lessonDialog.current;
    if (editing && dialog && !dialog.open) dialog.showModal();
  }, [editing]);

  const fetchCourse = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<Course>(`/courses/admin/by-slug/${encodeURIComponent(slug)}`);
      setCourse(res);
    } catch (err) {
      setCourse(null);
      popup.error(
        err instanceof ApiError
          ? err.message
          : bilingual("Không thể tải khóa học.", "Unable to load course."),
      );
    } finally {
      setLoading(false);
    }
  }, [slug, bilingual, popup]);

  useEffect(() => {
    fetchCourse();
  }, [fetchCourse]);

  const lessons = course?.lessons ?? [];

  const openCreate = () => {
    const nextOrder = lessons.reduce((max, l) => Math.max(max, l.orderIndex), 0) + 1;
    setForm({
      title: "",
      slug: "",
      videoUrl: null,
      durationMinutes: 0,
      scriptureReference: "",
      studyGuidePdfUrl: null,
      discussionQuestionsText: "",
      orderIndex: nextOrder,
    });
    setEditing("new");
  };

  const openEdit = (lesson: Lesson) => {
    setForm(toFormState(lesson));
    setEditing(lesson);
  };

  const closeModal = () => {
    lessonDialog.current?.close();
    setEditing(null);
    setForm(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!course || !editing || !form || saving) return;
    setSaving(true);

    const questions = form.discussionQuestionsText
      .split("\n")
      .map((q) => q.trim())
      .filter(Boolean);

    const body = {
      title: form.title.trim(),
      ...(form.slug.trim() ? { slug: form.slug.trim() } : {}),
      duration: Math.max(0, Math.round(form.durationMinutes * 60)),
      scriptureReference: form.scriptureReference.trim() || null,
      discussionQuestions: questions.length > 0 ? questions : null,
      orderIndex: form.orderIndex,
    };
    const requestBody = mediaFormBody(body, {
      videoUrl: form.videoUrl,
      studyGuidePdfUrl: form.studyGuidePdfUrl,
    });

    try {
      if (editing === "new") {
        await apiFetch<Lesson>(`/courses/${course.id}/lessons`, { method: "POST", body: requestBody });
        popup.success(bilingual(`Đã thêm bài học "${body.title}".`, `Added lesson "${body.title}".`));
      } else {
        await apiFetch<Lesson>(`/courses/lessons/${editing.id}`, { method: "PATCH", body: requestBody });
        popup.success(bilingual(`Đã cập nhật bài học "${body.title}".`, `Updated lesson "${body.title}".`));
      }
      closeModal();
      fetchCourse();
    } catch (err) {
      popup.error(
        err instanceof ApiError
          ? err.message
          : bilingual("Không thể lưu bài học.", "Failed to save lesson."),
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (lesson: Lesson) => {
    if (
      !(await popup.confirm(
        bilingual(
          `Xóa bài học "${lesson.title}"? Tiến độ và ghi chú của tín hữu cho bài này cũng sẽ bị xóa. Không thể hoàn tác.`,
          `Delete lesson "${lesson.title}"? Member progress and notes for it will also be deleted. This cannot be undone.`,
        ),
        { destructive: true, confirmLabel: bilingual("Xóa", "Delete") },
      ))
    ) {
      return;
    }

    setBusyLessonId(lesson.id);
    try {
      await apiFetch(`/courses/lessons/${lesson.id}`, { method: "DELETE" });
      setCourse((prev) => (prev ? { ...prev, lessons: prev.lessons.filter((l) => l.id !== lesson.id) } : prev));
      popup.success(bilingual(`Đã xóa bài học "${lesson.title}".`, `Deleted lesson "${lesson.title}".`));
    } catch (err) {
      popup.error(
        err instanceof ApiError
          ? err.message
          : bilingual("Không thể xóa bài học.", "Failed to delete lesson."),
      );
    } finally {
      setBusyLessonId(null);
    }
  };

  const backLink = (
    <Link
      href="/dashboard/courses"
      className="inline-flex items-center gap-1.5 min-h-[44px] text-xs font-semibold text-primary-700 hover:text-primary-800"
    >
      <ArrowLeft className="w-4 h-4" />
      <span>{bilingual("Quay lại danh mục khóa học", "Back to course catalog")}</span>
    </Link>
  );

  if (loading && !course) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-6 w-48 bg-amber-100/70 rounded-lg" />
        <div className="h-32 bg-amber-100/70 rounded-2xl" />
        <div className="h-64 bg-amber-100/70 rounded-2xl" />
      </div>
    );
  }

  if (!course) {
    return backLink;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {backLink}

      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <h1 className="font-scripture text-2xl font-bold text-slate-900 sm:text-3xl">{course.title}</h1>
        <TactileButton type="button" variant="primary" size="compact" onClick={openCreate} className="shrink-0">
          <Plus className="w-4 h-4 mr-1.5" />
          <span>{bilingual("Thêm Bài Học", "New Lesson")}</span>
        </TactileButton>
      </div>
      {/* Lessons Table */}
      <BentoCard
        title={bilingual("Danh Sách Bài Học", "Lesson Curriculum")}
        subtitle={bilingual("Sắp xếp theo thứ tự hiển thị", "Sorted by display order")}
        badge={
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
            {lessons.length} {bilingual("bài", "lessons")}
          </span>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-amber-200 text-[11px] uppercase tracking-wider text-slate-500 font-serif bg-[#FCFBF8]">
                <th className="py-3 px-3 w-12">#</th>
                <th className="py-3 px-3">{bilingual("Bài Học", "Lesson")}</th>
                <th className="py-3 px-3">{bilingual("Kinh Thánh", "Scripture")}</th>
                <th className="py-3 px-3">{bilingual("Thời Lượng", "Duration")}</th>
                <th className="py-3 px-3">{bilingual("Tài Nguyên", "Resources")}</th>
                <th className="py-3 px-3 text-right">{bilingual("Thao Tác", "Actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-amber-100">
              {lessons.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    {bilingual(
                      "Khóa học chưa có bài học nào. Bấm \"Thêm Bài Học\" để bắt đầu.",
                      "This course has no lessons yet. Click \"New Lesson\" to start.",
                    )}
                  </td>
                </tr>
              ) : (
                lessons.map((l) => (
                  <tr key={l.id} className="hover:bg-amber-50/40 transition-colors">
                    <td className="py-3.5 px-3 font-serif font-bold text-amber-800">{l.orderIndex}</td>
                    <td className="py-3.5 px-3">
                      <div className="font-semibold text-slate-900">{l.title}</div>
                      <div className="text-[11px] text-slate-500">/{l.slug}</div>
                    </td>
                    <td className="py-3.5 px-3 text-slate-700">{l.scriptureReference || "—"}</td>
                    <td className="py-3.5 px-3 text-slate-700">{formatDuration(l.duration, isEn)}</td>
                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-3 text-slate-600">
                        {l.videoUrl ? (
                          <a
                            href={l.videoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={bilingual("Mở video", "Open video")}
                            className="inline-flex items-center gap-1 hover:text-primary-700"
                          >
                            <Video className="w-4 h-4" />
                          </a>
                        ) : (
                          <Video className="w-4 h-4 text-slate-300" aria-label={bilingual("Chưa có video", "No video")} />
                        )}
                        {l.studyGuidePdfUrl ? (
                          <a
                            href={l.studyGuidePdfUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={bilingual("Mở tài liệu PDF", "Open study guide")}
                            className="inline-flex items-center gap-1 hover:text-primary-700"
                          >
                            <FileText className="w-4 h-4" />
                          </a>
                        ) : (
                          <FileText className="w-4 h-4 text-slate-300" aria-label={bilingual("Chưa có PDF", "No PDF")} />
                        )}
                        <span
                          className="inline-flex items-center gap-1"
                          title={bilingual("Câu hỏi thảo luận", "Discussion questions")}
                        >
                          <MessageCircleQuestion className="w-4 h-4" />
                          <span>{l.discussionQuestions?.length ?? 0}</span>
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <TactileButton
                          type="button"
                          variant="secondary"
                          size="icon"
                          disabled={busyLessonId === l.id}
                          onClick={() => openEdit(l)}
                          title={bilingual("Sửa", "Edit")}
                          aria-label={bilingual("Sửa", "Edit")}
                        >
                          <Pencil aria-hidden="true" className="w-3.5 h-3.5 text-indigo-700" />
                        </TactileButton>
                        <TactileButton
                          type="button"
                          variant="danger-outline"
                          size="icon"
                          disabled={busyLessonId === l.id}
                          onClick={() => handleDelete(l)}
                          title={bilingual("Xóa", "Delete")}
                          aria-label={bilingual("Xóa", "Delete")}
                        >
                          <Trash2 aria-hidden="true" className="w-3.5 h-3.5" />
                        </TactileButton>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </BentoCard>

      <CourseAssessmentManager courseId={course.id} lessons={lessons} />
      <CourseEnrollmentManager courseId={course.id} />

      {editing && form && (
        <dialog
          ref={lessonDialog}
          aria-labelledby="lesson-editor-title"
          onCancel={(event) => {
            event.preventDefault();
            if (!saving) closeModal();
          }}
          className="fixed inset-0 m-auto max-h-none w-[calc(100%_-_1rem)] max-w-5xl overflow-hidden rounded-2xl bg-white shadow-2xl backdrop:bg-slate-950/50 sm:w-[calc(100%_-_2rem)]"
        >
          <form onSubmit={handleSubmit} className="flex max-h-[calc(100dvh_-_1rem)] flex-col sm:max-h-[calc(100dvh_-_2rem)]">
            <header className="flex shrink-0 items-center justify-between gap-3 border-b border-amber-100 px-4 py-2 sm:px-6">
              <div className="flex items-center gap-2">
                <Video aria-hidden="true" className="size-5 shrink-0 text-amber-800" />
                <h2 id="lesson-editor-title" className="font-scripture text-lg font-bold text-slate-900">
                  {editing === "new"
                    ? bilingual("Thêm Bài Học Mới", "New Lesson")
                    : bilingual("Chỉnh Sửa Bài Học", "Edit Lesson")}
                </h2>
              </div>
              <TactileButton
                type="button"
                variant="secondary"
                size="icon"
                onClick={closeModal}
                disabled={saving}
                aria-label={bilingual("Đóng", "Close")}
              >
                <X aria-hidden="true" className="size-5" />
              </TactileButton>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">

              <div className="grid gap-4 md:grid-cols-2 md:gap-6">
                <div className="min-w-0 space-y-3">
                  <TactileInput
                    id="lesson-title"
                    inputSize="compact"
                    label={bilingual("Tiêu đề bài học *", "Lesson title *")}
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    required
                  />

                  <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] sm:items-end">
                    <TactileInput
                      id="lesson-slug"
                      inputSize="compact"
                      label={bilingual("Đường dẫn (slug)", "URL slug")}
                      hint={bilingual("Để trống để tự tạo", "Blank = auto")}
                      value={form.slug}
                      onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    />
                    <TactileInput
                      id="lesson-order"
                      inputSize="compact"
                      type="number"
                      min={0}
                      label={bilingual("Thứ tự", "Order")}
                      value={form.orderIndex}
                      onChange={(e) => setForm({ ...form, orderIndex: Math.max(0, Number(e.target.value) || 0) })}
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] sm:items-end">
                    <TactileInput
                      id="lesson-scripture"
                      inputSize="compact"
                      label={bilingual("Phân đoạn Kinh Thánh", "Scripture reference")}
                      placeholder={bilingual("VD: Giăng 15:1-8", "e.g. John 15:1-8")}
                      value={form.scriptureReference}
                      onChange={(e) => setForm({ ...form, scriptureReference: e.target.value })}
                    />
                    <TactileInput
                      id="lesson-duration"
                      inputSize="compact"
                      type="number"
                      min={0}
                      label={bilingual("Thời lượng (phút)", "Duration (min)")}
                      value={form.durationMinutes}
                      onChange={(e) => setForm({ ...form, durationMinutes: Math.max(0, Number(e.target.value) || 0) })}
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="lesson-questions"
                      className="flex flex-wrap items-center justify-between gap-x-2 text-xs font-semibold tracking-wide text-slate-800"
                    >
                      <span>{bilingual("Câu hỏi thảo luận nhóm", "Discussion questions")}</span>
                      <span className="font-normal text-slate-500">
                        {bilingual("Mỗi dòng một câu hỏi", "One question per line")}
                      </span>
                    </label>
                    <textarea
                      id="lesson-questions"
                      rows={3}
                      value={form.discussionQuestionsText}
                      onChange={(e) => setForm({ ...form, discussionQuestionsText: e.target.value })}
                      className={TEXTAREA_CLASS}
                    />
                  </div>
                </div>

                <div className="min-w-0 space-y-4 border-t border-amber-100 pt-4 md:border-t-0 md:border-l md:pt-0 md:pl-6">
                  <AdminMediaField
                    id="lesson-video"
                    kind="video"
                    label="Video"
                    value={form.videoUrl}
                    onChange={(value) => setForm({ ...form, videoUrl: value })}
                  />
                  <AdminMediaField
                    id="lesson-pdf"
                    kind="pdf"
                    label={bilingual("Tài liệu học tập PDF", "Study guide PDF")}
                    value={form.studyGuidePdfUrl}
                    onChange={(value) => setForm({ ...form, studyGuidePdfUrl: value })}
                  />
                </div>
              </div>
            </div>

            <footer className="flex shrink-0 items-center justify-end gap-2 border-t border-amber-100 px-4 py-3 sm:px-6">
              <TactileButton type="button" variant="secondary" size="compact" onClick={closeModal} disabled={saving}>
                {bilingual("Hủy", "Cancel")}
              </TactileButton>
              <TactileButton type="submit" variant="primary" size="compact" disabled={saving}>
                {saving ? bilingual("Đang lưu...", "Saving...") : bilingual("Lưu Bài Học", "Save Lesson")}
              </TactileButton>
            </footer>
          </form>
        </dialog>
      )}
    </div>
  );
}
