"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Award, BookOpen, Check, Circle, ClipboardCheck, Clock, FileText, Languages, ListVideo, LoaderCircle, LockKeyhole, Play } from "lucide-react";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { TactileButton } from "@/components/ui/tactile-button";
import { useLanguage } from "@/lib/i18n/language-context";
import { cn } from "@/lib/cn";
import { apiFetch, ApiError } from "@/lib/api/client";
import { COURSE_CATEGORY_LABELS, COURSE_LANGUAGE_LABELS, courseHref, formatDuration, type Course, type Lesson } from "@/lib/api/courses";
import { useAuth } from "@/lib/auth-context";
import { getLessonMaterials, LessonMedia } from "./lesson-media";
import { AssessmentPanel, type LearnerAssessment } from "./assessment-panel";
import { useCourseProgress } from "../course-progress";
import { CourseProgressMeter } from "../course-progress-meter";

interface ClassroomLesson extends Lesson {
  isLocked: boolean;
  isCompleted: boolean;
  completedAt: string | null;
  quizSummary: ClassroomAssessmentSummary | null;
  quiz: LearnerAssessment | null;
}

interface ClassroomAssessmentSummary {
  id: string;
  scope: "lesson" | "final";
  lessonId: string | null;
  title: string;
  passed: boolean;
}

type ClassroomItem =
  | { key: string; type: "lesson"; title: string; lessonIndex: number; locked: boolean; completed: boolean }
  | { key: string; type: "assessment"; title: string; lessonIndex: number | null; locked: boolean; completed: boolean; summary: ClassroomAssessmentSummary; assessment: LearnerAssessment | null };

interface CourseCertificate {
  verificationCode: string;
  certificateNumber: string;
  studentName: string;
  courseTitle: string;
  instructorName: string;
  issuedAt: string;
}

interface ClassroomData {
  course: Omit<Course, "lessons"> & { lessons: ClassroomLesson[] };
  progress: { completedLessons: number; totalLessons: number; nextLessonId: string | null; allLessonsPassed: boolean };
  finalExam: LearnerAssessment | null;
  finalExamSummary: ClassroomAssessmentSummary | null;
  certificate: CourseCertificate | null;
}

