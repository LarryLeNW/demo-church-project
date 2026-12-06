import type { PaginatedResponse } from "@/components/admin/pagination-bar";

export const PUBLIC_TRAFFIC_PAGES: Record<string, readonly [string, string]> = {
  "/": ["Trang chủ", "Home"],
  "/about": ["Giới thiệu", "About"],
  "/isomvn": ["ISOM Việt Nam", "ISOM Vietnam"],
  "/courses": ["Khóa học", "Courses"],
  "/library": ["Thư viện", "Library"],
  "/give": ["Dâng hiến", "Giving"],
  "/contact": ["Liên hệ", "Contact"],
};

export interface TrafficUser {
  userId: string;
  fullName: string;
  activeSeconds: number;
  lastSeenAt: string;
}

export interface TrafficReport {
  pageViews: number;
  sessions: number;
  activeUsers: number;
  activeSeconds: number;
  daily: Array<{ day: string; pageViews: number; activeSeconds: number }>;
  topPages: Array<{ path: string; pageViews: number }>;
  users: PaginatedResponse<TrafficUser>;
}
