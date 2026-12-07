"use client";

import { useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useLanguage } from "@/lib/i18n/language-context";

export function CourseNotice({ unavailable = false }: { unavailable?: boolean }) {
  const { bilingual } = useLanguage();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-8 sm:py-20">
      <h1 className="text-3xl font-bold text-primary-900 sm:text-4xl">
        {unavailable
          ? bilingual("Không thể tải khóa học", "Unable to load the course")
          : bilingual("Không tìm thấy khóa học", "Course not found")}
      </h1>
      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
        {unavailable && (
          <button
            type="button"
            disabled={pending}
            onClick={() => startTransition(() => router.refresh())}
            className="min-h-12 cursor-pointer rounded-xl bg-primary-800 px-4 text-sm font-semibold text-white hover:bg-primary-900 disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700"
          >
            {pending ? bilingual("Đang tải…", "Loading…") : bilingual("Thử lại", "Try again")}
          </button>
        )}
        <Link href="/courses" className="inline-flex min-h-12 items-center gap-2 text-sm font-semibold text-primary-800 hover:underline">
          <ArrowLeft aria-hidden="true" className="size-4" />
          {bilingual("Về danh sách khóa học", "Back to courses")}
        </Link>
      </div>
    </main>
  );
}
