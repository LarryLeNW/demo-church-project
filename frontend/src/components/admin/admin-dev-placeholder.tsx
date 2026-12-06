"use client";

import React from "react";
import Link from "next/link";
import { useLanguage } from "@/lib/i18n/language-context";
import { TactileButton } from "@/components/ui/tactile-button";
import { ArrowLeft, Globe, Layers, type LucideIcon } from "lucide-react";

interface AdminDevPlaceholderProps {
  titleVi?: string;
  titleEn?: string;
  icon?: LucideIcon;
}

export function AdminDevPlaceholder({
  titleVi,
  titleEn,
  icon: Icon = Layers,
}: AdminDevPlaceholderProps) {
  const { isEn, bilingual } = useLanguage();
  const title = isEn ? titleEn : titleVi;

  return (
    <div className="min-h-[60vh] flex items-center justify-center py-10 px-4 animate-fade-in">
      <div className="max-w-lg w-full bg-white rounded-3xl border border-amber-200/90 shadow-md p-8 sm:p-10 text-center space-y-6">
        {/* Top Icon Badge */}
        <div className="flex justify-center">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200/80 shadow-xs flex items-center justify-center text-primary-700 animate-holy-breathe">
            <Icon aria-hidden="true" className="w-8 h-8" />
          </div>
        </div>

        <div className="space-y-2">
          {title && (
            <h1 className="font-scripture text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              {title}
            </h1>
          )}
          <p className="text-sm text-slate-600">
            {bilingual("Đang phát triển", "Under development")}
          </p>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link href="/dashboard" className="w-full sm:w-auto">
            <TactileButton variant="primary" size="md" className="w-full justify-center">
              <ArrowLeft className="w-4 h-4 mr-1.5" />
              <span>{isEn ? "Back to Dashboard" : "Về Bảng Điều Khiển"}</span>
            </TactileButton>
          </Link>
          <Link href="/" target="_blank" className="w-full sm:w-auto">
            <TactileButton variant="secondary" size="md" className="w-full justify-center">
              <Globe className="w-4 h-4 mr-1.5" />
              <span>{isEn ? "Live Website" : "Xem Trang Chủ"}</span>
            </TactileButton>
          </Link>
        </div>
      </div>
    </div>
  );
}
