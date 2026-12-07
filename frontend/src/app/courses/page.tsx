"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, Clock, Languages, Search, X } from "lucide-react";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { PaginationBar } from "@/components/admin/pagination-bar";
import { TactileInput } from "@/components/ui/tactile-input";
import { TactileSelect } from "@/components/ui/tactile-select";
import { courseHref, COURSE_CATEGORY_LABELS, COURSE_LANGUAGE_LABELS, formatDuration, type CourseCategory, type CourseListItem } from "@/lib/api/courses";
import { usePublicList } from "@/lib/api/use-public-list";
import { useDebouncedSearch } from "@/lib/use-debounced-search";
import { useCourseProgress } from "./course-progress";
import { CourseProgressMeter } from "./course-progress-meter";
import { useLanguage } from "@/lib/i18n/language-context";

const courseGrid = "grid auto-rows-fr items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6";
const filterControl = "border-[#9b826c]! shadow-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary-700";
const categoryCover: Record<CourseCategory, string> = {
  discipleship: "/ministry/devotional-bible.jpg",
  theology: "/ministry/biblical-teaching.jpg",
  sunday_school: "/ministry/bible-study-pews.jpg",
  sermon_archive: "/ministry/worship-light.jpg",
  leadership: "/ministry/practical-training.jpg",
  marriage_family: "/ministry/small-group-hands.jpg",
  youth: "/ministry/outreach.jpg",
};

function CourseCover({ thumbnail, category }: { thumbnail: string | null; category: CourseCategory }) {
  const [failedThumbnail, setFailedThumbnail] = useState<string>();
  const fallback = categoryCover[category] ?? categoryCover.discipleship;
  const source = thumbnail && failedThumbnail !== thumbnail ? thumbnail : fallback;

  return (
    <>
      <BookOpen aria-hidden="true" className="size-10" />
      <Image
        key={source}
        src={source}
        alt=""
        fill
        sizes="(min-width: 1280px) 390px, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
        className="object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[1.035]"
        onError={(event) => {
          if (source === fallback) event.currentTarget.hidden = true;
          else setFailedThumbnail(source);
        }}
      />
    </>
  );
}

