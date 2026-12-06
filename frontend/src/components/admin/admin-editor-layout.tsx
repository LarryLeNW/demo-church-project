import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BentoCard } from "@/components/ui/bento-card";

interface AdminEditorLayoutProps {
  title: string;
  backHref: string;
  backLabel: string;
  children: ReactNode;
}

export function AdminEditorLayout({ title, backHref, backLabel, children }: AdminEditorLayoutProps) {
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div>
        <Link href={backHref} className="inline-flex min-h-12 items-center gap-2 text-sm font-semibold text-primary-800 hover:underline">
          <ArrowLeft aria-hidden="true" className="size-4" />
          {backLabel}
        </Link>
        <h1 className="font-scripture text-2xl font-bold text-slate-900 sm:text-3xl">{title}</h1>
      </div>
      <BentoCard className="space-y-5 p-4 sm:p-6">
        {children}
      </BentoCard>
    </div>
  );
}
