import Link from "next/link";
import { Check, ChevronDown } from "lucide-react";
import { useLanguage } from "@/lib/i18n/language-context";
import { courseHref, type CourseListItem } from "@/lib/api/courses";
import { useCourseProgress } from "./course-progress";

export function CourseOutline({ course }: { course: CourseListItem }) {
  const { bilingual } = useLanguage();
  const { completed } = useCourseProgress();

  return (
    <details className="group border-t border-[#eee5da]">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 rounded-lg text-sm font-medium text-slate-700 hover:text-primary-800 focus-visible:outline-2 focus-visible:outline-primary-700 [&::-webkit-details-marker]:hidden">
        <span>
          {bilingual("Xem đề cương", "View lesson outline")}
          <span className="sr-only">{` · ${course.title}`}</span>
        </span>
        <ChevronDown aria-hidden="true" className="size-4 shrink-0 group-open:rotate-180" />
      </summary>
      <ol className="max-h-60 divide-y divide-[#eee5da] overflow-y-auto overscroll-contain border-t border-[#eee5da] text-sm">
        {course.lessons.map((lesson, index) => (
          <li key={lesson.id}>
            <Link
              href={courseHref(course.slug, lesson.id)}
              className="flex min-h-12 items-baseline gap-2 wrap-break-word px-1 py-3 text-primary-800 hover:underline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-700"
            >
              <span className="shrink-0 tabular-nums">{index + 1}.</span>
              <span className="min-w-0">{lesson.title}</span>
              {completed.has(lesson.id) && (
                <span className="ml-auto inline-flex shrink-0 items-center gap-1 text-xs text-emerald-800">
                  <Check aria-hidden="true" className="size-4" />
                  <span className="sr-only">{bilingual("Đã hoàn thành", "Completed")}</span>
                </span>
              )}
            </Link>
          </li>
        ))}
      </ol>
    </details>
  );
}
