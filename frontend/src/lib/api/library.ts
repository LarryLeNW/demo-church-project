// Types & nhãn hiển thị khớp với entity LibraryResource của backend (backend/src/library).

export type LibraryResourceType = "book" | "video";

export type LibraryCategory = "theology" | "discipleship" | "habits" | "leadership";

export interface LibraryResource {
  id: string;
  type: LibraryResourceType;
  titleVi: string;
  titleEn: string | null;
  descriptionVi: string | null;
  descriptionEn: string | null;
  author: string;
  authorRoleVi: string | null;
  authorRoleEn: string | null;
  category: LibraryCategory;
  coverUrl: string | null;
  fileUrl: string | null;
  videoUrl: string | null;
  pages: number | null;
  fileSize: string | null;
  format: string | null;
  /** Thời lượng video tính bằng giây. */
  duration: number | null;
  isPublished: boolean;
  orderIndex: number;
  createdAt: string;
  updatedAt: string;
}

export const LIBRARY_CATEGORY_LABELS: Record<LibraryCategory, { vi: string; en: string }> = {
  theology: { vi: "Giải Kinh & Thần Học", en: "Biblical Exegesis" },
  discipleship: { vi: "Môn Đồ Hóa Căn Bản", en: "Discipleship Life" },
  habits: { vi: "Thói Quen Thuộc Linh", en: "Spiritual Disciplines" },
  leadership: { vi: "Lãnh Đạo Mục Vụ", en: "Pastoral Leadership" },
};

export const LIBRARY_TYPE_LABELS: Record<LibraryResourceType, { vi: string; en: string }> = {
  book: { vi: "Sách", en: "Book" },
  video: { vi: "Video", en: "Video" },
};

/** Định dạng thời lượng video (giây) thành "42:15" hoặc "1:05:30". */
export function formatVideoDuration(seconds: number | null): string {
  const total = Math.max(0, Math.round(seconds ?? 0));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/** Chuyển "42:15" / "1:05:30" / "45" (phút) thành số giây. Trả về null nếu không hợp lệ. */
export function parseVideoDuration(input: string): number | null {
  const value = input.trim();
  if (!value) return null;
  const parts = value.split(":").map((p) => Number(p));
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) return null;
  if (parts.length === 1) return Math.round(parts[0] * 60);
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return null;
}
