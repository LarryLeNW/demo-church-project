"use client";

import React from "react";
import Link from "next/link";
import { PublicHeader } from "@/components/public-header";
import { PublicFooter } from "@/components/public-footer";
import { useLanguage } from "@/lib/i18n/language-context";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { GraduationCap, Mail } from "lucide-react";

// Theo sitemap SAM: mục "Các khóa học" sẽ cập nhật sau
export default function CoursesPage() {
  const { bilingual } = useLanguage();

  return (
    <div className="min-h-screen flex flex-col relative text-slate-800 bg-[#FBF9F5]">
      <PublicHeader />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-8 py-8 sm:py-14 space-y-8">
        <Breadcrumb items={[{ label: bilingual("Các Khóa Học", "Courses") }]} />

        <section className="mx-auto w-full max-w-3xl p-8 sm:p-12 rounded-3xl bg-white/95 backdrop-blur-xl border border-[#F2B277]/40 shadow-xl text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FFF1E6] border border-[#F2B277]/50 flex items-center justify-center text-[#D96C00]">
            <GraduationCap className="w-7 h-7" />
          </div>
          <h1 className="font-scripture text-2xl sm:text-3xl font-bold text-[#6A2E00]">
            {bilingual("Các khóa học đang được chuẩn bị", "Courses are being prepared")}
          </h1>
          <p className="text-sm text-slate-700 max-w-md mx-auto">
            {bilingual(
              "Thông tin các khóa học sẽ sớm được cập nhật. Liên hệ S.A.M. để được thông báo khi khóa học mở đăng ký.",
              "Course details will be published soon. Contact S.A.M. to be notified when registration opens.",
            )}
          </p>
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 min-h-[48px] px-6 rounded-full bg-[#D96C00] hover:bg-[#BA5500] text-white text-sm font-semibold shadow-sm transition-colors"
          >
            <Mail className="w-4 h-4" />
            <span>{bilingual("Liên hệ S.A.M.", "Contact S.A.M.")}</span>
          </Link>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
