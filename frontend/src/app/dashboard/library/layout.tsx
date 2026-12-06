"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { useLanguage } from "@/lib/i18n/language-context";

export default function LibraryManagementLayout({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { bilingual } = useLanguage();

  if (user?.role === "admin") return children;

  return (
    <section className="space-y-2 rounded-xl border border-amber-200/80 bg-white p-5">
      <h1 className="font-scripture text-xl font-bold text-slate-900">
        {bilingual("Quản lý thư viện", "Library management")}
      </h1>
      <p className="text-sm text-slate-600">
        {bilingual("Trang này dành cho tài khoản quản trị viên.", "This page requires an administrator account.")}
      </p>
      <Link href="/library" className="inline-flex min-h-12 items-center text-sm font-semibold text-primary-800 hover:underline">
        {bilingual("Mở thư viện công khai", "Open the public library")}
      </Link>
    </section>
  );
}