export default function CoursesPage() {
  const { bilingual, isEn } = useLanguage();
  const { completed } = useCourseProgress();
  const [page, setPage] = useState(1);
  const { input: searchInput, query: search, update: updateSearch, clear: clearSearch } =
    useDebouncedSearch(() => setPage(1));
  const [category, setCategory] = useState("");
  const [language, setLanguage] = useState("");
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  const resultsAreFiltered = Boolean(search || category || language);
  const hasFilters = resultsAreFiltered || Boolean(searchInput.trim());
  const params = new URLSearchParams({ page: String(page), limit: "12" });
  if (search) params.set("search", search);
  if (category) params.set("category", category);
  if (language) params.set("language", language);
  const { data, loading, error, retry } = usePublicList<CourseListItem>(`/courses?${params}`);
  const number = new Intl.NumberFormat(isEn ? "en" : "vi");

  function resetFilters() {
    clearSearch();
    setCategory("");
    setLanguage("");
    setPage(1);
  }

  function changePage(nextPage: number) {
    if (nextPage === page) return;
    setPage(nextPage);
    resultsHeading.current?.focus({ preventScroll: true });
    resultsHeading.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-2 pb-16 sm:px-8 sm:pt-3">
      <Breadcrumb items={[{ label: bilingual("Khóa học", "Courses") }]} className="[&_a]:inline-flex [&_a]:min-h-12 [&_a]:items-center" />

      <section aria-labelledby="course-results-title" className="mt-2 sm:mt-4">
        <div role="search" aria-label={bilingual("Tìm và lọc khóa học", "Find and filter courses")} className="grid grid-cols-2 gap-3 sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)] sm:gap-4">
          <div className="relative col-span-2 min-w-0 sm:col-span-1">
            <Search aria-hidden="true" className="pointer-events-none absolute bottom-3.5 left-3.5 size-5 text-primary-800" />
            <TactileInput
              id="course-search"
              type="search"
              label={bilingual("Tìm khóa học", "Search courses")}
              placeholder={bilingual("Tên khóa học hoặc giảng viên", "Course or instructor name")}
              value={searchInput}
              className={`${filterControl} pl-11`}
              onChange={(event) => updateSearch(event.target.value)}
            />
          </div>
          <TactileSelect
            id="course-category"
            label={bilingual("Chuyên mục", "Category")}
            mode="native"
            containerClassName="min-w-0"
            className={`${filterControl} truncate max-sm:pl-2.5 max-sm:pr-7`}
            value={category}
            onValueChange={(value) => { setCategory(value); setPage(1); }}
          >
            <option value="">{bilingual("Tất cả chuyên mục", "All categories")}</option>
            {Object.entries(COURSE_CATEGORY_LABELS).map(([value, label]) => <option key={value} value={value}>{bilingual(label.vi, label.en)}</option>)}
          </TactileSelect>
          <TactileSelect
            id="course-language"
            label={bilingual("Ngôn ngữ", "Language")}
            mode="native"
            containerClassName="min-w-0"
            className={`${filterControl} truncate max-sm:pl-2.5 max-sm:pr-7`}
            value={language}
            onValueChange={(value) => { setLanguage(value); setPage(1); }}
          >
            <option value="">{bilingual("Tất cả ngôn ngữ", "All languages")}</option>
            {Object.entries(COURSE_LANGUAGE_LABELS).map(([value, label]) => <option key={value} value={value}>{bilingual(label.vi, label.en)}</option>)}
          </TactileSelect>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-5 gap-y-1 border-b border-[#dfd5c9] pb-2 sm:mt-8">
          <h1 ref={resultsHeading} id="course-results-title" tabIndex={-1} className="scroll-mt-24 py-1 text-2xl font-bold leading-tight tracking-[-0.02em] text-primary-950 focus:outline-none sm:text-3xl">
            {resultsAreFiltered ? bilingual("Kết quả tìm kiếm", "Search results") : bilingual("Danh mục khóa học", "Course catalog")}
          </h1>
          <div className="flex min-h-12 flex-wrap items-center gap-x-4">
            <p role="status" className="text-sm font-medium tabular-nums text-slate-700">
              {loading
                ? bilingual("Đang tải…", "Loading…")
                : data && bilingual(`${number.format(data.total)} khóa học`, `${number.format(data.total)} ${data.total === 1 ? "course" : "courses"}`)}
            </p>
            {hasFilters && (
              <button type="button" onClick={resetFilters} className="inline-flex min-h-12 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-primary-800 hover:bg-primary-100 focus-visible:outline-2 focus-visible:outline-primary-700">
                <X aria-hidden="true" className="size-4 shrink-0" />
                {bilingual("Xóa bộ lọc", "Clear filters")}
              </button>
            )}
          </div>
        </div>

        <div aria-busy={loading} className="mt-4 sm:mt-5">
          {loading && (
            <div aria-hidden="true" className={courseGrid}>
              {[1, 2, 3].map((key) => (
                <div key={key} className="overflow-hidden rounded-2xl border border-[#dfd5c9] bg-white motion-safe:animate-pulse">
                  <div className="aspect-[2/1] bg-[#eee5d9]" />
                  <div className="space-y-4 p-4 sm:p-5">
                    <div className="h-6 w-4/5 rounded bg-[#eee5d9]" />
                    <div className="h-4 w-1/2 rounded bg-[#eee5d9]" />
                    <div className="h-9 rounded bg-[#f4eee6]" />
                    <div className="h-12 rounded bg-[#f4eee6]" />
                  </div>
                </div>
              ))}
            </div>
          )}
          {error && (
            <div role="alert" className="rounded-2xl border border-[#dfd5c9] bg-white p-5 text-sm">
              <p>{bilingual("Không thể tải danh sách khóa học.", "Unable to load courses.")}</p>
              <button type="button" onClick={retry} className="min-h-12 cursor-pointer font-semibold text-primary-800 hover:underline">
                {bilingual("Thử lại", "Try again")}
              </button>
            </div>
          )}
          {data?.items.length === 0 && (
            <div className="rounded-2xl border border-[#dfd5c9] bg-white p-6 sm:p-8">
              <h2 className="text-2xl font-bold text-primary-950">
                {resultsAreFiltered ? bilingual("Không tìm thấy khóa học phù hợp", "No courses match these filters") : bilingual("Chưa có khóa học được xuất bản", "No courses have been published yet")}
              </h2>
              {resultsAreFiltered ? (
                <p className="mt-2 text-sm text-slate-700">{bilingual("Thử đổi từ khóa hoặc chọn bộ lọc khác.", "Try a different search term or change the filters.")}</p>
              ) : (
                <Link href="/contact" className="mt-2 inline-flex min-h-12 items-center font-semibold text-primary-800 hover:underline">
                  {bilingual("Liên hệ S.A.M.", "Contact S.A.M.")}
                </Link>
              )}
            </div>
          )}
          {data && data.items.length > 0 && (
            <ul className={courseGrid}>
              {data.items.map((course) => {
                const topic = COURSE_CATEGORY_LABELS[course.category];
                const locale = COURSE_LANGUAGE_LABELS[course.language];
                const learned = course.lessons.filter((lesson) => completed.has(lesson.id)).length;
                const nextLesson = learned > 0 ? course.lessons.find((lesson) => !completed.has(lesson.id)) : undefined;
                const href = courseHref(course.slug, nextLesson?.id);
                const countLabel = bilingual(`${course.lessonsCount} bài`, `${course.lessonsCount} ${course.lessonsCount === 1 ? "lesson" : "lessons"}`);
                const titleId = `course-title-${course.id}`;
                const actionId = `course-action-${course.id}`;

                return (
                  <li key={course.id} className="flex min-w-0 flex-col rounded-2xl border border-[#dfd5c9] bg-white">
                    <Link href={href} aria-labelledby={`${actionId} ${titleId}`} className="group flex flex-1 flex-col rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700">
                      <div className="relative flex aspect-[2/1] items-center justify-center overflow-hidden rounded-t-[15px] bg-[#eee5d9] text-primary-800">
                        <CourseCover thumbnail={course.thumbnailUrl} category={course.category} />
                        {topic && (
                          <span className="absolute top-3 left-3 max-w-[calc(100%-1.5rem)] rounded-md bg-[#fff9ef] px-2.5 py-1.5 text-xs font-semibold text-primary-950">
                            {bilingual(topic.vi, topic.en)}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-1 flex-col px-4 pt-4 sm:px-5 sm:pt-5">
                        <h2 id={titleId} className="wrap-break-word text-xl font-bold leading-snug text-primary-950 sm:min-h-[2lh] sm:text-[1.375rem]">{course.title}</h2>
                        <p className="mt-1.5 wrap-break-word text-sm text-slate-700">{course.instructorName}</p>
                        {course.description && <p className="mt-3 line-clamp-2 wrap-break-word text-sm leading-relaxed text-slate-700">{course.description}</p>}
                        <div className="mt-auto pt-4">
                          <ul className="flex flex-wrap gap-x-3 gap-y-2 text-xs font-medium text-slate-700">
                            <li className="inline-flex items-center gap-1.5"><BookOpen aria-hidden="true" className="size-4 text-primary-800" />{countLabel}</li>
                            {course.totalDuration > 0 && <li className="inline-flex items-center gap-1.5"><Clock aria-hidden="true" className="size-4 text-primary-800" />{formatDuration(course.totalDuration, isEn)}</li>}
                            {locale && <li className="inline-flex items-center gap-1.5"><Languages aria-hidden="true" className="size-4 text-primary-800" />{bilingual(locale.vi, locale.en)}</li>}
                          </ul>
                          {learned > 0 && <div className="mt-4"><CourseProgressMeter completed={learned} total={course.lessonsCount} /></div>}
                          <div className="mt-4 flex min-h-14 items-center justify-between gap-2 border-t border-[#eee5da] text-sm font-semibold text-primary-800">
                            <span id={actionId} className="underline-offset-4 group-hover:underline group-focus-visible:underline">
                              {nextLesson ? bilingual("Tiếp tục học", "Continue learning") : bilingual("Xem khóa học", "View course")}
                            </span>
                            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-100 transition-colors group-hover:bg-primary-800 group-hover:text-white">
                              <ArrowRight aria-hidden="true" className="size-4" />
                            </span>
                          </div>
                        </div>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {data && (data.totalPages > 1 || page > 1) && (
          <PaginationBar page={data.page} limit={data.limit} total={data.total} totalPages={data.totalPages} onPageChange={changePage} className="mt-6 [&_button]:min-h-12 [&_button]:min-w-12" />
        )}
      </section>
    </main>
  );
}
