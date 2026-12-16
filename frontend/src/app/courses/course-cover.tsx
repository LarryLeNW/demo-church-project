"use client";

import { useState } from "react";
import Image from "next/image";
import { BookOpen } from "lucide-react";
import type { CourseCategory } from "@/lib/api/courses";

const categoryCover: Record<CourseCategory, string> = {
  discipleship: "/ministry/devotional-bible.jpg",
  theology: "/ministry/biblical-teaching.jpg",
  sunday_school: "/ministry/bible-study-pews.jpg",
  sermon_archive: "/ministry/worship-light.jpg",
  leadership: "/ministry/practical-training.jpg",
  marriage_family: "/ministry/small-group-hands.jpg",
  youth: "/ministry/outreach.jpg",
};

export function CourseCover({ thumbnail, category }: { thumbnail: string | null; category: CourseCategory }) {
  const [failedThumbnail, setFailedThumbnail] = useState<string>();
  const fallback = categoryCover[category] ?? categoryCover.discipleship;
  const source = thumbnail && failedThumbnail !== thumbnail ? thumbnail : fallback;

  return (
    <>
      <BookOpen aria-hidden="true" className="size-10" />
      <Image
        key={source}
        src={source}
        alt=""
        fill
        sizes="(min-width: 1280px) 390px, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
        className="object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[1.035]"
        onError={(event) => {
          if (source === fallback) event.currentTarget.hidden = true;
          else setFailedThumbnail(source);
        }}
      />
    </>
  );
}
