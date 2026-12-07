import type { ReactNode } from "react";
import { PublicHeader } from "@/components/public-header";
import { PublicFooter } from "@/components/public-footer";
import { CourseProgressProvider } from "./course-progress";

export default function CoursesLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#FBF9F5] text-slate-900">
      <PublicHeader />
      <CourseProgressProvider>{children}</CourseProgressProvider>
      <PublicFooter />
    </div>
  );
}
