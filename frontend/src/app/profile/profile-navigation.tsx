"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GraduationCap, KeyRound } from "lucide-react";
import { cn } from "@/lib/cn";
import { useLanguage } from "@/lib/i18n/language-context";

const items = [
  { href: "/profile", labelVi: "Lịch sử khóa học", labelEn: "Course history", icon: GraduationCap },
  { href: "/profile/password", labelVi: "Đổi mật khẩu", labelEn: "Change password", icon: KeyRound },
];

export function ProfileNavigation() {
  const pathname = usePathname();
  const { isEn, bilingual } = useLanguage();

  return (
    <nav aria-label={bilingual("Điều hướng hồ sơ", "Profile navigation")} className="mx-auto w-full max-w-6xl overflow-x-auto px-4 pt-3 sm:px-8">
      <div className="flex min-w-max border-b border-[#dfd5c9]">
        {items.map(({ href, labelVi, labelEn, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex min-h-12 items-center gap-2 border-b-2 px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-700",
                active ? "border-amber-700 text-primary-950" : "border-transparent text-slate-700 hover:border-amber-400 hover:text-primary-900",
              )}
            >
              <Icon aria-hidden="true" className={cn("size-4 shrink-0", active ? "text-amber-800" : "text-slate-600")} />
              {isEn ? labelEn : labelVi}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
