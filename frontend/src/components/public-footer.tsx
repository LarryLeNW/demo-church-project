"use client";

import React from "react";
import Link from "next/link";
import { SAM_LOGO_DATA_URL } from "@/lib/sam-logo";
import { useLanguage } from "@/lib/i18n/language-context";
import { Mail } from "lucide-react";
import { FacebookIcon } from "@/components/ui/facebook-icon";
import { SAM_EMAIL, SAM_FACEBOOK_NAME } from "@/lib/sam-contact";

export function PublicFooter() {
  const { bilingual } = useLanguage();

  return (
    <footer className="bg-[#FFF6EE]/95 backdrop-blur-xl border-t border-[#F2B277]/30 py-4 sm:py-5 text-[#6A2E00]/80 text-xs mt-auto">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 md:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
        {/* Left: Brand & Copyright */}
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 sm:gap-3 text-xs">
          <Link href="/" className="inline-flex items-center gap-2 group">
            <img
              src={SAM_LOGO_DATA_URL}
              alt="Spiritual Advance Ministry"
              className="w-6 h-6 object-contain shrink-0 group-hover:scale-105 transition-transform"
            />
            <span className="font-serif font-bold text-[#6A2E00] text-sm tracking-tight">
              Spiritual Advance Ministry
            </span>
          </Link>
          <span className="text-[#F2B277] hidden sm:inline">•</span>
          <span className="text-[11px] text-[#6A2E00]/70 font-serif">
            © {new Date().getFullYear()} SAM. {bilingual("Bảo lưu mọi quyền.", "All rights reserved.")}
          </span>
        </div>

        {/* Right: Thông tin liên hệ chính thức */}
        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-3 sm:gap-4 text-[11px]">
          <a
            href={`mailto:${SAM_EMAIL}`}
            className="inline-flex items-center gap-1 min-h-[44px] text-[#6A2E00]/80 hover:text-[#D96C00] transition-colors"
          >
            <Mail className="w-3.5 h-3.5 text-[#D96C00] shrink-0" />
            <span>{SAM_EMAIL}</span>
          </a>
          <span className="inline-flex items-center gap-1 text-[#6A2E00]/80">
            <FacebookIcon className="w-3.5 h-3.5 text-[#D96C00] shrink-0" />
            <span>{SAM_FACEBOOK_NAME}</span>
          </span>
        </div>
      </div>
    </footer>
  );
}
