"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  HeartPulse,
  Users,
  Home,
  AlertTriangle,
  RefreshCw,
  TrendingUp,
  Building2,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n/language-context";
import { usePopup } from "@/components/ui/popup-provider";
import { apiFetch, ApiError } from "@/lib/api/client";
import { BentoCard } from "@/components/ui/bento-card";
import { TactileButton } from "@/components/ui/tactile-button";
import { TactileSelect } from "@/components/ui/tactile-select";
import { ExcelActionsBar } from "@/components/admin/excel-actions-bar";

interface PillarDetail {
  key: string;
  labelVi: string;
  labelEn: string;
  score: number;
  weight: number;
  benchmark: string;
  status: "strong" | "good" | "warning" | "critical";
  insight: string;
}

interface ExecutiveOverview {
  overallHealthScore: number;
  healthTier: string;
  healthTierLabelVi: string;
  healthTierLabelEn: string;
  biblicalVerdict: string;
  totalMembers: number;
  activeDisciples: number;
  atRiskCount: number;
  totalHouseholds: number;
  totalSmallGroups: number;
  pillars: {
    worship: PillarDetail;
    fellowship: PillarDetail;
    devotion: PillarDetail;
    stewardship: PillarDetail;
    service: PillarDetail;
  };
  funnel: Array<{
    stage: string;
    titleVi: string;
    titleEn: string;
    count: number;
    percentage: number;
  }>;
  atRiskMembers: Array<{
    userId: string;
    fullName: string;
    email: string;
    phone: string | null;
    campusId: string;
    riskScore: number;
    reasons: string[];
    suggestedAction: string;
    lastActiveDate: string | null;
  }>;
  givingSummary: {
    totalAmountYtd: number;
    totalDonors: number;
    averageDonation: number;
    recurringDonorsCount: number;
    funds: Array<{
      fundType: string;
      labelVi: string;
      total: number;
      percentage: number;
      transactionsCount: number;
    }>;
  };
  campuses: Array<{
    campusId: string;
    campusName: string;
    memberCount: number;
    healthScore: number;
    totalGiving: number;
    attendanceRate: number;
  }>;
}