export function CourseClassroom({ course }: { course: Course }) {
  const { bilingual, isEn } = useLanguage();
  const { user, isLoading: authLoading } = useAuth();
  const progress = useCourseProgress();
  const searchParams = useSearchParams();
  const router = useRouter();
  const requestedLessonId = searchParams.get("lesson") ?? "";
  const requestedAssessmentId = searchParams.get("assessment") ?? "";
  const [classroom, setClassroom] = useState<ClassroomData | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [marking, setMarking] = useState(false);

  const loadClassroom = useCallback(async (signal?: AbortSignal) => {
    if (!user) return;
    setLoading(true);
    setLoadError("");
    try {
      await apiFetch(`/courses/${encodeURIComponent(course.id)}/enroll`, { method: "POST", signal });
      const query = requestedLessonId ? `?lessonId=${encodeURIComponent(requestedLessonId)}` : "";
      const data = await apiFetch<ClassroomData>(`/courses/${encodeURIComponent(course.id)}/classroom${query}`, { signal });
      setClassroom(data);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setLoadError(error instanceof ApiError ? error.message : bilingual("Không thể tải lớp học.", "Unable to load this classroom."));
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [user, course.id, requestedLessonId, bilingual]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setClassroom(null);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    void loadClassroom(controller.signal);
    return () => controller.abort();
  }, [authLoading, user, loadClassroom]);

  const lessons: ClassroomLesson[] = classroom?.course.lessons ?? [];
  const curriculumItems = useMemo<ClassroomItem[]>(() => {
    const items: ClassroomItem[] = [];
    lessons.forEach((lesson, lessonIndex) => {
      items.push({
        key: `lesson:${lesson.id}`,
        type: "lesson",
        title: lesson.title,
        lessonIndex,
        locked: lesson.isLocked,
        completed: lesson.isCompleted,
      });

      const summary = lesson.quizSummary ?? (lesson.quiz ? {
        id: lesson.quiz.id,
        scope: lesson.quiz.scope,
        lessonId: lesson.quiz.lessonId,
        title: lesson.quiz.title,
        passed: lesson.quiz.passed,
      } : null);
      if (summary) {
        items.push({
          key: `assessment:${summary.id}`,
          type: "assessment",
          title: summary.title,
          lessonIndex,
          locked: lesson.isLocked || !lesson.isCompleted,
          completed: summary.passed,
          summary,
          assessment: lesson.quiz,
        });
      }
    });

    const finalSummary = classroom?.finalExamSummary ?? (classroom?.finalExam ? {
      id: classroom.finalExam.id,
      scope: classroom.finalExam.scope,
      lessonId: classroom.finalExam.lessonId,
      title: classroom.finalExam.title,
      passed: classroom.finalExam.passed,
    } : null);
    if (finalSummary) {
      items.push({
        key: `assessment:${finalSummary.id}`,
        type: "assessment",
        title: finalSummary.title,
        lessonIndex: null,
        locked: !classroom?.progress.allLessonsPassed,
        completed: finalSummary.passed,
        summary: finalSummary,
        assessment: classroom?.finalExam ?? null,
      });
    }
    return items;
  }, [lessons, classroom?.finalExam, classroom?.finalExamSummary, classroom?.progress.allLessonsPassed]);
  const selectedAssessmentItem = curriculumItems.find((item) =>
    item.type === "assessment" && item.summary.id === requestedAssessmentId && !item.locked && item.assessment,
  );
  const activeAssessment = selectedAssessmentItem?.type === "assessment" ? selectedAssessmentItem.assessment : null;
  const activeIndex = useMemo(() => {
    if (lessons.length === 0) return -1;
    if (selectedAssessmentItem?.type === "assessment" && selectedAssessmentItem.lessonIndex !== null) return selectedAssessmentItem.lessonIndex;
    const requestedIndex = lessons.findIndex((lesson) => lesson.id === requestedLessonId && !lesson.isLocked);
    if (requestedIndex >= 0) return requestedIndex;
    const nextIndex = lessons.findIndex((lesson) => lesson.id === classroom?.progress.nextLessonId && !lesson.isLocked);
    if (nextIndex >= 0) return nextIndex;
    const firstAvailable = lessons.findIndex((lesson) => !lesson.isLocked);
    return firstAvailable >= 0 ? firstAvailable : 0;
  }, [lessons, requestedLessonId, classroom?.progress.nextLessonId, selectedAssessmentItem]);
  const activeLesson = activeIndex >= 0 ? lessons[activeIndex] : undefined;
  const activeMaterials = activeLesson ? getLessonMaterials(activeLesson) : null;
  const activeItemKey = activeAssessment ? `assessment:${activeAssessment.id}` : activeLesson ? `lesson:${activeLesson.id}` : "";
  const activeItemIndex = curriculumItems.findIndex((item) => item.key === activeItemKey);
  const completedCurriculumItems = curriculumItems.filter((item) => item.completed).length;
  const category = COURSE_CATEGORY_LABELS[course.category];
  const language = COURSE_LANGUAGE_LABELS[course.language];
  const duration = course.lessons.reduce((total, lesson) => total + lesson.duration, 0);
  const count = course.lessons.length;
  const durationLabel = (seconds: number) => seconds < 60
    ? bilingual(`${seconds} giây`, `${seconds}s`)
    : formatDuration(seconds, isEn);

  function selectLesson(index: number) {
    const lesson = lessons[index];
    if (!lesson || lesson.isLocked || (index === activeIndex && !activeAssessment)) return;
    router.push(courseHref(course.slug, lesson.id), { scroll: false });
  }

  function selectCurriculumItem(index: number) {
    const item = curriculumItems[index];
    if (!item || item.locked || index === activeItemIndex) return;
    if (item.type === "lesson") {
      selectLesson(item.lessonIndex);
      return;
    }

    const lessonId = item.lessonIndex === null
      ? activeLesson?.id ?? lessons.at(-1)?.id
      : lessons[item.lessonIndex]?.id;
    const lessonHref = courseHref(course.slug, lessonId);
    const separator = lessonHref.includes("?") ? "&" : "?";
    router.push(`${lessonHref}${separator}assessment=${encodeURIComponent(item.summary.id)}`, { scroll: false });
  }

  async function markLessonComplete() {
    if (!activeLesson || activeLesson.isCompleted || marking) return;
    setMarking(true);
    const saved = await progress.setCompletion(activeLesson.id, true);
    if (saved) {
      progress.retry();
      await loadClassroom();
    }
    setMarking(false);
  }

  async function refreshAfterAssessment() {
    progress.retry();
    await loadClassroom();
  }

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-2 pb-16 sm:px-8 sm:pt-3">
      <Breadcrumb
        items={[{ label: bilingual("Khóa học", "Courses"), href: "/courses" }, { label: course.title }]}
        className="[&_ol]:w-full [&_ol]:min-w-0 [&_ol]:flex-nowrap [&_li:not(:last-child)]:shrink-0 [&_li:last-child>span]:truncate [&_a]:inline-flex [&_a]:min-h-12 [&_a]:items-center [&_a]:whitespace-nowrap"
      />

      <header className="mb-5 border-b border-[#dfd5c9] pt-2 pb-4 sm:mb-7 sm:pt-3 sm:pb-6">
        <h1 className="max-w-[56ch] wrap-break-word text-balance text-2xl font-bold leading-tight tracking-[-0.025em] text-primary-950 sm:text-3xl">{course.title}</h1>
        <p className="mt-2.5 wrap-break-word text-[0.8125rem] leading-5 font-semibold text-primary-950 sm:mt-3">{course.instructorName}</p>
        <ul className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs leading-5 font-medium text-slate-700">
          {category && <li>{bilingual(category.vi, category.en)}</li>}
          {language && <li className="inline-flex items-center gap-1.5"><Languages aria-hidden="true" className="size-3.5 shrink-0 text-primary-800" />{bilingual(language.vi, language.en)}</li>}
          <li className="inline-flex items-center gap-1.5"><BookOpen aria-hidden="true" className="size-3.5 shrink-0 text-primary-800" />{bilingual(`${count} bài học`, `${count} ${count === 1 ? "lesson" : "lessons"}`)}</li>
          {duration > 0 && <li className="inline-flex items-center gap-1.5"><Clock aria-hidden="true" className="size-3.5 shrink-0 text-primary-800" />{durationLabel(duration)}</li>}
        </ul>
      </header>

      {authLoading || loading && !classroom ? (
        <div role="status" className="flex min-h-48 items-center justify-center gap-3 rounded-2xl border border-[#dfd5c9] bg-white text-sm font-medium text-slate-700">
          <LoaderCircle aria-hidden="true" className="size-5 animate-spin text-primary-800" />{bilingual("Đang mở lớp học…", "Opening classroom…")}
        </div>
      ) : !user ? (
        <section className="max-w-2xl rounded-2xl border border-amber-200 bg-[#FCFBF8] p-6 sm:p-8">
          <BookOpen aria-hidden="true" className="size-8 text-amber-800" />
          <h2 className="mt-4 font-scripture text-2xl font-bold text-primary-950">{bilingual("Đăng nhập để bắt đầu học", "Sign in to begin learning")}</h2>
          <p className="mt-2 max-w-[60ch] leading-relaxed text-slate-700">{bilingual("Tiến độ, bài kiểm tra và chứng chỉ được lưu trong hồ sơ học tập cá nhân của bạn.", "Your progress, assessments, and certificates are saved to your learning profile.")}</p>
          <Link href={`/login?next=${encodeURIComponent(courseHref(course.slug))}`} className="mt-5 inline-flex min-h-12 items-center justify-center rounded-xl border border-amber-500/40 bg-indigo-950 px-5 text-sm font-semibold text-white hover:bg-indigo-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500">{bilingual("Đăng nhập để học", "Sign in to learn")}</Link>
        </section>
      ) : loadError ? (
        <section role="alert" className="max-w-2xl rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-950">
          <h2 className="text-xl font-bold">{bilingual("Không thể mở lớp học", "Unable to open classroom")}</h2>
          <p className="mt-2 text-sm">{loadError}</p>
          <button type="button" onClick={() => void loadClassroom()} className="mt-3 inline-flex min-h-12 items-center font-semibold underline underline-offset-4">{bilingual("Thử lại", "Try again")}</button>
        </section>
      ) : !activeLesson ? (
        <section className="max-w-2xl rounded-2xl border border-amber-200 bg-white p-6 sm:p-8">
          <h2 className="font-scripture text-2xl font-bold text-primary-950">{bilingual("Bài học đang được chuẩn bị", "Lessons are being prepared")}</h2>
          {course.description && <p className="mt-3 wrap-break-word leading-relaxed whitespace-pre-line text-slate-800">{course.description}</p>}
        </section>
      ) : (
        <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(19rem,23rem)] lg:gap-8">
          <section aria-labelledby="active-lesson-title" className="min-w-0 space-y-5 sm:space-y-6">
            <div className="space-y-3 rounded-2xl bg-[#f2ebe1] p-3.5 lg:hidden">
              <div>
                <label htmlFor="course-lesson-picker" className="mb-1.5 block text-sm font-semibold">{bilingual("Chương trình học", "Course content")}</label>
                <select
                  id="course-lesson-picker"
                  value={activeItemIndex >= 0 ? activeItemIndex : ""}
                  onChange={(event) => selectCurriculumItem(Number(event.target.value))}
                  className="min-h-12 w-full appearance-none truncate rounded-xl border border-[#9b826c] bg-white px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700"
                >
                  {curriculumItems.map((item, index) => <option key={item.key} value={index} disabled={item.locked}>{item.type === "assessment" ? bilingual("Kiểm tra: ", "Quiz: ") : `${index + 1}. `}{item.title}{item.completed ? bilingual(" (Đã đạt)", " (Passed)") : item.locked ? bilingual(" (Đang khóa)", " (Locked)") : ""}</option>)}
                </select>
              </div>
              <CourseProgressMeter completed={completedCurriculumItems} total={curriculumItems.length} unit={{ vi: "mục", en: "items" }} />
            </div>

            <div>
              <h2 id="active-lesson-title" className="wrap-break-word text-balance text-xl font-bold leading-snug text-primary-950 sm:text-2xl">{activeAssessment ? bilingual("Bài kiểm tra", "Assessment") : activeLesson.title}</h2>
              <p className="mt-1.5 text-xs leading-5 font-medium tabular-nums text-primary-800">{activeAssessment
                ? activeAssessment.scope === "final" ? bilingual("Thi cuối khóa", "Final exam") : bilingual(`Kiểm tra bài ${activeIndex + 1}: ${activeLesson.title}`, `Quiz for lesson ${activeIndex + 1}: ${activeLesson.title}`)
                : bilingual(`Bài ${activeIndex + 1} / ${count}`, `Lesson ${activeIndex + 1} of ${count}`)}</p>
            </div>

            {progress.status === "error" && <div role="alert" className="flex flex-wrap items-center gap-x-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-900"><p>{bilingual("Không thể tải tiến độ học.", "Your progress could not be loaded.")}</p><button type="button" onClick={progress.retry} className="min-h-12 cursor-pointer font-semibold underline underline-offset-4">{bilingual("Thử lại", "Try again")}</button></div>}
            {activeAssessment && <AssessmentPanel key={`${activeAssessment.id}-${activeAssessment.version}`} assessment={activeAssessment} onSubmitted={() => void refreshAfterAssessment()} />}

            {!activeAssessment && (activeMaterials?.video || activeMaterials?.guide) && <LessonMedia key={activeLesson.id} title={activeLesson.title} video={activeMaterials.video} guide={activeMaterials.guide} />}

            {!activeAssessment && activeMaterials?.scripture && <section className="rounded-2xl bg-[#f2ebe1] p-4 sm:p-5"><h3 className="flex items-center gap-2 font-sans text-sm font-semibold text-primary-900"><BookOpen aria-hidden="true" className="size-4 shrink-0" />{bilingual("Phân đoạn Kinh Thánh", "Scripture passage")}</h3><p className="mt-2 wrap-break-word font-serif text-lg leading-relaxed">{activeMaterials.scripture}</p></section>}
            {!activeAssessment && activeMaterials && activeMaterials.questions.length > 0 && <section><h3 className="font-sans text-base font-semibold">{bilingual("Câu hỏi thảo luận", "Discussion questions")}</h3><ol className="mt-2 max-w-[70ch] list-decimal space-y-2 pl-6 leading-relaxed text-slate-800">{activeMaterials.questions.map((question, index) => <li key={index} className="wrap-break-word">{question}</li>)}</ol></section>}
            {!activeAssessment && !activeMaterials?.video && !activeMaterials?.guide && !activeMaterials?.scripture && !activeMaterials?.questions.length && <p className="rounded-xl border border-amber-200 bg-white p-5 text-slate-700">{bilingual("Nội dung bài học đang được chuẩn bị.", "The material for this lesson is being prepared.")}</p>}

            <div className="space-y-3 border-y border-[#dfd5c9] py-3">
              {!activeAssessment && progress.saveError && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">{bilingual("Không thể lưu tiến độ. Vui lòng thử lại.", "Progress could not be saved. Please try again.")}</p>}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                {!activeAssessment && <TactileButton type="button" variant={activeLesson.isCompleted ? "olive" : "primary"} aria-pressed={activeLesson.isCompleted} disabled={activeLesson.isCompleted || marking || progress.status !== "ready"} onClick={() => void markLessonComplete()} className="min-h-12 gap-2 max-sm:w-full">
                  {marking ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : activeLesson.isCompleted ? <Check aria-hidden="true" className="size-4" /> : <Circle aria-hidden="true" className="size-4" />}
                  {marking ? bilingual("Đang lưu…", "Saving…") : activeLesson.isCompleted ? bilingual("Đã hoàn thành", "Completed") : bilingual("Đánh dấu hoàn thành", "Mark as complete")}
                </TactileButton>}
                {curriculumItems.length > 1 && <nav aria-label={bilingual("Điều hướng chương trình học", "Course content navigation")} className="ml-auto flex w-full flex-wrap items-center justify-between gap-x-2 sm:w-auto sm:justify-end">
                  <button type="button" disabled={activeItemIndex <= 0 || curriculumItems[activeItemIndex - 1]?.locked} onClick={() => selectCurriculumItem(activeItemIndex - 1)} className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-lg px-2 text-sm font-semibold text-primary-800 hover:bg-primary-100 focus-visible:outline-2 focus-visible:outline-primary-700 disabled:cursor-default disabled:text-slate-400 disabled:hover:bg-transparent"><ArrowLeft aria-hidden="true" className="size-4" />{bilingual("Mục trước", "Previous item")}</button>
                  <button type="button" disabled={activeItemIndex < 0 || activeItemIndex === curriculumItems.length - 1 || curriculumItems[activeItemIndex + 1]?.locked} onClick={() => selectCurriculumItem(activeItemIndex + 1)} className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-lg px-2 text-sm font-semibold text-primary-800 hover:bg-primary-100 focus-visible:outline-2 focus-visible:outline-primary-700 disabled:cursor-default disabled:text-slate-400 disabled:hover:bg-transparent">{bilingual("Mục tiếp theo", "Next item")}<ArrowRight aria-hidden="true" className="size-4" /></button>
                </nav>}
              </div>
            </div>

            {!activeAssessment && activeLesson.quizSummary && <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#dfd5c9] bg-white p-4 sm:p-5">
              <div className="flex min-w-0 items-start gap-3">
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-800"><ClipboardCheck aria-hidden="true" className="size-5" /></span>
                <div className="min-w-0"><h3 className="font-semibold text-primary-950">{activeLesson.quizSummary.title}</h3><p className="mt-1 text-sm leading-relaxed text-slate-700">{activeLesson.isCompleted ? activeLesson.quizSummary.passed ? bilingual("Bạn đã đạt bài kiểm tra này.", "You passed this quiz.") : bilingual("Bài kiểm tra đã sẵn sàng.", "This quiz is ready.") : bilingual("Hoàn thành bài học để mở bài kiểm tra.", "Complete the lesson to unlock this quiz.")}</p></div>
              </div>
              <button type="button" disabled={!activeLesson.isCompleted} onClick={() => {
                const quizItemIndex = curriculumItems.findIndex((item) => item.type === "assessment" && item.summary.id === activeLesson.quizSummary?.id);
                if (quizItemIndex >= 0) selectCurriculumItem(quizItemIndex);
              }} className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-xl border border-amber-600/35 bg-indigo-950 px-4 text-sm font-semibold text-white transition-colors hover:bg-indigo-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500">{activeLesson.quizSummary.passed ? bilingual("Xem bài kiểm tra", "View quiz") : bilingual("Làm bài kiểm tra", "Take quiz")}</button>
            </section>}

            {classroom?.certificate && <section className="rounded-2xl border border-amber-300 bg-[#FCFBF8] p-5 sm:p-6"><Award aria-hidden="true" className="size-7 text-amber-700" /><h2 className="mt-2 font-scripture text-xl font-bold text-primary-950">{bilingual("Chứng chỉ hoàn thành khóa học", "Course completion certificate")}</h2><p className="mt-1 text-sm text-slate-700">{bilingual(`Mã chứng chỉ ${classroom.certificate.certificateNumber}`, `Certificate ${classroom.certificate.certificateNumber}`)}</p><Link href={`/certificates/${classroom.certificate.verificationCode}`} className="mt-3 inline-flex min-h-12 items-center font-semibold text-primary-800 underline underline-offset-4">{bilingual("Xem chứng chỉ", "View certificate")}</Link></section>}

            {course.description && <section className="pt-1"><h2 className="text-2xl font-bold text-primary-900">{bilingual("Giới thiệu khóa học", "About this course")}</h2><p className="mt-2 max-w-[70ch] wrap-break-word leading-relaxed whitespace-pre-line text-slate-800">{course.description}</p></section>}
          </section>

          <aside aria-labelledby="course-outline-title" className="hidden min-w-0 overflow-hidden rounded-2xl border border-[#dfd5c9] bg-white lg:sticky lg:top-24 lg:flex lg:max-h-[calc(100dvh-7rem)] lg:flex-col">
            <header className="shrink-0 space-y-3.5 border-b border-[#e9dfd3] bg-[#f5efe7] px-5 py-4"><div className="flex items-center gap-2.5"><ListVideo aria-hidden="true" className="size-5 shrink-0 text-primary-800" /><h2 id="course-outline-title" className="font-sans text-base font-semibold text-primary-900">{bilingual("Nội dung khóa học", "Course content")}</h2></div><CourseProgressMeter completed={completedCurriculumItems} total={curriculumItems.length} unit={{ vi: "mục", en: "items" }} /></header>
            <ol className="min-h-0 divide-y divide-[#eee5da] overflow-y-auto overscroll-contain p-2">
              {curriculumItems.map((item, index) => {
                const selected = item.key === activeItemKey;
                const isAssessment = item.type === "assessment";
                const lesson = item.type === "lesson" ? lessons[item.lessonIndex] : null;
                const Icon = item.locked ? LockKeyhole : item.completed ? Check : isAssessment ? ClipboardCheck : lesson?.videoUrl ? Play : lesson?.studyGuidePdfUrl ? FileText : BookOpen;
                const materials = lesson ? [lesson.videoUrl && "Video", lesson.studyGuidePdfUrl && bilingual("Tài liệu", "Document"), lesson.scriptureReference && bilingual("Kinh Thánh", "Scripture"), lesson.discussionQuestions?.length && bilingual("Thảo luận", "Discussion")].filter(Boolean) as string[] : [];
                if (lesson?.duration) materials.push(durationLabel(lesson.duration));
                const subtitle = item.locked
                  ? isAssessment
                    ? item.summary.scope === "final" ? bilingual("Đạt tất cả bài học để mở khóa", "Pass all lessons to unlock") : bilingual("Hoàn thành bài học để mở khóa", "Complete the lesson to unlock")
                    : bilingual("Hoàn thành mục trước để mở khóa", "Complete the prior item to unlock")
                  : item.completed
                    ? isAssessment ? bilingual("Đã đạt", "Passed") : bilingual("Đã hoàn thành", "Completed")
                    : isAssessment
                      ? item.summary.scope === "final" ? bilingual("Thi cuối khóa", "Final exam") : bilingual("Bài kiểm tra", "Lesson quiz")
                      : materials.join(" · ");
                return <li key={item.key} className="py-1"><button type="button" aria-current={selected ? "step" : undefined} disabled={item.locked} onClick={() => selectCurriculumItem(index)} className={cn("flex min-h-14 w-full items-start gap-3 rounded-xl py-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-700", isAssessment ? "pl-8 pr-3" : "px-3", item.locked ? "cursor-not-allowed text-slate-500" : "cursor-pointer", selected ? "bg-primary-100 text-primary-950" : "text-slate-900 hover:bg-[#f5efe7]")}>
                  <span className={cn("inline-flex size-8 shrink-0 items-center justify-center rounded-lg", item.locked ? "bg-slate-100 text-slate-500" : item.completed ? "bg-emerald-100 text-emerald-800" : selected ? "bg-primary-800 text-white" : isAssessment ? "bg-amber-50 text-amber-800" : "bg-[#f5efe7] text-primary-800")}><Icon aria-hidden="true" className="size-4" /></span>
                  <span className="min-w-0 self-center"><span className={cn("block wrap-break-word text-sm", selected ? "font-semibold" : "font-medium")}>{isAssessment ? item.title : <><span className="tabular-nums">{item.lessonIndex + 1}. </span>{item.title}</>}</span><span className="mt-0.5 block text-xs leading-relaxed text-slate-700">{subtitle}</span></span>
                </button></li>;
              })}
            </ol>
          </aside>
        </div>
      )}
    </main>
  );
}
