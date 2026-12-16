"use client";

import { useEffect, useMemo, useState } from "react";
import { Award, BookOpenCheck, CirclePlus, LoaderCircle, Save, Users } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api/client";
import { useLanguage } from "@/lib/i18n/language-context";
import type { Lesson } from "@/lib/api/courses";

interface AdminQuestion {
  id?: string;
  prompt: string;
  options: string[];
  correctOptionIndex: number;
  explanation?: string | null;
}

interface AdminAssessment {
  id: string;
  scope: "lesson" | "final";
  lessonId: string | null;
  title: string;
  passingScore: number;
  maxAttempts: number | null;
  isPublished: boolean;
  version: number;
  questions: AdminQuestion[];
}

interface AssessmentDraft {
  title: string;
  passingScore: string;
  maxAttempts: string;
  questions: AdminQuestion[];
}

interface EnrollmentRecord {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  status: "in_progress" | "completed";
  startedAt: string;
  lastAccessedAt: string;
  completedAt: string | null;
  completedLessons: number;
  totalLessons: number;
  percentComplete: number;
  certificate: { verificationCode: string; certificateNumber: string } | null;
}

const fieldClass = "min-h-12 w-full rounded-xl border border-[#b9a590] bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700";
const areaClass = "min-h-24 w-full rounded-xl border border-[#b9a590] bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700";

function emptyDraft(title: string): AssessmentDraft {
  return { title, passingScore: "70", maxAttempts: "", questions: [{ prompt: "", options: ["", ""], correctOptionIndex: 0 }] };
}

