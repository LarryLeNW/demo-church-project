"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { useLanguage } from "@/lib/i18n/language-context";
import { apiFetch } from "@/lib/api/client";
import { cn } from "@/lib/cn";
import type { PaginatedResponse } from "@/components/admin/pagination-bar";
import type { TrafficReport } from "@/lib/api/traffic";
import { ArrowRight, ArrowUpRight, BookOpen, DollarSign, UserCheck } from "lucide-react";

interface CourseItem {
  id: string;
  title: string;
  createdAt: string;
}

interface UserItem {
  id: string;
  fullName: string;
  email: string;
  createdAt: string;
}

interface DonationSummary {
  year: number;
  totalAmount: number;
  uniqueDonorsCount: number;
  totalDonationsCount: number;
  recentDonations: Array<{
    id: string;
    donorName: string | null;
    amount: number;
    fundType: string;
    createdAt: string;
  }>;
}

export default function DashboardAdminPage() {
  const { user } = useAuth();
  const { isEn, bilingual } = useLanguage();
  const userId = user?.id;
  const isAdmin = user?.role === "admin";
  const coursesHref = isAdmin ? "/dashboard/courses" : "/courses";

  const [loading, setLoading] = useState(true);
  const [coursesTotal, setCoursesTotal] = useState<number | null>(null);
  const [usersTotal, setUsersTotal] = useState<number | null>(null);
  const [donationSummary, setDonationSummary] = useState<DonationSummary | null>(null);
  const [activeDisciples, setActiveDisciples] = useState<number | null>(null);
  const [traffic, setTraffic] = useState<TrafficReport | null>(null);
  const [recentUsers, setRecentUsers] = useState<UserItem[]>([]);
  const [recentCourses, setRecentCourses] = useState<CourseItem[]>([]);

  useEffect(() => {
    if (!userId) return;

    const controller = new AbortController();
    const { signal } = controller;
    setLoading(true);

    const loadDashboardData = async () => {
      const currentYear = new Date().getFullYear();
      const [coursesRes, usersRes, donationsRes, analyticsRes, trafficRes] = await Promise.allSettled([
        apiFetch<PaginatedResponse<CourseItem>>(`${isAdmin ? "/courses/admin/list" : "/courses"}?page=1&limit=5`, { auth: isAdmin, signal }),
        isAdmin ? apiFetch<PaginatedResponse<UserItem>>("/users?page=1&limit=5", { signal }) : null,
        isAdmin ? apiFetch<DonationSummary>(`/donations/admin/summary?year=${currentYear}`, { signal }) : null,
        isAdmin ? apiFetch<{ activeDisciples: number }>("/analytics/overview", { signal }) : null,
        isAdmin ? apiFetch<TrafficReport>("/analytics/traffic?days=7&page=1", { signal }) : Promise.resolve(null),
      ]);

      if (signal.aborted) return;

      setCoursesTotal(coursesRes.status === "fulfilled" ? coursesRes.value.total : null);
      setRecentCourses(coursesRes.status === "fulfilled" ? coursesRes.value.items : []);
      setUsersTotal(usersRes.status === "fulfilled" ? usersRes.value?.total ?? null : null);
      setRecentUsers(usersRes.status === "fulfilled" ? usersRes.value?.items ?? [] : []);
      setDonationSummary(donationsRes.status === "fulfilled" ? donationsRes.value : null);
      setActiveDisciples(analyticsRes.status === "fulfilled" ? analyticsRes.value?.activeDisciples ?? null : null);
      setTraffic(trafficRes.status === "fulfilled" ? trafficRes.value : null);
      setLoading(false);
    };

    void loadDashboardData();
    return () => controller.abort();
  }, [isAdmin, userId]);

  if (!user) return null;

  const locale = isEn ? "en-US" : "vi-VN";
  const counts = new Intl.NumberFormat(locale);
  const compactCounts = new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 });
  const activityDate = new Intl.DateTimeFormat(locale, { month: "short", day: "numeric" });
  const chartDate = new Intl.DateTimeFormat(locale, { month: "numeric", day: "numeric", timeZone: "UTC" });
  const currency = new Intl.NumberFormat(locale, { style: "currency", currency: "USD", maximumFractionDigits: 0 });
  const year = donationSummary?.year ?? new Date().getFullYear();

  const statCards = [
    {
      label: bilingual("Khóa học", "Courses"),
      value: coursesTotal === null ? "—" : counts.format(coursesTotal),
      sub: bilingual("Xem danh sách khóa học", "Browse courses"),
      icon: BookOpen,
      href: coursesHref,
      adminOnly: false,
    },
    {
      label: bilingual("Tín hữu", "Members"),
      value: usersTotal === null ? "—" : counts.format(usersTotal),
      sub: activeDisciples === null
        ? bilingual("Xem danh sách tín hữu", "Browse members")
        : bilingual(
          `${counts.format(activeDisciples)} môn đồ hoạt động`,
          `${counts.format(activeDisciples)} active ${activeDisciples === 1 ? "disciple" : "disciples"}`,
        ),
      icon: UserCheck,
      href: "/dashboard/users",
      adminOnly: true,
    },
    {
      label: bilingual(`Dâng hiến ${year}`, `Giving ${year}`),
      value: donationSummary ? currency.format(donationSummary.totalAmount) : "—",
      sub: donationSummary
        ? bilingual(
          `${counts.format(donationSummary.uniqueDonorsCount)} người dâng`,
          `${counts.format(donationSummary.uniqueDonorsCount)} ${donationSummary.uniqueDonorsCount === 1 ? "donor" : "donors"}`,
        )
        : bilingual("Xem báo cáo dâng hiến", "Open giving report"),
      icon: DollarSign,
      href: "/dashboard/giving",
      adminOnly: true,
    },
  ].filter((card) => isAdmin || !card.adminOnly);

  const recentFeed = [
    ...((isAdmin ? donationSummary : null)?.recentDonations?.slice(0, 2).map((donation) => ({
      id: `don-${donation.id}`,
      text: `${currency.format(Number(donation.amount))} · ${donation.donorName || bilingual("Tín hữu", "Member")}`,
      tag: bilingual("Dâng hiến", "Giving"),
      href: "/dashboard/giving",
      date: donation.createdAt,
      icon: DollarSign,
    })) ?? []),
    ...recentCourses.slice(0, 2).map((course) => ({
      id: `crs-${course.id}`,
      text: course.title,
      tag: bilingual("Khóa học", "Course"),
      href: coursesHref,
      date: course.createdAt,
      icon: BookOpen,
    })),
    ...(isAdmin ? recentUsers : []).slice(0, 2).map((member) => ({
      id: `usr-${member.id}`,
      text: member.fullName,
      tag: bilingual("Tài khoản", "Account"),
      href: "/dashboard/users",
      date: member.createdAt,
      icon: UserCheck,
    })),
  ].sort((a, b) => Date.parse(b.date) - Date.parse(a.date));

  const viewsPeak = Math.max(0, ...(traffic?.daily.map((day) => day.pageViews) ?? []));
  const activeSeconds = traffic?.activeSeconds ?? 0;
  const activeHours = Math.floor(activeSeconds / 3_600);
  const activeMinutes = Math.floor((activeSeconds % 3_600) / 60);
  const activeTime = activeHours > 0
    ? bilingual(`${counts.format(activeHours)} giờ ${activeMinutes} phút`, `${counts.format(activeHours)}h ${activeMinutes}m`)
    : bilingual(`${activeMinutes} phút ${activeSeconds % 60} giây`, `${activeMinutes}m ${activeSeconds % 60}s`);

  const trafficStats = traffic ? [
    { label: bilingual("Lượt xem", "Page views"), value: counts.format(traffic.pageViews) },
    { label: bilingual("Phiên truy cập", "Sessions"), value: counts.format(traffic.sessions) },
    { label: bilingual("Tài khoản hoạt động", "Active accounts"), value: counts.format(traffic.activeUsers) },
    { label: bilingual("Thời gian hoạt động", "Active time"), value: activeTime },
  ] : [];

  return (
    <div className="space-y-5 sm:space-y-6" aria-busy={loading}>
      <section
        aria-label={bilingual("Số liệu tổng quan", "Overview metrics")}
        className={cn(
          "grid divide-y divide-amber-100 rounded-2xl border border-amber-200/70 bg-white shadow-sm",
          isAdmin && "sm:grid-cols-3 sm:divide-x sm:divide-y-0",
        )}
      >
        {statCards.map(({ label, value, sub, icon: Icon, href }) => (
          <Link
            key={href}
            href={href}
            className="group relative grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,45%)] items-center gap-x-3 gap-y-1 px-4 py-3.5 transition-colors first:rounded-t-2xl last:rounded-b-2xl hover:bg-primary-50/60 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-primary-700 sm:flex sm:flex-col sm:items-stretch sm:gap-2 sm:px-5 sm:py-5 sm:first:rounded-t-none sm:first:rounded-l-2xl sm:last:rounded-b-none sm:last:rounded-r-2xl"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <Icon aria-hidden="true" className="size-4 shrink-0 text-primary-800" />
                <span className="text-sm font-medium text-slate-700">{label}</span>
              </div>
              <ArrowUpRight aria-hidden="true" className="hidden size-4 shrink-0 text-slate-500 group-hover:text-primary-800 sm:block" />
            </div>
            <div className="col-start-2 row-span-2 row-start-1 break-words text-right text-2xl font-semibold leading-tight tabular-nums text-slate-950 sm:text-left sm:text-3xl">
              {loading ? "…" : value}
            </div>
            <p className="text-xs text-slate-600">{sub}</p>
          </Link>
        ))}
      </section>

      <div className={isAdmin ? "grid items-start gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] xl:gap-6" : ""}>
        {isAdmin && (
          <section aria-labelledby="dashboard-traffic" className="min-w-0 rounded-2xl border border-amber-200/70 bg-white p-4 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
              <div>
                <h2 id="dashboard-traffic" className="font-scripture text-xl font-bold text-slate-900">
                  {bilingual("Lượt truy cập", "Website traffic")}
                </h2>
                <p className="mt-1 text-xs text-slate-600">{bilingual("7 ngày gần đây", "Last 7 days")}</p>
              </div>
              <Link href="/dashboard/traffic" className="inline-flex min-h-12 items-center gap-1.5 rounded-lg text-sm font-semibold text-primary-800 hover:underline focus-visible:outline-2 focus-visible:outline-primary-700">
                {bilingual("Xem báo cáo", "View report")}
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </div>

            {loading ? (
              <p role="status" className="py-12 text-sm text-slate-600">{bilingual("Đang tải số liệu…", "Loading traffic…")}</p>
            ) : traffic ? (
              <>
                <dl className="my-4 grid grid-cols-2 gap-x-4 gap-y-4 border-y border-amber-100 py-4 sm:grid-cols-4">
                  {trafficStats.map(({ label, value }) => (
                    <div key={label} className="min-w-0">
                      <dt className="text-xs text-slate-600">{label}</dt>
                      <dd className="mt-1 break-words text-lg font-semibold leading-tight tabular-nums text-slate-900">{value}</dd>
                    </div>
                  ))}
                </dl>
                {viewsPeak > 0 ? (
                  <figure className="rounded-xl bg-[#FBF9F5] px-3 pb-3 pt-4 sm:px-4">
                    <figcaption className="text-xs font-semibold text-slate-700">
                      {bilingual("Lượt xem theo ngày (UTC)", "Daily page views (UTC)")}
                    </figcaption>
                    <ol className="mt-3 grid grid-cols-7 gap-x-1.5 sm:gap-x-3">
                      {traffic.daily.map(({ day, pageViews }) => (
                        <li key={day} className="flex min-w-0 flex-col items-center gap-2">
                          <div
                            className="flex h-24 w-full items-end justify-center border-b border-amber-200 sm:h-32"
                            title={counts.format(pageViews)}
                          >
                            <div
                              aria-hidden="true"
                              className="w-full max-w-10 rounded-t-sm bg-primary-700"
                              style={{ height: `${(pageViews / viewsPeak) * 82}%` }}
                            >
                              <span className="relative block -translate-y-full pb-1 text-center text-[10px] font-medium tabular-nums text-slate-700 sm:text-xs">
                                {compactCounts.format(pageViews)}
                              </span>
                            </div>
                          </div>
                          <time dateTime={day} className="whitespace-nowrap text-[10px] tabular-nums text-slate-600 sm:text-xs">
                            {chartDate.format(new Date(`${day}T00:00:00Z`))}
                          </time>
                          <span className="sr-only">{bilingual(`${counts.format(pageViews)} lượt xem`, `${counts.format(pageViews)} views`)}</span>
                        </li>
                      ))}
                    </ol>
                  </figure>
                ) : (
                  <p className="rounded-xl bg-[#FBF9F5] p-4 text-sm text-slate-600">
                    {bilingual("Chưa có lượt xem trong 7 ngày gần đây.", "No page views in the last 7 days.")}
                  </p>
                )}
              </>
            ) : (
              <p className="py-12 text-sm text-slate-600">
                {bilingual("Chưa tải được số liệu lượt truy cập.", "Traffic data is unavailable.")}
              </p>
            )}
          </section>
        )}

        <section aria-labelledby="dashboard-activity" className="min-w-0 rounded-2xl border border-amber-200/70 bg-white px-4 py-4 shadow-sm sm:px-6 sm:py-6">
          <h2 id="dashboard-activity" className="font-scripture text-xl font-bold text-slate-900">
            {bilingual("Hoạt động gần đây", "Recent activity")}
          </h2>
          {loading || recentFeed.length === 0 ? (
            <p className="py-8 text-sm text-slate-600" role={loading ? "status" : undefined}>
              {loading ? bilingual("Đang tải hoạt động…", "Loading activity…") : bilingual("Chưa có hoạt động để hiển thị.", "No recent activity to display.")}
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-amber-100">
              {recentFeed.map(({ id, text, tag, href, date, icon: Icon }) => (
                <li key={id}>
                  <Link href={href} className="group flex min-h-12 items-center gap-3 rounded-lg py-3 transition-colors hover:bg-primary-50/60 focus-visible:outline-2 focus-visible:outline-primary-700">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#FBF9F5] text-primary-800">
                      <Icon aria-hidden="true" className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-sm font-medium text-slate-900 group-hover:text-primary-800">{text}</span>
                      <span className="mt-0.5 block text-xs text-slate-600">{tag}</span>
                    </span>
                    {date && <time dateTime={date} className="shrink-0 text-xs text-slate-600">{activityDate.format(new Date(date))}</time>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
