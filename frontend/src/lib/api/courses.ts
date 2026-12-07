// Types & nhãn hiển thị khớp với entity Course / Lesson của backend (backend/src/courses).

export type CourseCategory =
  | "discipleship"
  | "theology"
  | "sunday_school"
  | "sermon_archive"
  | "leadership"
  | "marriage_family"
  | "youth";

export type CourseLanguage = "vi" | "en" | "bilingual";

export interface Lesson {
  id: string;
  courseId: string;
  title: string;
  slug: string;
  videoUrl: string | null;
  duration: number;
  scriptureReference: string | null;
  studyGuidePdfUrl: string | null;
  discussionQuestions: string[] | null;
  orderIndex: number;
  createdAt: string;
}

export interface Course {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  thumbnailUrl: string | null;
  category: CourseCategory;
  language: CourseLanguage;
  instructorName: string;
  isPublished: boolean;
  orderIndex: number;
  lessons: Lesson[];
  createdAt: string;
  updatedAt: string;
}

/** Item trả về từ GET /courses (có thêm số bài học và tổng thời lượng). */
export interface CourseListItem extends Course {
  lessonsCount: number;
  totalDuration: number;
}

export function courseHref(slug: string, lessonId?: string) {
  const path = `/courses/${encodeURIComponent(slug)}`;
  return lessonId ? `${path}?${new URLSearchParams({ lesson: lessonId })}` : path;
}

export const COURSE_CATEGORY_LABELS: Record<CourseCategory, { vi: string; en: string }> = {
  discipleship: { vi: "Môn Đồ Hóa", en: "Discipleship" },
  theology: { vi: "Thần Học", en: "Theology" },
  sunday_school: { vi: "Trường Chúa Nhật", en: "Sunday School" },
  sermon_archive: { vi: "Kho Bài Giảng", en: "Sermon Archive" },
  leadership: { vi: "Đào Tạo Lãnh Đạo", en: "Leadership" },
  marriage_family: { vi: "Hôn Nhân & Gia Đình", en: "Marriage & Family" },
  youth: { vi: "Thanh Thiếu Niên", en: "Youth" },
};

export const COURSE_LANGUAGE_LABELS: Record<CourseLanguage, { vi: string; en: string }> = {
  vi: { vi: "Tiếng Việt", en: "Vietnamese" },
  en: { vi: "Tiếng Anh", en: "English" },
  bilingual: { vi: "Song ngữ Anh - Việt", en: "Bilingual EN - VI" },
};

/** Định dạng thời lượng (giây) thành "1g 25p" / "1h 25m". */
export function formatDuration(seconds: number, isEn: boolean): string {
  const totalMinutes = Math.round((seconds || 0) / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return isEn ? `${minutes}m` : `${minutes}p`;
  return isEn ? `${hours}h ${minutes}m` : `${hours}g ${minutes}p`;
}