export function CourseAssessmentManager({ courseId, lessons }: { courseId: string; lessons: Lesson[] }) {
  const { bilingual } = useLanguage();
  const [assessments, setAssessments] = useState<AdminAssessment[]>([]);
  const [target, setTarget] = useState("final");
  const [draft, setDraft] = useState<AssessmentDraft>(() => emptyDraft("Thi cuối khóa"));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const selected = useMemo(() => target === "final"
    ? assessments.find((assessment) => assessment.scope === "final")
    : assessments.find((assessment) => assessment.scope === "lesson" && assessment.lessonId === target.slice("lesson:".length)), [assessments, target]);
  const targetLesson = target.startsWith("lesson:") ? lessons.find(({ id }) => id === target.slice("lesson:".length)) : undefined;

  useEffect(() => {
    const controller = new AbortController();
    apiFetch<AdminAssessment[]>(`/courses/admin/${encodeURIComponent(courseId)}/assessments`, { signal: controller.signal })
      .then(setAssessments)
      .catch((caught) => { if (!(caught instanceof DOMException && caught.name === "AbortError")) setError(caught instanceof ApiError ? caught.message : bilingual("Không thể tải bài kiểm tra.", "Unable to load assessments.")); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [courseId, bilingual]);

  useEffect(() => {
    if (selected) {
      setDraft({
        title: selected.title,
        passingScore: String(selected.passingScore),
        maxAttempts: selected.maxAttempts === null ? "" : String(selected.maxAttempts),
        questions: selected.questions.map((question) => ({ ...question, options: [...question.options] })),
      });
    } else {
      setDraft(emptyDraft(target === "final" ? bilingual("Thi cuối khóa", "Final exam") : `${targetLesson?.title ?? "Bài học"} · ${bilingual("Kiểm tra", "Quiz")}`));
    }
    setMessage("");
  }, [selected, target, targetLesson?.title, bilingual]);

  function patchQuestion(index: number, patch: Partial<AdminQuestion>) {
    setDraft((current) => ({ ...current, questions: current.questions.map((question, at) => at === index ? { ...question, ...patch } : question) }));
  }

  async function saveAssessment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    setMessage("");
    const scope = target === "final" ? "final" : "lesson";
    try {
      const saved = await apiFetch<AdminAssessment>(`/courses/admin/${encodeURIComponent(courseId)}/assessments`, {
        method: "PUT",
        body: {
          scope,
          ...(scope === "lesson" ? { lessonId: target.slice("lesson:".length) } : {}),
          title: draft.title.trim(),
          passingScore: Number(draft.passingScore),
          maxAttempts: draft.maxAttempts.trim() ? Number(draft.maxAttempts) : null,
          questions: draft.questions.map(({ prompt, options, correctOptionIndex, explanation }) => ({ prompt: prompt.trim(), options: options.map((option) => option.trim()), correctOptionIndex, ...(explanation?.trim() ? { explanation: explanation.trim() } : {}) })),
        },
      });
      setAssessments((current) => [...current.filter((item) => item.id !== saved.id), saved]);
      setMessage(bilingual("Bài kiểm tra đã được lưu và mở cho học viên.", "Assessment saved and available to learners."));
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : bilingual("Không thể lưu bài kiểm tra.", "Unable to save this assessment."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-2xl border border-amber-200 bg-[#FCFBF8] p-4 sm:p-6">
      <header className="flex items-start gap-3 border-b border-amber-200/70 pb-4"><div className="rounded-xl bg-amber-100 p-2 text-amber-900"><BookIcon /></div><div><h2 className="font-scripture text-xl font-bold text-primary-950">{bilingual("Bài kiểm tra và thi cuối khóa", "Quizzes and final exam")}</h2><p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-700">{bilingual("Bài kiểm tra đã xuất bản sẽ là điều kiện bắt buộc trước khi mở bài kế tiếp. Học viên cần vượt qua bài thi cuối khóa để nhận chứng chỉ.", "Published lesson quizzes are required before the next lesson unlocks. Learners must pass the final exam to receive a certificate.")}</p></div></header>
      {loading ? <p role="status" className="flex min-h-28 items-center gap-2 text-sm text-slate-700"><LoaderCircle aria-hidden="true" className="size-4 animate-spin" />{bilingual("Đang tải…", "Loading…")}</p> : <>
        <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <label className="text-sm font-semibold text-slate-800">{bilingual("Chỉnh sửa bài", "Edit assessment")}
            <select className={`${fieldClass} mt-1.5`} value={target} onChange={(event) => setTarget(event.target.value)}>
              <option value="final">{bilingual("Thi cuối khóa", "Final exam")}{assessments.some((item) => item.scope === "final") ? " · ✓" : ""}</option>
              {lessons.map((lesson, index) => <option key={lesson.id} value={`lesson:${lesson.id}`}>{index + 1}. {lesson.title}{assessments.some((item) => item.scope === "lesson" && item.lessonId === lesson.id) ? " · ✓" : ""}</option>)}
            </select>
          </label>
          <p className="self-end rounded-xl border border-amber-200 bg-white p-3 text-xs leading-relaxed text-slate-700">{bilingual("Học viên có thể làm lại khi chưa đạt, theo số lượt bạn cấu hình. Sửa câu hỏi sẽ tạo phiên bản mới của bài kiểm tra.", "Learners may retry until they pass, within the attempt limit you set. Editing questions creates a new assessment version.")}</p>
        </div>

        <form onSubmit={(event) => void saveAssessment(event)} className="mt-5 space-y-5">
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_9rem_12rem]">
            <label className="text-sm font-semibold text-slate-800">{bilingual("Tên bài kiểm tra", "Assessment title")}<input required maxLength={200} className={`${fieldClass} mt-1.5`} value={draft.title} onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))} /></label>
            <label className="text-sm font-semibold text-slate-800">{bilingual("Điểm đạt (%)", "Passing score (%)")}<input required type="number" min={1} max={100} className={`${fieldClass} mt-1.5`} value={draft.passingScore} onChange={(event) => setDraft((current) => ({ ...current, passingScore: event.target.value }))} /></label>
            <label className="text-sm font-semibold text-slate-800">{bilingual("Số lượt tối đa", "Attempt limit")}<input type="number" min={1} max={100} placeholder={bilingual("Không giới hạn", "Unlimited")} className={`${fieldClass} mt-1.5`} value={draft.maxAttempts} onChange={(event) => setDraft((current) => ({ ...current, maxAttempts: event.target.value }))} /></label>
          </div>

          <ol className="space-y-4">
            {draft.questions.map((question, questionIndex) => <li key={question.id ?? questionIndex} className="rounded-xl border border-[#dfd5c9] bg-white p-4">
              <div className="flex items-center justify-between gap-3"><h3 className="text-sm font-bold text-primary-950">{bilingual(`Câu ${questionIndex + 1}`, `Question ${questionIndex + 1}`)}</h3>{draft.questions.length > 1 && <button type="button" onClick={() => setDraft((current) => ({ ...current, questions: current.questions.filter((_, index) => index !== questionIndex) }))} className="min-h-11 px-2 text-xs font-semibold text-rose-800 underline underline-offset-2">{bilingual("Xóa câu", "Remove question")}</button>}</div>
              <label className="mt-3 block text-sm font-semibold text-slate-800">{bilingual("Nội dung câu hỏi", "Question prompt")}<textarea required maxLength={1000} className={`${areaClass} mt-1.5`} value={question.prompt} onChange={(event) => patchQuestion(questionIndex, { prompt: event.target.value })} /></label>
              <fieldset className="mt-3"><legend className="text-sm font-semibold text-slate-800">{bilingual("Các lựa chọn · chọn đáp án đúng", "Options · select the correct answer")}</legend><div className="mt-2 space-y-2">
                {question.options.map((option, optionIndex) => <div key={optionIndex} className="flex items-center gap-2"><input type="radio" name={`correct-${target}-${questionIndex}`} aria-label={bilingual(`Đáp án ${optionIndex + 1} là đúng`, `Option ${optionIndex + 1} is correct`)} checked={question.correctOptionIndex === optionIndex} onChange={() => patchQuestion(questionIndex, { correctOptionIndex: optionIndex })} className="size-4 accent-emerald-800" /><input required maxLength={500} className={fieldClass} aria-label={bilingual(`Lựa chọn ${optionIndex + 1}`, `Option ${optionIndex + 1}`)} value={option} onChange={(event) => patchQuestion(questionIndex, { options: question.options.map((value, index) => index === optionIndex ? event.target.value : value) })} />{question.options.length > 2 && <button type="button" onClick={() => patchQuestion(questionIndex, { options: question.options.filter((_, index) => index !== optionIndex), correctOptionIndex: question.correctOptionIndex >= optionIndex ? Math.max(0, question.correctOptionIndex - 1) : question.correctOptionIndex })} className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-lg text-sm font-bold text-slate-600 hover:bg-slate-100" aria-label={bilingual("Xóa lựa chọn", "Remove option")}>×</button>}</div>)}
              </div>{question.options.length < 6 && <button type="button" onClick={() => patchQuestion(questionIndex, { options: [...question.options, ""] })} className="mt-2 inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-primary-800 underline underline-offset-2"><CirclePlus aria-hidden="true" className="size-4" />{bilingual("Thêm lựa chọn", "Add option")}</button>}</fieldset>
              <label className="mt-3 block text-sm font-semibold text-slate-800">{bilingual("Giải thích sau khi nộp (tùy chọn)", "Explanation after submission (optional)")}<textarea maxLength={1000} className={`${areaClass} mt-1.5 min-h-20`} value={question.explanation ?? ""} onChange={(event) => patchQuestion(questionIndex, { explanation: event.target.value })} /></label>
            </li>)}
          </ol>
          {draft.questions.length < 100 && <button type="button" onClick={() => setDraft((current) => ({ ...current, questions: [...current.questions, { prompt: "", options: ["", ""], correctOptionIndex: 0 }] }))} className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-amber-300 bg-white px-4 text-sm font-semibold text-primary-900 hover:bg-amber-50"><CirclePlus aria-hidden="true" className="size-4" />{bilingual("Thêm câu hỏi", "Add question")}</button>}
          {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900">{error}</p>}
          {message && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-950">{message}</p>}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-amber-200/70 pt-4"><p className="text-xs text-slate-600">{selected ? bilingual(`Phiên bản hiện tại: ${selected.version}`, `Current version: ${selected.version}`) : bilingual("Chưa có bài kiểm tra cho mục này.", "No assessment has been configured here yet.")}</p><button type="submit" disabled={saving || !draft.title.trim()} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-amber-500/40 bg-indigo-950 px-5 text-sm font-semibold text-white hover:bg-indigo-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 disabled:cursor-wait disabled:opacity-60">{saving ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : <Save aria-hidden="true" className="size-4" />}{saving ? bilingual("Đang lưu…", "Saving…") : bilingual("Lưu và xuất bản", "Save and publish")}</button></div>
        </form>
      </>}
    </section>
  );
}

function BookIcon() {
  return <BookOpenCheck aria-hidden="true" className="size-5" />;
}

export function CourseEnrollmentManager({ courseId }: { courseId: string }) {
  const { bilingual } = useLanguage();
  const [records, setRecords] = useState<EnrollmentRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    apiFetch<{ total: number; enrollments: EnrollmentRecord[] }>(`/courses/admin/${encodeURIComponent(courseId)}/enrollments`, { signal: controller.signal })
      .then((response) => { setRecords(response.enrollments); setTotal(response.total); })
      .catch((caught) => { if (!(caught instanceof DOMException && caught.name === "AbortError")) setError(caught instanceof ApiError ? caught.message : bilingual("Không thể tải hồ sơ học viên.", "Unable to load learner records.")); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [courseId, bilingual]);

  return <section className="overflow-hidden rounded-2xl border border-amber-200 bg-white">
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-200 bg-[#FCFBF8] px-4 py-4 sm:px-6"><div className="flex items-center gap-2.5"><Users aria-hidden="true" className="size-5 text-primary-800" /><div><h2 className="font-scripture text-xl font-bold text-primary-950">{bilingual("Hồ sơ học viên", "Learner records")}</h2><p className="mt-0.5 text-xs text-slate-600">{bilingual("Theo dõi ghi danh, tiến độ và chứng chỉ", "Enrollment, progress, and certificate tracking")}</p></div></div><span className="rounded-full border border-amber-300 bg-amber-100 px-3 py-1 text-xs font-bold text-amber-950">{total}</span></header>
    {loading ? <p role="status" className="flex min-h-28 items-center gap-2 px-5 text-sm text-slate-700"><LoaderCircle aria-hidden="true" className="size-4 animate-spin" />{bilingual("Đang tải…", "Loading…")}</p> : error ? <p role="alert" className="m-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">{error}</p> : records.length === 0 ? <p className="p-6 text-sm text-slate-700">{bilingual("Chưa có học viên ghi danh khóa này.", "No learners have enrolled in this course yet.")}</p> : <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-[#FCFBF8] text-xs uppercase tracking-wide text-slate-600"><tr><th className="px-4 py-3">{bilingual("Học viên", "Learner")}</th><th className="px-4 py-3">{bilingual("Tiến độ", "Progress")}</th><th className="px-4 py-3">{bilingual("Truy cập gần nhất", "Last activity")}</th><th className="px-4 py-3">{bilingual("Trạng thái", "Status")}</th><th className="px-4 py-3">{bilingual("Chứng chỉ", "Certificate")}</th></tr></thead><tbody className="divide-y divide-[#eee5da]">{records.map((record) => <tr key={record.id}><td className="px-4 py-3"><p className="font-semibold text-primary-950">{record.fullName}</p><p className="text-xs text-slate-600">{record.email}</p></td><td className="px-4 py-3"><p className="font-semibold tabular-nums">{record.percentComplete}%</p><p className="text-xs text-slate-600">{record.completedLessons}/{record.totalLessons} {bilingual("bài học", "lessons")}</p></td><td className="px-4 py-3 text-slate-700">{new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(record.lastAccessedAt))}</td><td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${record.status === "completed" ? "bg-emerald-100 text-emerald-900" : "bg-amber-100 text-amber-950"}`}>{record.status === "completed" ? bilingual("Hoàn thành", "Complete") : bilingual("Đang học", "In progress")}</span></td><td className="px-4 py-3">{record.certificate ? <a href={`/certificates/${record.certificate.verificationCode}`} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-primary-800 underline underline-offset-2"><Award aria-hidden="true" className="size-4" />{record.certificate.certificateNumber}</a> : <span className="text-slate-500">—</span>}</td></tr>)}</tbody></table></div>}
  </section>;
}
