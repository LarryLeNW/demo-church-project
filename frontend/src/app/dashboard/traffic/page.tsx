"use client";

import { useEffect, useState } from "react";
import { AppWindow, BarChart3, Clock3, Eye, RefreshCw, Users } from "lucide-react";
import { PaginationBar } from "@/components/admin/pagination-bar";
import { BentoCard } from "@/components/ui/bento-card";
import { TactileButton } from "@/components/ui/tactile-button";
import { usePopup } from "@/components/ui/popup-provider";
import { apiFetch, ApiError } from "@/lib/api/client";
import { PUBLIC_TRAFFIC_PAGES, type TrafficReport } from "@/lib/api/traffic";
import { useAuth } from "@/lib/auth-context";
import { useLanguage } from "@/lib/i18n/language-context";

const TABLE_HEAD = "bg-[#FCFBF8] text-left text-xs font-semibold text-slate-600";
const CELL = "px-3 py-3 sm:px-4";

export default function WebsiteTrafficPage() {
  const { user } = useAuth();
  const { bilingual, isEn } = useLanguage();
  const popup = usePopup();
  const isAdmin = user?.role === "admin";
  const [days, setDays] = useState(7);
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [metric, setMetric] = useState<"pageViews" | "activeSeconds">("pageViews");
  const [report, setReport] = useState<TrafficReport | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAdmin) return;
    const controller = new AbortController();
    setLoading(true);
    apiFetch<TrafficReport>(`/analytics/traffic?days=${days}&page=${page}`, { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        if (page > data.users.totalPages) setPage(data.users.totalPages);
        else setReport(data);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          popup.error(error instanceof ApiError
            ? error.message
            : bilingual("Không thể tải báo cáo truy cập.", "Could not load the traffic report."));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [bilingual, days, isAdmin, page, popup, refresh]);

  if (!isAdmin) {
    return <p className="text-sm text-slate-600">{bilingual("Báo cáo dành cho quản trị viên.", "This report is available to administrators.")}</p>;
  }

  const locale = isEn ? "en-US" : "vi-VN";
  const counts = new Intl.NumberFormat(locale);
  const dayLabels = new Intl.DateTimeFormat(locale, { day: "2-digit", month: "2-digit", timeZone: "UTC" });
  const lastSeenLabels = new Intl.DateTimeFormat(locale, { dateStyle: "short", timeStyle: "short" });
  const formatDay = (day: string) => dayLabels.format(new Date(`${day}T00:00:00Z`));
  const duration = (seconds: number) => {
    const hours = Math.floor(seconds / 3_600);
    const minutes = Math.floor((seconds % 3_600) / 60);
    if (hours) return bilingual(`${counts.format(hours)} giờ ${minutes} phút`, `${counts.format(hours)}h ${minutes}m`);
    if (minutes) return bilingual(`${minutes} phút ${seconds % 60} giây`, `${minutes}m ${seconds % 60}s`);
    return bilingual(`${seconds} giây`, `${seconds}s`);
  };

  const stats = report ? [
    { label: bilingual("Lượt xem trang", "Page views"), value: counts.format(report.pageViews), icon: Eye },
    { label: bilingual("Phiên truy cập", "Browsing sessions"), value: counts.format(report.sessions), icon: AppWindow },
    { label: bilingual("Tài khoản hoạt động", "Active accounts"), value: counts.format(report.activeUsers), icon: Users },
    { label: bilingual("Tổng thời gian hoạt động", "Total active time"), value: duration(report.activeSeconds), icon: Clock3 },
  ] : [];
  const peak = Math.max(0, ...(report?.daily.map((day) => day[metric]) ?? []));

  return (
    <div className="space-y-5" aria-busy={loading}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <label htmlFor="traffic-period" className="flex flex-col gap-1.5 text-xs font-semibold text-slate-700">
          {bilingual("Khoảng thời gian", "Date range")}
          <select
            id="traffic-period"
            value={days}
            onChange={(event) => {
              setDays(Number(event.target.value));
              setPage(1);
              setReport(null);
            }}
            className="min-h-12 rounded-lg border border-amber-200 bg-white px-3 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-primary-700 md:pointer-fine:min-h-9"
          >
            <option value={7}>{bilingual("7 ngày gần đây", "Last 7 days")}</option>
            <option value={30}>{bilingual("30 ngày gần đây", "Last 30 days")}</option>
          </select>
        </label>
        <TactileButton
          type="button"
          size="compact"
          variant="secondary"
          disabled={loading}
          onClick={() => setRefresh((current) => current + 1)}
        >
          <RefreshCw aria-hidden="true" className={`mr-1.5 size-4 ${loading ? "motion-safe:animate-spin" : ""}`} />
          {bilingual("Làm mới", "Refresh")}
        </TactileButton>
      </div>

      {!report && loading && (
        <p role="status" className="text-sm text-slate-600">{bilingual("Đang tải báo cáo…", "Loading report…")}</p>
      )}

      {report && (
        <>
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {stats.map(({ label, value, icon: Icon }) => (
              <div key={label} className="min-w-0 rounded-xl border border-amber-200/80 bg-white p-3.5 sm:p-4">
                <div className="flex items-start justify-between gap-2 text-xs font-medium text-slate-700">
                  <span>{label}</span>
                  <Icon aria-hidden="true" className="size-4 shrink-0 text-primary-800" />
                </div>
                <p className="mt-2 break-words text-lg font-semibold tabular-nums text-slate-900 sm:text-xl">{value}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <BentoCard className="min-w-0 p-4 sm:p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-scripture text-lg font-bold text-slate-900">{bilingual("Xu hướng theo ngày", "Daily trend")}</h2>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label={bilingual("Chỉ số biểu đồ", "Chart metric")}>
                  <TactileButton type="button" size="compact" variant={metric === "pageViews" ? "primary" : "secondary"}
                    aria-pressed={metric === "pageViews"} onClick={() => setMetric("pageViews")}>
                    {bilingual("Lượt xem", "Views")}
                  </TactileButton>
                  <TactileButton type="button" size="compact" variant={metric === "activeSeconds" ? "primary" : "secondary"}
                    aria-pressed={metric === "activeSeconds"} onClick={() => setMetric("activeSeconds")}>
                    {bilingual("Thời gian", "Active time")}
                  </TactileButton>
                </div>
              </div>
              {peak > 0 ? (
                <div aria-hidden="true">
                  <div className="mb-1 flex items-center justify-between gap-2 text-xs tabular-nums text-slate-600">
                    <span>{metric === "pageViews" ? counts.format(peak) : duration(peak)}</span>
                    <BarChart3 className="size-4 text-primary-800" />
                  </div>
                  <div className="flex h-36 items-end gap-px border-b border-amber-200 bg-amber-50/50 px-1 sm:gap-1">
                    {report.daily.map((day) => (
                      <div
                        key={day.day}
                        title={`${formatDay(day.day)} · ${metric === "pageViews" ? counts.format(day.pageViews) : duration(day.activeSeconds)}`}
                        className="min-w-0 flex-1 rounded-t-sm bg-primary-700"
                        style={{ height: `${(day[metric] / peak) * 100}%` }}
                      />
                    ))}
                  </div>
                  <div className="mt-1.5 flex justify-between text-xs tabular-nums text-slate-600">
                    <span>{formatDay(report.daily[0].day)}</span>
                    <span>{formatDay(report.daily[report.daily.length - 1].day)}</span>
                  </div>
                </div>
              ) : (
                <p className="rounded-xl bg-amber-50/50 p-4 text-sm text-slate-600">
                  {bilingual("Chưa có số liệu cho chỉ số này.", "No data for this metric yet.")}
                </p>
              )}
              <details className="mt-3">
                <summary className="cursor-pointer py-2 text-xs font-semibold text-primary-800">
                  {bilingual("Xem số liệu theo ngày (UTC)", "View daily figures (UTC)")}
                </summary>
                <div className="max-h-72 overflow-auto">
                  <table className="w-full text-left text-sm tabular-nums">
                    <thead className={TABLE_HEAD}>
                      <tr>
                        <th scope="col" className={CELL}>{bilingual("Ngày", "Date")}</th>
                        <th scope="col" className={CELL}>{bilingual("Lượt xem", "Views")}</th>
                        <th scope="col" className={CELL}>{bilingual("Thời gian hoạt động", "Active time")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-amber-100">
                      {report.daily.toReversed().map((day) => (
                        <tr key={day.day}>
                          <td className={CELL}>{formatDay(day.day)}</td>
                          <td className={CELL}>{counts.format(day.pageViews)}</td>
                          <td className={CELL}>{duration(day.activeSeconds)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            </BentoCard>

            <BentoCard className="min-w-0 p-4 sm:p-5">
              <h2 className="mb-2 font-scripture text-lg font-bold text-slate-900">{bilingual("Trang được xem nhiều", "Most viewed pages")}</h2>
              {report.topPages.length ? (
                <ul className="divide-y divide-amber-100">
                  {report.topPages.map(({ path, pageViews }) => {
                    const label = PUBLIC_TRAFFIC_PAGES[path];
                    return (
                      <li key={path} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                        <a href={path} target="_blank" rel="noreferrer" className="font-medium text-primary-800 hover:underline">
                          {label ? bilingual(label[0], label[1]) : path}
                        </a>
                        <span className="shrink-0 font-semibold tabular-nums">{counts.format(pageViews)}</span>
                      </li>
                    );
                  })}
                </ul>
              ) : <p className="py-3 text-sm text-slate-600">{bilingual("Chưa ghi nhận lượt xem trang công khai.", "No public page views recorded yet.")}</p>}
            </BentoCard>
          </div>

          <BentoCard className="p-4 sm:p-5">
            <h2 className="font-scripture text-lg font-bold text-slate-900">{bilingual("Hoạt động theo tài khoản", "Activity by account")}</h2>
            <p className="mb-3 mt-1 text-xs text-slate-600">
              {bilingual(
                "Thời gian ước tính theo khoảng 15 giây khi tab đang mở và có tương tác trong 1 phút gần nhất.",
                "Estimated in 15-second intervals while the tab is in focus and the user has interacted in the past minute.",
              )}
            </p>
            {report.users.items.length ? (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className={TABLE_HEAD}>
                      <tr>
                        <th scope="col" className={CELL}>{bilingual("Người dùng", "User")}</th>
                        <th scope="col" className={CELL}>{bilingual("Thời gian hoạt động", "Active time")}</th>
                        <th scope="col" className={CELL}>{bilingual("Hoạt động gần nhất", "Last active")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-amber-100">
                      {report.users.items.map((account) => (
                        <tr key={account.userId}>
                          <th scope="row" className={`${CELL} text-left font-semibold text-slate-900`}>{account.fullName}</th>
                          <td className={`${CELL} tabular-nums`}>{duration(account.activeSeconds)}</td>
                          <td className={`${CELL} tabular-nums`}>
                            <time dateTime={account.lastSeenAt}>{lastSeenLabels.format(new Date(account.lastSeenAt))}</time>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {report.users.totalPages > 1 && (
                  <PaginationBar
                    page={report.users.page}
                    limit={report.users.limit}
                    total={report.users.total}
                    totalPages={report.users.totalPages}
                    onPageChange={setPage}
                  />
                )}
              </>
            ) : <p className="text-sm text-slate-600">{bilingual("Chưa có hoạt động tài khoản trong khoảng thời gian này.", "No account activity in this period.")}</p>}
          </BentoCard>
        </>
      )}
    </div>
  );
}
