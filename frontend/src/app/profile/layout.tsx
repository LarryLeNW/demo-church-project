"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { PublicHeader } from "@/components/public-header";
import { PublicFooter } from "@/components/public-footer";
import { useAuth } from "@/lib/auth-context";
import { useLanguage } from "@/lib/i18n/language-context";
import { ProfileNavigation } from "./profile-navigation";

export default function ProfileLayout({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();
  const { bilingual } = useLanguage();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace(`/login?next=${encodeURIComponent("/profile")}`);
    }
  }, [isLoading, user, router]);

  if (isLoading || !user) {
    return (
      <main role="status" className="flex min-h-screen items-center justify-center gap-3 bg-[#FBF9F5] px-4 text-sm font-medium text-slate-700">
        <LoaderCircle aria-hidden="true" className="size-5 animate-spin text-primary-800" />
        {bilingual("Đang mở hồ sơ học tập…", "Opening your learning profile…")}
      </main>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FBF9F5] text-slate-900">
      <PublicHeader />
      <ProfileNavigation />
      <div className="flex-1">{children}</div>
      <PublicFooter />
    </div>
  );
}
