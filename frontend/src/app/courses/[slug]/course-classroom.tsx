"use client";

import { useRef } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, Circle, Clock, FileText, Languages, ListVideo, Play } from "lucide-react";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { TactileButton } from "@/components/ui/tactile-button";
import { useLanguage } from "@/lib/i18n/language-context";
import { cn } from "@/lib/cn";
import { COURSE_CATEGORY_LABELS, COURSE_LANGUAGE_LABELS, formatDuration, type Course } from "@/lib/api/courses";
import { getLessonMaterials, LessonMedia } from "./lesson-media";
import { useCourseProgress } from "../course-progress";
import { CourseProgressMeter } from "../course-progress-meter";

export function CourseClassroom({ course }: { course: Course }) {
  const { bilingual, isEn } = useLanguage();
  const progress = useCourseProgress();
  const searchParams = useSearchParams();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const selectorRef = useRef<HTMLSelectElement>(null);
  const lessons = course.lessons.map((lesson) => ({ ...lesson, ...getLessonMaterials(lesson) }));
  const count = lessons.length;
  const requested = lessons.findIndex((lesson) => lesson.id === searchParams.get("lesson"));
  const firstVideo = lessons.findIndex((lesson) => lesson.video);
  const activeIndex = requested >= 0 ? requested : Math.max(0, firstVideo);
  const activeLesson = lessons[activeIndex];
  const completedCount = lessons.filter((lesson) => progress.completed.has(lesson.id)).length;
  const lessonCompleted = activeLesson ? progress.completed.has(activeLesson.id) : false;
  const duration = lessons.reduce((total, lesson) => total + lesson.duration, 0);
  const category = COURSE_CATEGORY_LABELS[course.category];
  const language = COURSE_LANGUAGE_LABELS[course.language];
  const countLabel = bilingual(`${count} bài học`, `${count} ${count === 1 ? "lesson" : "lessons"}`);
  const step = bilingual(`Bài ${activeIndex + 1} / ${count}`, `Lesson ${activeIndex + 1} of ${count}`);
  const outlineLabel = bilingual("Nội dung khóa học", "Course content");

  const durationLabel = (seconds: number) => seconds < 60
    ? bilingual(`${seconds} giây`, `${seconds}s`)
    : formatDuration(seconds, isEn);

  function selectLesson(index: number, focusHeading = false) {
    if (index === activeIndex || !lessons[index]) return;
    const url = new URL(window.location.href);
    url.searchParams.set("lesson", lessons[index].id);
    window.history.pushState(null, "", url);
    if (focusHeading) headingRef.current?.focus({ preventScroll: true });
    if (focusHeading || (headingRef.current?.getBoundingClientRect().top ?? 100) < 85) {
      const target = selectorRef.current?.offsetParent ? selectorRef.current : headingRef.current;
      target?.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-2 pb-16 sm:px-8 sm:pt-3">
      <Breadcrumb
        items={[{ label: bilingual("Khóa học", "Courses"), href: "/courses" }, { label: course.title }]}
        className="[&_ol]:w-full [&_ol]:min-w-0 [&_ol]:flex-nowrap [&_li:not(:last-child)]:shrink-0 [&_li:last-child>span]:truncate [&_a]:inline-flex [&_a]:min-h-12 [&_a]:items-center [&_a]:whitespace-nowrap"
      />

      <header className="mb-5 border-b border-[#dfd5c9] pt-2 pb-4 sm:mb-7 sm:pt-3 sm:pb-6">
        <h1 className="max-w-[56ch] wrap-break-word text-balance text-2xl font-bold leading-tight tracking-[-0.025em] text-primary-950 sm:text-3xl">
          {course.title}
        </h1>
        <p className="mt-2.5 wrap-break-word text-[0.8125rem] leading-5 font-semibold text-primary-950 sm:mt-3">{course.instructorName}</p>
        <ul className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs leading-5 font-medium text-slate-700">
          {category && <li>{bilingual(category.vi, category.en)}</li>}
          {language && (
            <li className="inline-flex items-center gap-1.5">
              <Languages aria-hidden="true" className="size-3.5 shrink-0 text-primary-800" />
              {bilingual(language.vi, language.en)}
            </li>
          )}
          <li className="inline-flex items-center gap-1.5">
            <BookOpen aria-hidden="true" className="size-3.5 shrink-0 text-primary-800" />
            {countLabel}
          </li>
          {duration > 0 && (
            <li className="inline-flex items-center gap-1.5">
              <Clock aria-hidden="true" className="size-3.5 shrink-0 text-primary-800" />
              {durationLabel(duration)}
            </li>
          )}
        </ul>
      </header>

      {activeLesson ? (
        <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(19rem,23rem)] lg:gap-8">
          <section aria-labelledby="active-lesson-title" className="min-w-0 space-y-5 sm:space-y-6">
            <div className="space-y-3 rounded-2xl bg-[#f2ebe1] p-3.5 lg:hidden">
              <div>
                <label htmlFor="course-lesson-picker" className="mb-1.5 block text-sm font-semibold">{bilingual("Chọn bài học", "Choose a lesson")}</label>
                <div className="relative">
                  <select
                    ref={selectorRef}
                    id="course-lesson-picker"
                    value={activeIndex}
                    onChange={(event) => selectLesson(Number(event.target.value))}
                    className="min-h-12 w-full scroll-mt-24 appearance-none truncate rounded-xl border border-[#9b826c] bg-white py-2 pl-3 pr-10 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700"
                  >
                    {lessons.map((lesson, index) => (
                      <option key={lesson.id} value={index}>
                        {index + 1}. {lesson.title}{progress.completed.has(lesson.id) ? bilingual(" (Đã hoàn thành)", " (Completed)") : ""}
                      </option>
                    ))}
                  </select>
                  <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 size-5 -translate-y-1/2 text-primary-800" />
                </div>
              </div>
              {progress.status === "ready" && <CourseProgressMeter completed={completedCount} total={count} />}
            </div>

            <div>
              <h2
                ref={headingRef}
                id="active-lesson-title"
                tabIndex={-1}
                aria-live="polite"
                className="scroll-mt-24 wrap-break-word text-balance text-xl font-bold leading-snug text-primary-950 focus:outline-none sm:text-2xl"
              >
                {activeLesson.title}
              </h2>
              <p className="mt-1.5 text-xs leading-5 font-medium tabular-nums text-primary-800">{step}</p>
            </div>
            {progress.status === "error" && (
              <div role="alert" className="flex flex-wrap items-center gap-x-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-900">
                <p>{bilingual("Không thể tải tiến độ học.", "Your progress could not be loaded.")}</p>
                <button type="button" onClick={progress.retry} className="min-h-12 cursor-pointer font-semibold underline underline-offset-4">
                  {bilingual("Thử lại", "Try again")}
                </button>
              </div>
            )}
            {(activeLesson.video || activeLesson.guide) && (
              <LessonMedia key={activeLesson.id} title={activeLesson.title} video={activeLesson.video} guide={activeLesson.guide} />
            )}

            {activeLesson.scripture && (
              <section className="rounded-2xl bg-[#f2ebe1] p-4 sm:p-5">
                <h3 className="flex items-center gap-2 font-sans text-sm font-semibold text-primary-900">
                  <BookOpen aria-hidden="true" className="size-4 shrink-0" />
                  {bilingual("Phân đoạn Kinh Thánh", "Scripture passage")}
                </h3>
                <p className="mt-2 wrap-break-word font-serif text-lg leading-relaxed">{activeLesson.scripture}</p>
              </section>
            )}
            {activeLesson.questions.length > 0 && (
              <section>
                <h3 className="font-sans text-base font-semibold">{bilingual("Câu hỏi thảo luận", "Discussion questions")}</h3>
                <ol className="mt-2 max-w-[70ch] list-decimal space-y-2 pl-6 leading-relaxed text-slate-800">
                  {activeLesson.questions.map((question, index) => <li key={index} className="wrap-break-word">{question}</li>)}
                </ol>
              </section>
            )}
            {!activeLesson.video && !activeLesson.guide && !activeLesson.scripture && activeLesson.questions.length === 0 && (
              <p className="rounded-xl border border-amber-200 bg-white p-5 text-slate-700">
                {bilingual("Nội dung bài học đang được chuẩn bị.", "The material for this lesson is being prepared.")}
              </p>
            )}

            <div className="space-y-3 border-y border-[#dfd5c9] py-3">
              {progress.saveError && (
                <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
                  {bilingual("Không thể lưu tiến độ. Vui lòng bấm lại nút đánh dấu.", "Progress could not be saved. Please try marking the lesson again.")}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <TactileButton
                  type="button"
                  variant={lessonCompleted ? "olive" : "primary"}
                  aria-pressed={lessonCompleted}
                  title={lessonCompleted ? bilingual("Bỏ đánh dấu hoàn thành", "Mark as incomplete") : undefined}
                  disabled={progress.status !== "ready" || progress.saving}
                  onClick={() => void progress.setCompletion(activeLesson.id, !lessonCompleted)}
                  className="min-h-12 gap-2 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary-700 max-sm:w-full"
                >
                  {lessonCompleted ? <Check aria-hidden="true" className="size-4 shrink-0" /> : <Circle aria-hidden="true" className="size-4 shrink-0" />}
                  {progress.saving
                    ? bilingual("Đang lưu…", "Saving…")
                    : lessonCompleted ? bilingual("Đã hoàn thành", "Completed") : bilingual("Đánh dấu hoàn thành", "Mark as complete")}
                </TactileButton>
                {count > 1 && (
                  <nav aria-label={bilingual("Chuyển bài học", "Lesson navigation")} className="ml-auto flex w-full flex-wrap items-center justify-between gap-x-2 sm:w-auto sm:justify-end">
                    <button
                      type="button"
                      disabled={activeIndex === 0}
                      onClick={() => selectLesson(activeIndex - 1, true)}
                      className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-lg px-2 text-sm font-semibold text-primary-800 hover:bg-primary-100 focus-visible:outline-2 focus-visible:outline-primary-700 disabled:cursor-default disabled:text-slate-500 disabled:hover:bg-transparent"
                    >
                      <ArrowLeft aria-hidden="true" className="size-4 shrink-0" />
                      {bilingual("Bài trước", "Previous lesson")}
                    </button>
                    <button
                      type="button"
                      disabled={activeIndex === count - 1}
                      onClick={() => selectLesson(activeIndex + 1, true)}
                      className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-lg px-2 text-sm font-semibold text-primary-800 hover:bg-primary-100 focus-visible:outline-2 focus-visible:outline-primary-700 disabled:cursor-default disabled:text-slate-500 disabled:hover:bg-transparent"
                    >
                      {bilingual("Bài tiếp theo", "Next lesson")}
                      <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
                    </button>
                  </nav>
                )}
              </div>
            </div>

            {course.description && (
              <section className="pt-1">
                <h2 className="text-2xl font-bold text-primary-900">{bilingual("Giới thiệu khóa học", "About this course")}</h2>
                <p className="mt-2 max-w-[70ch] wrap-break-word leading-relaxed whitespace-pre-line text-slate-800">{course.description}</p>
              </section>
            )}
          </section>

          <aside aria-labelledby="course-outline-title" className="hidden min-w-0 overflow-hidden rounded-2xl border border-[#dfd5c9] bg-white lg:sticky lg:top-24 lg:flex lg:max-h-[calc(100dvh-7rem)] lg:flex-col">
            <header className="shrink-0 space-y-3.5 border-b border-[#e9dfd3] bg-[#f5efe7] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <ListVideo aria-hidden="true" className="size-5 shrink-0 text-primary-800" />
                <h2 id="course-outline-title" className="font-sans text-base font-semibold text-primary-900">{outlineLabel}</h2>
              </div>
              {progress.status === "ready" && <CourseProgressMeter completed={completedCount} total={count} />}
            </header>
            <ol className="min-h-0 divide-y divide-[#eee5da] overflow-y-auto overscroll-contain p-2">
              {lessons.map((lesson, index) => {
                const selected = activeIndex === index;
                const learned = progress.completed.has(lesson.id);
                const Icon = learned ? Check : lesson.video ? Play : lesson.guide ? FileText : BookOpen;
                const materials = [
                  lesson.video && "Video",
                  lesson.guide && bilingual("Tài liệu", "Document"),
                  lesson.scripture && bilingual("Kinh Thánh", "Scripture"),
                  lesson.questions.length > 0 && bilingual("Thảo luận", "Discussion"),
                ].filter(Boolean);
                if (lesson.duration > 0) materials.push(durationLabel(lesson.duration));

                return (
                  <li key={lesson.id} className="py-1">
                    <button
                      type="button"
                      aria-current={selected ? "step" : undefined}
                      onClick={() => selectLesson(index)}
                      className={cn(
                        "flex min-h-14 w-full cursor-pointer items-start gap-3 rounded-xl px-3 py-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-700",
                        selected ? "bg-primary-100 text-primary-950" : "text-slate-900 hover:bg-[#f5efe7]",
                      )}
                    >
                      <span className={cn(
                        "inline-flex size-8 shrink-0 items-center justify-center rounded-lg",
                        learned ? "bg-emerald-100 text-emerald-800" : selected ? "bg-primary-800 text-white" : "bg-[#f5efe7] text-primary-800",
                      )}>
                        <Icon aria-hidden="true" className="size-4" />
                      </span>
                      <span className="min-w-0 self-center">
                        <span className={cn("block wrap-break-word text-sm", selected ? "font-semibold" : "font-medium")}>
                          <span className="tabular-nums">{index + 1}. </span>{lesson.title}
                        </span>
                        {(materials.length > 0 || learned) && (
                          <span className="mt-0.5 block text-xs leading-relaxed text-slate-700">
                            {learned && <span className="font-semibold text-emerald-800">{bilingual("Đã hoàn thành", "Completed")}{materials.length > 0 ? " · " : ""}</span>}
                            {materials.join(" · ")}
                          </span>
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </aside>
        </div>
      ) : (
        <section aria-labelledby="empty-course-title" className="max-w-2xl rounded-2xl border border-amber-200 bg-white p-5 sm:p-7">
          <h2 id="empty-course-title" className="text-2xl font-bold text-primary-900">{bilingual("Bài học đang được chuẩn bị", "Lessons are being prepared")}</h2>
          {course.description && <p className="mt-3 wrap-break-word leading-relaxed whitespace-pre-line text-slate-800">{course.description}</p>}
        </section>
      )}
    </main>
  );
}
