import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { apiFetch, ApiError } from "@/lib/api/client";
import { CertificateActions } from "./certificate-actions";

interface CertificateRecord {
  verificationCode: string;
  certificateNumber: string;
  studentName: string;
  courseTitle: string;
  instructorName: string;
  issuedAt: string;
}

async function getCertificate(code: string) {
  try {
    return await apiFetch<CertificateRecord>(`/courses/certificates/${encodeURIComponent(code)}`, { auth: false });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params;
  const certificate = await getCertificate(code).catch(() => null);
  return { title: certificate ? `Certificate | ${certificate.courseTitle} | SAM` : "Certificate | SAM" };
}

export default async function CertificatePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const certificate = await getCertificate(code);
  if (!certificate) notFound();

  const issued = new Intl.DateTimeFormat("vi-VN", { dateStyle: "long", timeZone: "UTC" }).format(new Date(certificate.issuedAt));
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-4 py-10 sm:px-8 sm:py-16 print:p-0">
      <article className="relative w-full border-2 border-amber-700/70 bg-[#FCFBF8] p-2 shadow-xl shadow-amber-950/10 sm:p-4 print:shadow-none">
        <div className="border border-amber-300/80 px-5 py-10 text-center sm:px-12 sm:py-16">
          <p className="text-xs font-bold uppercase tracking-[0.28em] text-amber-800">Spiritual Advance Ministry</p>
          <p aria-hidden="true" className="mt-5 text-amber-700">✦　†　✦</p>
          <h1 className="mt-5 font-scripture text-3xl font-bold tracking-wide text-primary-950 sm:text-5xl">Chứng Nhận Hoàn Thành</h1>
          <p className="mt-3 text-sm font-semibold uppercase tracking-[0.16em] text-slate-600">Certificate of Completion</p>
          <p className="mt-10 text-sm text-slate-700">Trân trọng chứng nhận rằng</p>
          <p className="mx-auto mt-3 max-w-3xl border-b border-amber-300 pb-3 font-scripture text-3xl font-bold text-primary-950 sm:text-4xl">{certificate.studentName}</p>
          <p className="mt-7 text-sm leading-relaxed text-slate-700">đã hoàn thành khóa học</p>
          <h2 className="mx-auto mt-2 max-w-3xl font-scripture text-2xl font-semibold leading-snug text-primary-900 sm:text-3xl">{certificate.courseTitle}</h2>
          <p className="mt-8 text-sm text-slate-700">Ngày cấp: <time dateTime={certificate.issuedAt}>{issued}</time></p>
          <div className="mx-auto mt-12 grid max-w-2xl gap-8 sm:grid-cols-2 sm:gap-12">
            <div className="border-t border-slate-400 pt-2"><p className="font-semibold text-slate-900">{certificate.instructorName}</p><p className="mt-1 text-xs text-slate-600">Giảng viên / Instructor</p></div>
            <div className="border-t border-slate-400 pt-2"><p className="font-semibold text-slate-900">{certificate.certificateNumber}</p><p className="mt-1 text-xs text-slate-600">Mã chứng nhận / Certificate number</p></div>
          </div>
        </div>
      </article>
      <p className="mt-4 break-all text-center text-xs text-slate-600 print:hidden">Mã xác minh: {certificate.verificationCode}</p>
      <CertificateActions />
    </main>
  );
}
