import { useLanguage } from "@/lib/i18n/language-context";

export function CourseProgressMeter({ completed, total, unit }: { completed: number; total: number; unit?: { vi: string; en: string } }) {
  const { bilingual } = useLanguage();
  const done = total > 0 && completed === total;
  const percent = total > 0 ? Math.floor((completed / total) * 100) : 0;
  const lessonCount = unit
    ? bilingual(`${completed}/${total} ${unit.vi}`, `${completed}/${total} ${unit.en}`)
    : bilingual(`${completed}/${total} bài`, `${completed}/${total} lessons`);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-1.5 text-sm">
        <span className={done ? "font-semibold text-emerald-800" : "font-medium text-slate-800"}>
          {done ? bilingual("Đã hoàn thành khóa học", "Course completed") : bilingual("Tiến độ học", "Your progress")}
        </span>
        <span className="text-xs font-medium tabular-nums text-slate-700">
          {lessonCount} · {percent}%
        </span>
      </div>
      <progress
        aria-label={bilingual("Tiến độ khóa học", "Course progress")}
        aria-valuetext={`${lessonCount}, ${percent}%`}
        max={total}
        value={completed}
        className="block h-2 w-full appearance-none overflow-hidden rounded-full border-0 bg-amber-100 accent-emerald-700 [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-emerald-700 [&::-webkit-progress-bar]:bg-amber-100 [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-emerald-700"
      />
    </div>
  );
}
