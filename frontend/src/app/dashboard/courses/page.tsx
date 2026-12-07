"use client";

import React, { useCallback, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  ListOrdered,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n/language-context";
import { usePopup } from "@/components/ui/popup-provider";
import { apiFetch, ApiError } from "@/lib/api/client";
import { useRefreshableRequest } from "@/lib/api/use-refreshable-request";
import { useDebouncedSearch } from "@/lib/use-debounced-search";
import {
  COURSE_CATEGORY_LABELS,
  COURSE_LANGUAGE_LABELS,
  formatDuration,
  type Course,
  type CourseCategory,
  type CourseLanguage,
  type CourseListItem,
} from "@/lib/api/courses";
import { BentoCard } from "@/components/ui/bento-card";
import { TactileButton } from "@/components/ui/tactile-button";
import { AdminActionLink } from "@/components/admin/admin-action-link";
import { TactileSelect } from "@/components/ui/tactile-select";
import { AdminFilterBar } from "@/components/admin/admin-filter-bar";
import { PaginationBar, type PaginatedResponse } from "@/components/admin/pagination-bar";
import { ExcelActionsBar } from "@/components/admin/excel-actions-bar";

export default function AdminCoursesPage() {
  const { isEn, bilingual } = useLanguage();
  const popup = usePopup();

  const [courses, setCourses] = useState<CourseListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [totalPages, setTotalPages] = useState(1);

  const { input: searchInput, query: search, update: updateSearch } = useDebouncedSearch(() => setPage(1));
  const [categoryFilter, setCategoryFilter] = useState("");
  const [languageFilter, setLanguageFilter] = useState("");

  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Modal tạo / sửa khóa học: null = đóng, "new" = tạo mới, Course = đang sửa

  const label = (entry: { vi: string; en: string }) => (isEn ? entry.en : entry.vi);

  const categoryOptions = (Object.keys(COURSE_CATEGORY_LABELS) as CourseCategory[]).map((value) => ({
    value,
    label: label(COURSE_CATEGORY_LABELS[value]),
  }));
  const languageOptions = (Object.keys(COURSE_LANGUAGE_LABELS) as CourseLanguage[]).map((value) => ({
    value,
    label: label(COURSE_LANGUAGE_LABELS[value]),
  }));

  const buildQueryString = useCallback(
    (includePaging: boolean) => {
      const params = new URLSearchParams();
      if (includePaging) {
        params.set("page", String(page));
        params.set("limit", String(limit));
      }
      if (search) params.set("search", search);
      if (categoryFilter) params.set("category", categoryFilter);
      if (languageFilter) params.set("language", languageFilter);
      return params.toString();
    },
    [page, limit, search, categoryFilter, languageFilter],
  );

  const fetchCourses = useCallback(async (signal: AbortSignal) => {
    setLoading(true);
    try {
      const res = await apiFetch<PaginatedResponse<CourseListItem>>(`/courses/admin/list?${buildQueryString(true)}`, { signal });
      if (signal.aborted) return;
      setCourses(res.items);
      setTotal(res.total);
      setTotalPages(res.totalPages);
    } catch (err) {
      if (signal.aborted) return;
      popup.error(
        err instanceof ApiError
          ? err.message
          : bilingual("Không thể tải danh sách khóa học.", "Unable to load courses."),
      );
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [buildQueryString, bilingual, popup]);

  const refreshCourses = useRefreshableRequest(fetchCourses);

  const handleTogglePublish = async (course: CourseListItem) => {
    setUpdatingId(course.id);
    try {
      const updated = await apiFetch<Course>(`/courses/${course.id}`, {
        method: "PATCH",
        body: { isPublished: !course.isPublished },
      });
      setCourses((prev) =>
        prev.map((c) => (c.id === course.id ? { ...c, isPublished: updated.isPublished } : c)),
      );
      popup.success(
        updated.isPublished
          ? bilingual(`Đã xuất bản "${course.title}".`, `Published "${course.title}".`)
          : bilingual(`Đã ẩn "${course.title}" khỏi tín hữu.`, `Hid "${course.title}" from members.`),
      );
    } catch (err) {
      popup.error(
        err instanceof ApiError
          ? err.message
          : bilingual("Không thể đổi trạng thái xuất bản.", "Failed to change publish status."),
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (course: CourseListItem) => {
    if (
      !(await popup.confirm(
        bilingual(
          `Xóa khóa học "${course.title}"? Toàn bộ ${course.lessonsCount} bài học và tiến độ học của tín hữu cũng sẽ bị xóa. Không thể hoàn tác.`,
          `Delete "${course.title}"? All ${course.lessonsCount} lessons and member progress will also be deleted. This cannot be undone.`,
        ),
        { destructive: true, confirmLabel: bilingual("Xóa", "Delete") },
      ))
    ) {
      return;
    }

    setUpdatingId(course.id);
    try {
      await apiFetch(`/courses/${course.id}`, { method: "DELETE" });
      popup.success(bilingual(`Đã xóa khóa học "${course.title}".`, `Deleted "${course.title}".`));
      refreshCourses();
    } catch (err) {
      popup.error(
        err instanceof ApiError
          ? err.message
          : bilingual("Không thể xóa khóa học.", "Failed to delete course."),
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const exportQuery = buildQueryString(false);
  const exportPath = exportQuery ? `/courses/export/excel?${exportQuery}` : "/courses/export/excel";

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex lg:justify-end">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <ExcelActionsBar
            exportPath={exportPath}
            exportFilename="sam-courses-catalog.xlsx"
            templatePath="/courses/import/template"
            templateFilename="sam-courses-import-template.xlsx"
            importPath="/courses/import/excel"
            importTitleVi="Import Danh Mục Khóa Học Từ Excel"
            importTitleEn="Import Courses From Excel"
            onImportSuccess={() => {
              setPage(1);
              refreshCourses();
            }}
          />
          <AdminActionLink variant="primary" href="/dashboard/courses/manage/create">
            <Plus className="w-4 h-4" />
            <span>{bilingual("Thêm Khóa Học", "New Course")}</span>
          </AdminActionLink>
        </div>
      </div>


      <AdminFilterBar
        search={{
          label: bilingual("Tìm kiếm khóa học", "Search courses"),
          placeholder: bilingual("Tiêu đề, giảng viên hoặc mô tả...", "Title, instructor or description..."),
          value: searchInput,
          onChange: updateSearch,
        }}
        loading={loading}
        onRefresh={refreshCourses}
      >
        <TactileSelect
          selectSize="compact"
          label={bilingual("Chuyên mục", "Category")}
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
          options={[{ value: "", label: bilingual("Tất cả chuyên mục", "All categories") }, ...categoryOptions]}
        />

        <TactileSelect
          selectSize="compact"
          label={bilingual("Ngôn ngữ", "Language")}
          value={languageFilter}
          onChange={(e) => {
            setLanguageFilter(e.target.value);
            setPage(1);
          }}
          options={[{ value: "", label: bilingual("Tất cả", "All") }, ...languageOptions]}
        />
      </AdminFilterBar>

      {/* Courses Table */}
      <BentoCard
        title={bilingual("Danh Mục Khóa Học", "Course Catalog")}
        badge={
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
            {total} {bilingual("khóa học", "courses")}
          </span>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-amber-200 text-[11px] uppercase tracking-wider text-slate-500 font-serif bg-[#FCFBF8]">
                <th className="py-3 px-3">{bilingual("Khóa Học", "Course")}</th>
                <th className="py-3 px-3">{bilingual("Chuyên Mục", "Category")}</th>
                <th className="py-3 px-3">{bilingual("Ngôn Ngữ", "Language")}</th>
                <th className="py-3 px-3">{bilingual("Bài Học", "Lessons")}</th>
                <th className="py-3 px-3">{bilingual("Trạng Thái", "Status")}</th>
                <th className="py-3 px-3 text-right">{bilingual("Thao Tác", "Actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-amber-100">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="py-2.5 px-3" colSpan={6}>
                      <div className="h-5 bg-amber-100/70 rounded-lg w-full" />
                    </td>
                  </tr>
                ))
              ) : courses.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    {bilingual("Chưa có khóa học nào khớp bộ lọc.", "No courses found.")}
                  </td>
                </tr>
              ) : (
                courses.map((c) => (
                  <tr key={c.id} className="hover:bg-amber-50/40 transition-colors">
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2.5">
                        {c.thumbnailUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={c.thumbnailUrl}
                            alt=""
                            className="w-12 h-9 rounded-lg object-cover border border-amber-200 shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-9 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
                            <BookOpen className="w-4 h-4 text-amber-700" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 truncate max-w-[280px]">{c.title}</div>
                          <div className="text-[11px] text-slate-500 truncate max-w-[280px]">
                            /{c.slug} • {c.instructorName}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-700">{label(COURSE_CATEGORY_LABELS[c.category])}</td>
                    <td className="py-2.5 px-3 text-slate-700">{label(COURSE_LANGUAGE_LABELS[c.language])}</td>
                    <td className="py-2.5 px-3 text-slate-700">
                      <div className="font-semibold">{c.lessonsCount}</div>
                      <div className="text-[11px] text-slate-500">{formatDuration(c.totalDuration, isEn)}</div>
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                          c.isPublished
                            ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                            : "bg-slate-100 text-slate-700 border-slate-300"
                        }`}
                      >
                        {c.isPublished ? bilingual("Đã xuất bản", "Published") : bilingual("Bản nháp", "Draft")}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                        <Link
                          href={`/dashboard/courses/${c.slug}`}
                          className="inline-flex min-h-12 items-center rounded-lg border border-amber-200/90 bg-white px-2.5 text-xs font-semibold text-slate-900 hover:bg-primary-50 focus-visible:ring-2 focus-visible:ring-primary-500/40 md:pointer-fine:min-h-9"
                        >
                          <ListOrdered className="w-3.5 h-3.5 mr-1 text-primary-700" />
                          <span>{bilingual("Bài học", "Lessons")}</span>
                        </Link>
                        <AdminActionLink
                          href={"/dashboard/courses/" + encodeURIComponent(c.slug) + "/edit"}
                          iconOnly
                          disabled={updatingId === c.id}
                          title={bilingual("Sửa", "Edit")}
                          aria-label={bilingual("Sửa", "Edit")}
                        >
                          <Pencil aria-hidden="true" className="w-3.5 h-3.5 text-indigo-700" />
                        </AdminActionLink>
                        <TactileButton
                          type="button"
                          variant="secondary"
                          size="icon"
                          disabled={updatingId === c.id}
                          onClick={() => handleTogglePublish(c)}
                          title={c.isPublished ? bilingual("Ẩn", "Unpublish") : bilingual("Xuất bản", "Publish")}
                          aria-label={c.isPublished ? bilingual("Ẩn", "Unpublish") : bilingual("Xuất bản", "Publish")}
                        >
                          {c.isPublished ? (
                            <EyeOff aria-hidden="true" className="w-3.5 h-3.5 text-slate-600" />
                          ) : (
                            <Eye aria-hidden="true" className="w-3.5 h-3.5 text-emerald-700" />
                          )}
                        </TactileButton>
                        <TactileButton
                          type="button"
                          variant="danger-outline"
                          size="icon"
                          disabled={updatingId === c.id}
                          onClick={() => handleDelete(c)}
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

        <PaginationBar
          page={page}
          limit={limit}
          total={total}
          totalPages={totalPages}
          onPageChange={setPage}
          onLimitChange={(nextLimit) => {
            setLimit(nextLimit);
            setPage(1);
          }}
        />
      </BentoCard>
    </div>
  );
}
