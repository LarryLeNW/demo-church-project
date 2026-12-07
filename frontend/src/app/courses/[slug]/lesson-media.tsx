import { useState } from "react";
import { ExternalLink, FileText, Play } from "lucide-react";
import { useLanguage } from "@/lib/i18n/language-context";
import { cn } from "@/lib/cn";
import type { Lesson } from "@/lib/api/courses";

const localOrigin = "https://sam.invalid";

function lessonLink(value: string | null) {
  if (!value || /[\\\u0000-\u001f]/.test(value)) return null;

  const source = value.trim();
  if (source.startsWith("//")) return null;
  if (!source.startsWith("/") && !/^https?:\/\//i.test(source)) return null;
  if (!URL.canParse(source, localOrigin)) return null;
  if (source.startsWith("/") && new URL(source, localOrigin).origin !== localOrigin) return null;
  return source;
}

export function getLessonMaterials(lesson: Lesson) {
  return {
    video: lessonLink(lesson.videoUrl),
    guide: lessonLink(lesson.studyGuidePdfUrl),
    scripture: lesson.scriptureReference?.trim(),
    questions: lesson.discussionQuestions?.filter((question) => question.trim()) ?? [],
  };
}

function youtubeId(url: URL) {
  const [section, id] = url.pathname.split("/").filter(Boolean);
  let candidate: string | null | undefined;
  if (url.hostname === "youtu.be") {
    candidate = section;
  } else if (["youtube.com", "www.youtube.com", "m.youtube.com", "www.youtube-nocookie.com"].includes(url.hostname)) {
    candidate = section === "watch" ? url.searchParams.get("v") : id;
    if (section !== "watch" && section !== "embed" && section !== "shorts") return null;
  }
  return candidate && /^[\w-]{11}$/.test(candidate) ? candidate : null;
}

function LessonVideo({ source, title }: { source: string; title: string }) {
  const { bilingual } = useLanguage();
  const [failed, setFailed] = useState(false);
  const url = new URL(source, localOrigin);
  const youtube = youtubeId(url);
  const openUrl = youtube ? `https://www.youtube.com/watch?v=${youtube}` : source;

  if (youtube) {
    return (
      <>
        <iframe
          title={title}
          src={`https://www.youtube-nocookie.com/embed/${youtube}`}
          allow="fullscreen; picture-in-picture; encrypted-media"
          allowFullScreen
          className="block aspect-video w-full rounded-2xl bg-slate-950"
        />
        <a href={openUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center gap-2 text-sm font-medium text-primary-800 underline underline-offset-4">
          {bilingual("Mở trên YouTube", "Open on YouTube")}
          <ExternalLink aria-hidden="true" className="size-4 shrink-0" />
        </a>
      </>
    );
  }

  if (/\.(mp4|webm)$/i.test(url.pathname) && !failed) {
    return (
      <video
        aria-label={title}
        controls
        playsInline
        preload="metadata"
        src={source}
        onError={() => setFailed(true)}
        className="block aspect-video w-full rounded-2xl bg-slate-950 object-contain"
      />
    );
  }

  return (
    <div className="rounded-xl border border-amber-200 bg-white p-4 sm:px-6">
      {failed && <p role="status" className="mb-1 text-sm">{bilingual("Không phát được video tại đây.", "This video could not play here.")}</p>}
      <a href={openUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center gap-2 text-sm font-medium text-primary-800 underline underline-offset-4">
        <Play aria-hidden="true" className="size-4 shrink-0" />
        {bilingual("Mở video trong tab mới", "Open video in a new tab")}
        <ExternalLink aria-hidden="true" className="size-4 shrink-0" />
      </a>
    </div>
  );
}

function LessonDocument({ source }: { source: string }) {
  const { bilingual } = useLanguage();
  const label = bilingual("Tài liệu bài học", "Lesson document");
  const uploadedPdf = /^\/uploads\/media\/[a-f0-9-]{36}\.pdf(?:[?#].*)?$/i.test(source);

  return (
    <div className="overflow-hidden rounded-xl border border-amber-200 bg-white">
      <div className="flex min-h-14 flex-wrap items-center justify-between gap-x-3 px-4 sm:px-5">
        <span className="inline-flex items-center gap-2 text-sm font-semibold">
          <FileText aria-hidden="true" className="size-4 shrink-0 text-primary-800" />
          {label}
        </span>
        <a href={source} target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center gap-2 text-sm font-medium text-primary-800 underline underline-offset-4">
          {bilingual("Mở trong tab mới", "Open in a new tab")}
          <ExternalLink aria-hidden="true" className="size-4 shrink-0" />
        </a>
      </div>
      {uploadedPdf && (
        <iframe title={label} src={source} className="hidden h-[min(65dvh,42rem)] min-h-96 w-full border-t border-amber-100 bg-amber-50 sm:block" />
      )}
    </div>
  );
}

export function LessonMedia({ video, guide, title }: { video: string | null; guide: string | null; title: string }) {
  const { bilingual } = useLanguage();
  const [showDocument, setShowDocument] = useState(false);

  return (
    <div className="space-y-3">
      {video && guide && (
        <div role="group" aria-label={bilingual("Nội dung bài học", "Lesson material")} className="inline-flex max-w-full flex-wrap gap-1 rounded-xl bg-[#f2ebe1] p-1">
          {[
            { document: false, label: "Video", icon: Play },
            { document: true, label: bilingual("Tài liệu", "Document"), icon: FileText },
          ].map(({ document, label, icon: Icon }) => (
            <button
              key={label}
              type="button"
              aria-pressed={showDocument === document}
              onClick={() => setShowDocument(document)}
              className={cn(
                "inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-lg px-3.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700",
                showDocument === document ? "bg-white text-primary-950 shadow-xs" : "text-[#604d3e] hover:bg-[#e8dccd]",
              )}
            >
              <Icon aria-hidden="true" className="size-4 shrink-0" />
              {label}
            </button>
          ))}
        </div>
      )}
      {video && !showDocument ? <LessonVideo source={video} title={title} /> : guide && <LessonDocument source={guide} />}
    </div>
  );
}
