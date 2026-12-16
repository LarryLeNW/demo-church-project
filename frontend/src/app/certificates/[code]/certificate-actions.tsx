"use client";

import { Printer } from "lucide-react";
import { useLanguage } from "@/lib/i18n/language-context";

export function CertificateActions() {
  const { bilingual } = useLanguage();
  return (
    <button type="button" onClick={() => window.print()} className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-xl border border-amber-500/40 bg-indigo-950 px-5 text-sm font-semibold text-white hover:bg-indigo-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 print:hidden">
      <Printer aria-hidden="true" className="size-4" />{bilingual("In / Lưu PDF", "Print / Save as PDF")}
    </button>
  );
}