export default function AdminAnalyticsPage() {
  const { isEn, bilingual } = useLanguage();
  const popup = usePopup();
  const currentYear = new Date().getFullYear();

  const [campusId, setCampusId] = useState("all");
  const [year, setYear] = useState(currentYear);
  const [overview, setOverview] = useState<ExecutiveOverview | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    try {
      const qs = campusId !== "all" ? `?campusId=${encodeURIComponent(campusId)}` : "";
      const res = await apiFetch<ExecutiveOverview>(`/analytics/overview${qs}`);
      setOverview(res);
    } catch (err) {
      popup.error(
        err instanceof ApiError
          ? err.message
          : bilingual("Không thể tải báo cáo phân tích Hội Thánh.", "Unable to load analytics."),
      );
    } finally {
      setLoading(false);
    }
  }, [campusId, bilingual, popup]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const exportParams = new URLSearchParams();
  exportParams.set("year", String(year));
  if (campusId !== "all") exportParams.set("campusId", campusId);

  const pillarsList = overview ? Object.values(overview.pillars) : [];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="font-scripture text-2xl font-bold text-slate-900">{bilingual("Báo cáo", "Analytics")}</h1>
          {overview && (
            <span
              className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300"
              title={bilingual("Điểm sức khỏe Hội Thánh", "Church health score")}
            >
              {bilingual("Sức khỏe", "Health")} {overview.overallHealthScore}/100
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-48">
            <TactileSelect
              selectSize="sm"
              value={campusId}
              onChange={(e) => setCampusId(e.target.value)}
              options={[
                { value: "all", label: bilingual("Toàn bộ cơ sở", "All Campuses") },
                { value: "Dallas Main Campus", label: "Dallas Main Campus" },
                { value: "Houston Campus", label: "Houston Campus" },
                { value: "Fort Worth Campus", label: "Fort Worth Campus" },
                { value: "Austin Campus", label: "Austin Campus" },
              ]}
            />
          </div>
          <div className="w-28">
            <TactileSelect
              selectSize="sm"
              value={String(year)}
              onChange={(e) => setYear(Number(e.target.value))}
              options={[currentYear, currentYear - 1].map((y) => ({
                value: String(y),
                label: String(y),
              }))}
            />
          </div>
          <TactileButton
            type="button"
            variant="secondary"
            size="sm"
            onClick={fetchOverview}
            disabled={loading}
          >
            <RefreshCw className={`w-4 h-4 mr-1.5 ${loading ? "animate-spin" : ""}`} />
            <span>{bilingual("Làm Mới", "Refresh")}</span>
          </TactileButton>

          <ExcelActionsBar
            exportPath={`/analytics/export/excel?${exportParams.toString()}`}
            exportFilename={`sam-executive-health-${year}.xlsx`}
          />
        </div>
      </div>


      {loading && !overview ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 animate-pulse">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 rounded-2xl bg-white border border-amber-200/70" />
          ))}
        </div>
      ) : overview ? (
        <>
          {/* Quick Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 bg-white rounded-2xl border border-amber-200/80 shadow-xs">
              <div className="flex items-center justify-between text-xs text-slate-600 font-serif font-bold">
                <span>{bilingual("Tổng Tín Hữu", "Total Members")}</span>
                <Users className="w-4 h-4 text-indigo-700" />
              </div>
              <div className="text-2xl font-serif font-bold text-slate-900 mt-2">
                {overview.totalMembers}
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {overview.activeDisciples} {bilingual("môn đồ & nhân sự", "disciples & leaders")}
              </p>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-amber-200/80 shadow-xs">
              <div className="flex items-center justify-between text-xs text-slate-600 font-serif font-bold">
                <span>{bilingual("Gia Đình & Nhóm Nhỏ", "Households & Groups")}</span>
                <Home className="w-4 h-4 text-emerald-700" />
              </div>
              <div className="text-2xl font-serif font-bold text-slate-900 mt-2">
                {overview.totalHouseholds} / {overview.totalSmallGroups}
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {bilingual("Hộ gia đình / Nhóm tế bào", "Households / Life Groups")}
              </p>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-amber-200/80 shadow-xs">
              <div className="flex items-center justify-between text-xs text-slate-600 font-serif font-bold">
                <span>{bilingual("Tổng Dâng Hiến YTD", "YTD Giving")}</span>
                <TrendingUp className="w-4 h-4 text-amber-700" />
              </div>
              <div className="text-2xl font-serif font-bold text-slate-900 mt-2">
                ${overview.givingSummary.totalAmountYtd.toLocaleString("en-US")}
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {bilingual("Trung bình", "Average")}: ${overview.givingSummary.averageDonation}
              </p>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-amber-200/80 shadow-xs">
              <div className="flex items-center justify-between text-xs text-slate-600 font-serif font-bold">
                <span>{bilingual("Cần Thăm Viếng", "Pastoral Watchlist")}</span>
                <AlertTriangle className="w-4 h-4 text-rose-700" />
              </div>
              <div className="text-2xl font-serif font-bold text-rose-700 mt-2">
                {overview.atRiskCount}
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {bilingual("Tín hữu cần chăm sóc ưu tiên", "Members flagged for care")}
              </p>
            </div>
          </div>

          {/* 5 Spiritual Health Pillars & Discipleship Funnel */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <BentoCard
              title={bilingual("5 Trụ Cột Sức Khỏe Thuộc Linh", "5 Pillars of Spiritual Health")}
              subtitle={bilingual("Đánh giá theo trọng số mục vụ", "Weighted spiritual vitality index")}
              badge={<HeartPulse className="w-5 h-5 text-primary-700" />}
            >
              <div className="space-y-4">
                {pillarsList.map((p) => (
                  <div key={p.key} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-900">
                        {isEn ? p.labelEn : p.labelVi}
                      </span>
                      <span className="font-bold text-primary-800">
                        {p.score}/100 ({Math.round(p.weight * 100)}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-amber-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          p.score >= 80
                            ? "bg-emerald-600"
                            : p.score >= 70
                              ? "bg-amber-600"
                              : "bg-rose-600"
                        }`}
                        style={{ width: `${p.score}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-500">{p.insight}</p>
                  </div>
                ))}
              </div>
            </BentoCard>

            <BentoCard
              title={bilingual("Phễu Hành Trình Môn Đồ Hóa", "Discipleship Pathway Funnel")}
              subtitle={bilingual("Chuyển đổi từ Thân hữu → Nhân sự Lãnh đạo", "Progression from Seeker to Ministry Leader")}
            >
              <div className="space-y-3">
                {overview.funnel.map((step) => (
                  <div
                    key={step.stage}
                    className="p-3 rounded-xl bg-[#FCFBF8] border border-amber-200/70 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate">
                        {isEn ? step.titleEn : step.titleVi}
                      </p>
                      <p className="text-[11px] text-slate-500 font-mono">{step.stage}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-sm font-serif font-bold text-indigo-900">
                        {step.count}
                      </span>
                      <span className="text-[11px] text-slate-500 ml-1.5">
                        ({step.percentage}%)
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </BentoCard>
          </div>

          {/* Campus Comparison & At-Risk Watchlist */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <BentoCard
              title={bilingual("So Sánh Hiệu Quả Các Cơ Sở", "Multi-Campus Comparison")}
              badge={<Building2 className="w-5 h-5 text-indigo-800" />}
            >
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-amber-200 text-[11px] uppercase text-slate-500 font-serif">
                      <th className="py-2.5 px-2">{bilingual("Cơ Sở", "Campus")}</th>
                      <th className="py-2.5 px-2 text-right">{bilingual("Tín Hữu", "Members")}</th>
                      <th className="py-2.5 px-2 text-right">{bilingual("Điểm", "Health")}</th>
                      <th className="py-2.5 px-2 text-right">{bilingual("Dâng Hiến", "Giving")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-amber-100">
                    {overview.campuses.map((c) => (
                      <tr key={c.campusId}>
                        <td className="py-2.5 px-2 font-semibold text-slate-900">{c.campusName}</td>
                        <td className="py-2.5 px-2 text-right">{c.memberCount}</td>
                        <td className="py-2.5 px-2 text-right font-bold text-emerald-700">
                          {c.healthScore}
                        </td>
                        <td className="py-2.5 px-2 text-right font-semibold">
                          ${c.totalGiving.toLocaleString("en-US")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </BentoCard>

            <BentoCard
              title={bilingual("Danh Sách Cần Thăm Viếng Mục Vụ", "Pastoral Care Watchlist")}
              subtitle={bilingual("Cảnh báo sớm tín hữu vắng nhóm / cần nâng đỡ", "Early alerts for pastoral visitation")}
            >
              <div className="space-y-3">
                {overview.atRiskMembers.map((m) => (
                  <div
                    key={m.userId}
                    className="p-3.5 rounded-xl bg-rose-50/50 border border-rose-200/80 space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">{m.fullName}</span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-300">
                        Risk {m.riskScore}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600">{m.reasons[0]}</p>
                    <p className="text-[11px] font-medium text-primary-800">
                      → {m.suggestedAction}
                    </p>
                  </div>
                ))}
              </div>
            </BentoCard>
          </div>
        </>
      ) : null}
    </div>
  );
}
