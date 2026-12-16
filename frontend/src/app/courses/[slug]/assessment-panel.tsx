"use client";

import { useState } from "react";
import { Award, CheckCircle2, CircleAlert, LoaderCircle } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api/client";
import { useLanguage } from "@/lib/i18n/language-context";

export interface LearnerAssessment {
  id: string;
  scope: "lesson" | "final";
  lessonId: string | null;
  title: string;
  passingScore: number;
  maxAttempts: number | null;
  version: number;
  questions: Array<{ id: string; prompt: string; options: string[] }>;
  attemptCount: number;
  attemptsRemaining: number | null;
  passed: boolean;
  attempts: Array<{ attemptNumber: number; scorePercent: number; passed: boolean; submittedAt: string }>;
}

interface AssessmentResult {
  attemptNumber: number;
  scorePercent: number;
  passed: boolean;
  passingScore: number;
}

export function AssessmentPanel({ assessment, onSubmitted }: {
  assessment: LearnerAssessment;
  onSubmitted: () => void;
}) {
  const { bilingual } = useLanguage();
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<AssessmentResult | null>(null);
  const canAttempt = !assessment.passed && (assessment.attemptsRemaining === null || assessment.attemptsRemaining > 0);
  const allAnswered = assessment.questions.every((question) => answers[question.id] !== undefined);

  async function submit() {
    if (!canAttempt || !allAnswered || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      const response = await apiFetch<AssessmentResult & { certificate?: unknown }>(`/courses/assessments/${assessment.id}/attempts`, {
        method: "POST",
        body: { answers: assessment.questions.map(({ id }) => ({ questionId: id, selectedOptionIndex: answers[id] })) },
      });
      setResult(response);
      setAnswers({});
      onSubmitted();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : bilingual("Không thể nộp bài kiểm tra.", "Unable to submit the assessment."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section aria-labelledby={`assessment-title-${assessment.id}`} className="rounded-2xl border border-amber-200 bg-[#FCFBF8] p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-amber-200/70 pb-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-amber-800">
            {assessment.scope === "final" ? bilingual("Thi cuối khóa", "Final exam") : bilingual("Kiểm tra bài học", "Lesson quiz")}
          </p>
          <h2 id={`assessment-title-${assessment.id}`} className="mt-1 font-scripture text-xl font-bold text-primary-950">{assessment.title}</h2>
          <p className="mt-1 text-sm text-slate-700">
            {bilingual(`Điểm đạt: ${assessment.passingScore}%`, `Passing score: ${assessment.passingScore}%`)}
            {assessment.attemptsRemaining !== null && ` · ${bilingual(`Còn ${assessment.attemptsRemaining} lượt`, `${assessment.attemptsRemaining} attempts left`)}`}
          </p>
        </div>
        {assessment.passed && <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-900"><CheckCircle2 aria-hidden="true" className="size-4" />{bilingual("Đã đạt", "Passed")}</span>}
      </div>

      {result && (
        <div role="status" className={`mt-4 flex items-start gap-3 rounded-xl border p-4 ${result.passed ? "border-emerald-200 bg-emerald-50 text-emerald-950" : "border-amber-200 bg-amber-50 text-amber-950"}`}>
          {result.passed ? <Award aria-hidden="true" className="mt-0.5 size-5 shrink-0" /> : <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />}
          <p className="text-sm font-medium leading-relaxed">
            {result.passed
              ? bilingual(`Bạn đạt ${result.scorePercent}%.`, `You passed with ${result.scorePercent}%.`)
              : bilingual(`Bạn đạt ${result.scorePercent}%, chưa đủ ${result.passingScore}% để qua bài.`, `You scored ${result.scorePercent}%; ${result.passingScore}% is required to pass.`)}
          </p>
        </div>
      )}

      {assessment.attempts.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2" aria-label={bilingual("Lịch sử làm bài", "Attempt history")}>
          {assessment.attempts.map((attempt) => (
            <span key={`${attempt.attemptNumber}-${attempt.scorePercent}`} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${attempt.passed ? "bg-emerald-100 text-emerald-900" : "bg-white text-slate-700 ring-1 ring-slate-200"}`}>
              {bilingual(`Lần ${attempt.attemptNumber}: ${attempt.scorePercent}%`, `Attempt ${attempt.attemptNumber}: ${attempt.scorePercent}%`)}
            </span>
          ))}
        </div>
      )}

      {assessment.passed ? (
        <p className="mt-4 text-sm leading-relaxed text-slate-700">{bilingual("Bài kiểm tra đã được hoàn thành. Tiến trình này được lưu trong hồ sơ học tập của bạn.", "This assessment is complete and recorded in your learning profile.")}</p>
      ) : !canAttempt ? (
        <p className="mt-4 rounded-xl border border-amber-200 bg-white p-4 text-sm text-slate-700">{bilingual("Bạn đã sử dụng hết số lượt làm bài cho phép.", "You have used all attempts allowed for this assessment.")}</p>
      ) : (
        <div className="mt-5 space-y-5">
          {assessment.questions.map((question, index) => (
            <fieldset key={question.id} className="min-w-0">
              <legend className="max-w-[70ch] text-sm font-semibold leading-relaxed text-primary-950">
                <span className="mr-1 text-amber-800">{index + 1}.</span>{question.prompt}
              </legend>
              <div className="mt-2 space-y-2">
                {question.options.map((option, optionIndex) => {
                  const checked = answers[question.id] === optionIndex;
                  return (
                    <label key={`${question.id}-${optionIndex}`} className={`flex min-h-12 cursor-pointer items-start gap-3 rounded-xl border px-3 py-3 text-sm leading-relaxed transition-colors ${checked ? "border-primary-700 bg-indigo-50 text-primary-950" : "border-[#dfd5c9] bg-white text-slate-800 hover:border-amber-400"}`}>
                      <input
                        type="radio"
                        name={`answer-${question.id}`}
                        checked={checked}
                        onChange={() => setAnswers((current) => ({ ...current, [question.id]: optionIndex }))}
                        className="mt-0.5 size-4 shrink-0 accent-indigo-900"
                      />
                      <span>{option}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ))}
          {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900">{error}</p>}
          <button
            type="button"
            disabled={!allAnswered || submitting}
            onClick={() => void submit()}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-amber-500/40 bg-indigo-950 px-5 text-sm font-semibold text-white shadow-md shadow-indigo-950/15 transition-colors hover:bg-indigo-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            {submitting && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}
            {submitting ? bilingual("Đang chấm bài…", "Submitting…") : bilingual("Nộp bài kiểm tra", "Submit assessment")}
          </button>
        </div>
      )}
    </section>
  );
}
