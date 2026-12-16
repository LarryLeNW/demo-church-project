"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Award, BookOpen, BookOpenCheck, ClipboardCheck, Clock3, History, Languages, LoaderCircle } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api/client";
import { useLanguage } from "@/lib/i18n/language-context";
import { COURSE_CATEGORY_LABELS, COURSE_LANGUAGE_LABELS, courseHref, formatDuration, type CourseCategory, type CourseLanguage } from "@/lib/api/courses";
import { CourseCover } from "../courses/course-cover";
import { CourseProgressMeter } from "../courses/course-progress-meter";

interface LearningItem {
  enrollment: { id: string; status: "in_progress" | "completed"; startedAt: string; lastAccessedAt: string };
  course: { id: string; title: string; slug: string; description: string | null; thumbnailUrl: string | null; category: CourseCategory; language: CourseLanguage; instructorName: string };
  totalDuration: number;
  completedLessons: number;
  totalLessons: number;
  percentComplete: number;
  nextLesson: { id: string; title: string } | null;
  testsCount: number;
  certificate: { verificationCode: string; certificateNumber: string; issuedAt: string } | null;
}

export default function LearningProfilePage() {
  const { bilingual, isEn } = useLanguage();
  const [items, setItems] = useState<LearningItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    apiFetch<LearningItem[]>("/courses/my-learning", { signal: controller.signal })
      .then(setItems)
      .catch((caught) => {
        if (caught instanceof DOMException && caught.name === "AbortError") return;
        setError(caught instanceof ApiError ? caught.message : bilingual("Không thể tải hồ sơ học tập.", "Unable to load your learning profile."));
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [bilingual]);

  return (
    <main className="mx-auto w-full max-w-6xl space-y-7 px-4 pt-5 pb-16 sm:px-8 sm:pt-8">
      <section aria-labelledby="learning-path-title" className="space-y-4">
        <div className="border-b border-amber-200/80 pb-5"><h1 id="learning-path-title" className="font-scripture text-2xl font-bold text-primary-950 sm:text-3xl">{bilingual("Lịch sử khóa học", "Course history")}</h1><p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-700">{bilingual("Theo dõi khóa học đã ghi danh, bài học hoàn thành, bài kiểm tra và chứng chỉ của bạn.", "Review your enrolled courses, completed lessons, assessments, and certificates.")}</p></div>
        {loading && <div role="status" className="flex min-h-40 items-center justify-center gap-3 rounded-2xl border border-amber-200 bg-white text-sm text-slate-700"><LoaderCircle aria-hidden="true" className="size-5 animate-spin text-primary-800" />{bilingual("Đang tải tiến độ…", "Loading your progress…")}</div>}
        {error && <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-900">{error}</div>}
        {!loading && !error && items.length === 0 && <section className="rounded-2xl border border-amber-200 bg-[#FCFBF8] p-6 sm:p-8"><BookOpenCheck aria-hidden="true" className="size-8 text-amber-800" /><h2 className="mt-3 font-scripture text-xl font-bold text-primary-950">{bilingual("Bạn chưa ghi danh khóa học nào", "You have not enrolled in a course yet")}</h2><p className="mt-2 text-sm text-slate-700">{bilingual("Khi bạn ghi danh khóa học, tiến độ học tập sẽ hiển thị tại đây.", "Once you enroll in a course, your learning progress will appear here.")}</p></section>}

        {!loading && !error && items.length > 0 && <ol className="grid auto-rows-fr items-stretch gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((item) => {
          const next = item.nextLesson;
          const href = courseHref(item.course.slug, next?.id);
          const category = COURSE_CATEGORY_LABELS[item.course.category];
          const language = COURSE_LANGUAGE_LABELS[item.course.language];
          const countLabel = bilingual(`${item.totalLessons} bài`, `${item.totalLessons} ${item.totalLessons === 1 ? "lesson" : "lessons"}`);
          const lastAccessedLabel = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(item.enrollment.lastAccessedAt));
          return <li key={item.enrollment.id} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[#dfd5c9] bg-white">
            <Link href={href} className="group flex flex-1 flex-col rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700">
              <div className="relative flex aspect-[2/1] items-center justify-center overflow-hidden rounded-t-[15px] bg-[#eee5d9] text-primary-800">
                <CourseCover thumbnail={item.course.thumbnailUrl} category={item.course.category} />
                {category && <span className="absolute top-3 left-3 max-w-[calc(100%-1.5rem)] rounded-md bg-[#fff9ef] px-2.5 py-1.5 text-xs font-semibold text-primary-950">{bilingual(category.vi, category.en)}</span>}
                <span className="absolute top-3 right-3 rounded-md bg-[#fff9ef] px-2.5 py-1.5 text-xs font-semibold text-primary-950">{item.enrollment.status === "completed" ? bilingual("Đã hoàn thành", "Completed") : bilingual("Đang học", "In progress")}</span>
              </div>
              <div className="flex flex-1 flex-col px-4 pt-4 sm:px-5 sm:pt-5">
                <h2 className="wrap-break-word text-xl font-bold leading-snug text-primary-950 sm:min-h-[2lh] sm:text-[1.375rem]">{item.course.title}</h2>
                <p className="mt-1.5 wrap-break-word text-sm text-slate-700">{item.course.instructorName}</p>
                {item.course.description && <p className="mt-3 line-clamp-2 wrap-break-word text-sm leading-relaxed text-slate-700">{item.course.description}</p>}
                <div className="mt-auto pt-4">
                  <ul className="flex flex-wrap gap-x-3 gap-y-2 text-xs font-medium text-slate-700">
                    <li className="inline-flex items-center gap-1.5"><BookOpen aria-hidden="true" className="size-4 text-primary-800" />{countLabel}</li>
                    {item.totalDuration > 0 && <li className="inline-flex items-center gap-1.5"><Clock3 aria-hidden="true" className="size-4 text-primary-800" />{formatDuration(item.totalDuration, isEn)}</li>}
                    {language && <li className="inline-flex items-center gap-1.5"><Languages aria-hidden="true" className="size-4 text-primary-800" />{bilingual(language.vi, language.en)}</li>}
                    <li className="inline-flex items-center gap-1.5"><ClipboardCheck aria-hidden="true" className="size-4 text-primary-800" />{bilingual(`${item.testsCount} bài kiểm tra`, `${item.testsCount} assessments`)}</li>
                    <li className="inline-flex items-center gap-1.5"><History aria-hidden="true" className="size-4 text-primary-800" />{bilingual("Truy cập", "Activity")}: {lastAccessedLabel}</li>
                  </ul>
                  <div className="mt-4"><CourseProgressMeter completed={item.completedLessons} total={item.totalLessons} /></div>
                  <div className="mt-4 flex min-h-14 items-center justify-between gap-2 border-t border-[#eee5da] text-sm font-semibold text-primary-800">
                    <span className="underline-offset-4 group-hover:underline group-focus-visible:underline">{next ? bilingual("Tiếp tục học", "Continue learning") : bilingual("Xem khóa học", "View course")}</span>
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-100 transition-colors group-hover:bg-primary-800 group-hover:text-white"><ArrowRight aria-hidden="true" className="size-4" /></span>
                  </div>
                </div>
              </div>
            </Link>
            {item.certificate && <Link href={`/certificates/${item.certificate.verificationCode}`} className="inline-flex min-h-12 items-center gap-2 border-t border-[#eee5da] px-4 font-semibold text-primary-800 hover:bg-[#fcfbf8] sm:px-5"><Award aria-hidden="true" className="size-4" />{bilingual("Xem chứng chỉ", "View certificate")}</Link>}
          </li>;
        })}
        </ol>}
      </section>
    </main>
  );
}
