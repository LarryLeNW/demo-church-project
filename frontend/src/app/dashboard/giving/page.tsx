"use client";

import React, { useCallback, useState } from "react";
import {
  DollarSign,
  Plus,
  X,
  Users,
  Receipt,
  Landmark,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n/language-context";
import { usePopup } from "@/components/ui/popup-provider";
import { apiFetch, ApiError } from "@/lib/api/client";
import { useRefreshableRequest } from "@/lib/api/use-refreshable-request";
import { useDebouncedSearch } from "@/lib/use-debounced-search";
import { BentoCard } from "@/components/ui/bento-card";
import { TactileButton } from "@/components/ui/tactile-button";
import { TactileInput } from "@/components/ui/tactile-input";
import { TactileSelect } from "@/components/ui/tactile-select";
import { AdminFilterBar } from "@/components/admin/admin-filter-bar";
import { PaginationBar, type PaginatedResponse } from "@/components/admin/pagination-bar";
import { ExcelActionsBar } from "@/components/admin/excel-actions-bar";

interface DonationRecord {
  id: string;
  amount: number;
  currency: string;
  fundType: string;
  frequency: string;
  status: string;
  paymentMethodType: string;
  donorName: string | null;
  donorEmail: string | null;
  receiptNumber: string | null;
  notes: string | null;
  createdAt: string;
}

interface AdminSummary {
  year: number;
  totalAmount: number;
  uniqueDonorsCount: number;
  totalDonationsCount: number;
  fundBreakdown: Record<string, number>;
}

const FUND_OPTIONS = [
  { value: "tithes", labelVi: "Thập Phần (Tithes)", labelEn: "Tithes" },
  { value: "missions", labelVi: "Truyền Giáo (Missions)", labelEn: "Missions" },
  { value: "building", labelVi: "Xây Dựng (Building)", labelEn: "Building Fund" },
  { value: "benevolence", labelVi: "Bác Ái (Benevolence)", labelEn: "Benevolence" },
  { value: "general", labelVi: "Quỹ Chung (General)", labelEn: "General Fund" },
];

export default function AdminGivingPage() {
  const { isEn, bilingual } = useLanguage();
  const popup = usePopup();
  const currentYear = new Date().getFullYear();

  const [year, setYear] = useState(currentYear);
  const [fundType, setFundType] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const { input: searchInput, query: search, update: updateSearch } = useDebouncedSearch(() => setPage(1));
  const [limit, setLimit] = useState(20);

  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [donations, setDonations] = useState<DonationRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [showManualModal, setShowManualModal] = useState(false);
  const [savingManual, setSavingManual] = useState(false);

  // Manual donation form
  const [donorName, setDonorName] = useState("");
  const [donorEmail, setDonorEmail] = useState("");
  const [amount, setAmount] = useState("");
  const [manualFund, setManualFund] = useState("tithes");
  const [manualMethod, setManualMethod] = useState("cash");
  const [notes, setNotes] = useState("");

  const buildListQuery = useCallback(
    (includePaging: boolean) => {
      const params = new URLSearchParams();
      if (includePaging) {
        params.set("page", String(page));
        params.set("limit", String(limit));
      }
      params.set("year", String(year));
      if (fundType) params.set("fundType", fundType);
      if (status) params.set("status", status);
      if (search) params.set("search", search);
      return params.toString();
    },
    [page, limit, year, fundType, status, search],
  );

  const fetchData = useCallback(async (signal: AbortSignal) => {
    setLoading(true);
    try {
      const [summaryRes, listRes] = await Promise.all([
        apiFetch<AdminSummary>(`/donations/admin/summary?year=${year}`, { signal }),
        apiFetch<PaginatedResponse<DonationRecord>>(
          `/donations/admin/list?${buildListQuery(true)}`,
          { signal },
        ),
      ]);
      if (signal.aborted) return;
      setSummary(summaryRes);
      setDonations(listRes.items);
      setTotal(listRes.total);
      setTotalPages(listRes.totalPages);
    } catch (err) {
      if (signal.aborted) return;
      popup.error(
        err instanceof ApiError
          ? err.message
          : bilingual("Không thể tải dữ liệu sổ quỹ dâng hiến.", "Unable to load giving ledger."),
      );
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [year, buildListQuery, bilingual, popup]);

  const refreshData = useRefreshableRequest(fetchData);

  const handleRecordManual = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!donorName.trim() || !Number.isFinite(numericAmount) || numericAmount < 1) {
      popup.warning(
        bilingual("Vui lòng nhập tên người dâng và số tiền >= $1.", "Enter donor name and amount >= $1."),
      );
      return;
    }

    setSavingManual(true);
    try {
      const created = await apiFetch<DonationRecord>("/donations/admin/record-manual", {
        method: "POST",
        body: {
          donorName: donorName.trim(),
          ...(donorEmail.trim() ? { donorEmail: donorEmail.trim() } : {}),
          amount: numericAmount,
          fundType: manualFund,
          paymentMethodType: manualMethod,
          ...(notes.trim() ? { notes: notes.trim() } : {}),
        },
      });
      setShowManualModal(false);
      setDonorName("");
      setDonorEmail("");
      setAmount("");
      setNotes("");
      popup.success(
        bilingual(
          `Đã ghi sổ khoản dâng hiến $${numericAmount} (Biên nhận: ${created.receiptNumber || "TAX"}).`,
          `Recorded manual gift of $${numericAmount} (Receipt: ${created.receiptNumber || "TAX"}).`,
        ),
      );
      setPage(1);
      refreshData();
    } catch (err) {
      popup.error(
        err instanceof ApiError
          ? err.message
          : bilingual("Không thể ghi nhận khoản dâng hiến.", "Failed to record manual donation."),
      );
    } finally {
      setSavingManual(false);
    }
  };

  const exportPath = `/donations/admin/export/excel?${buildListQuery(false)}`;

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex lg:justify-end">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <TactileButton
            type="button"
            variant="primary"
            size="compact"
            onClick={() => setShowManualModal(true)}
          >
            <Plus className="w-4 h-4 mr-1.5" />
            <span>{bilingual("Ghi Tiền Mặt / Séc", "Record Cash / Check")}</span>
          </TactileButton>

          <ExcelActionsBar
            exportPath={exportPath}
            exportFilename={`sam-donations-${year}.xlsx`}
            templatePath="/donations/admin/import/template"
            templateFilename="sam-donations-import-template.xlsx"
            importPath="/donations/admin/import/excel"
            importTitleVi="Import Sổ Quỹ Tiền Mặt / Séc Từ Excel"
            importTitleEn="Import Cash / Check Ledger From Excel"
            onImportSuccess={() => {
              setPage(1);
              refreshData();
            }}
          />
        </div>
      </div>


      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 bg-white rounded-2xl border border-amber-200/80 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-600 font-serif font-bold">
            <span>{bilingual(`Tổng Dâng Hiến (${year})`, `Total Giving (${year})`)}</span>
            <DollarSign className="w-4 h-4 text-amber-700" />
          </div>
          <div className="text-2xl font-serif font-bold text-slate-900">
            ${(summary?.totalAmount ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2 })}
          </div>
          <p className="text-[11px] text-emerald-700 font-medium">
            {bilingual("100% hợp lệ khấu trừ thuế IRS", "100% IRS 501(c)(3) tax-deductible")}
          </p>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-amber-200/80 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-600 font-serif font-bold">
            <span>{bilingual("Tổng Giao Dịch Thành Công", "Succeeded Transactions")}</span>
            <Receipt className="w-4 h-4 text-indigo-700" />
          </div>
          <div className="text-2xl font-serif font-bold text-slate-900">
            {summary?.totalDonationsCount ?? 0}
          </div>
          <p className="text-[11px] text-slate-500">
            {bilingual("Đã cấp mã biên nhận thuế", "With official tax receipt numbers")}
          </p>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-amber-200/80 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-600 font-serif font-bold">
            <span>{bilingual("Số Tín Hữu Dâng Hiến", "Unique Donors")}</span>
            <Users className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="text-2xl font-serif font-bold text-slate-900">
            {summary?.uniqueDonorsCount ?? 0}
          </div>
          <p className="text-[11px] text-slate-500">
            {bilingual("Thống kê theo email tín hữu", "Distinct donor emails in tax year")}
          </p>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-amber-200/80 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-600 font-serif font-bold">
            <span>{bilingual("Phân Bổ Theo Quỹ", "Fund Breakdown")}</span>
            <Landmark className="w-4 h-4 text-primary-700" />
          </div>
          <div className="space-y-1 text-[11px]">
            {FUND_OPTIONS.slice(0, 3).map((f) => (
              <div key={f.value} className="flex justify-between text-slate-700">
                <span>{isEn ? f.labelEn : f.labelVi}:</span>
                <span className="font-bold">
                  ${(summary?.fundBreakdown?.[f.value] ?? 0).toLocaleString("en-US")}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <AdminFilterBar
        search={{
          label: bilingual("Tìm kiếm giao dịch", "Search transactions"),
          placeholder: bilingual("Tên người dâng, email, mã TAX...", "Donor name, email, receipt #..."),
          value: searchInput,
          onChange: updateSearch,
        }}
        loading={loading}
        onRefresh={refreshData}
        refreshLabel={bilingual("Làm mới", "Refresh")}
      >
        <TactileSelect
          selectSize="compact"
          label={bilingual("Năm tài chính", "Tax Year")}
          value={String(year)}
          onChange={(e) => {
            setYear(Number(e.target.value));
            setPage(1);
          }}
          options={[currentYear, currentYear - 1, currentYear - 2].map((y) => ({
            value: String(y),
            label: String(y),
          }))}
        />

        <TactileSelect
          selectSize="compact"
          label={bilingual("Quỹ mục vụ", "Ministry Fund")}
          value={fundType}
          onChange={(e) => {
            setFundType(e.target.value);
            setPage(1);
          }}
          options={[
            { value: "", label: bilingual("Tất cả các quỹ", "All funds") },
            ...FUND_OPTIONS.map((f) => ({
              value: f.value,
              label: isEn ? f.labelEn : f.labelVi,
            })),
          ]}
        />

        <TactileSelect
          selectSize="compact"
          containerClassName="col-span-2 lg:col-span-1"
          label={bilingual("Trạng thái", "Status")}
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          options={[
            { value: "", label: bilingual("Tất cả", "All") },
            { value: "succeeded", label: bilingual("Thành công", "Succeeded") },
            { value: "pending", label: bilingual("Đang xử lý", "Pending") },
            { value: "failed", label: bilingual("Thất bại", "Failed") },
          ]}
        />
      </AdminFilterBar>

      {/* Ledger Table */}
      <BentoCard
        title={bilingual("Sổ Quỹ Giao Dịch Dâng Hiến", "Donations Ledger")}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-amber-200 text-[11px] uppercase tracking-wider text-slate-500 font-serif bg-[#FCFBF8]">
                <th className="py-3 px-3">{bilingual("Ngày", "Date")}</th>
                <th className="py-3 px-3">{bilingual("Mã Biên Nhận", "Receipt #")}</th>
                <th className="py-3 px-3">{bilingual("Tín Hữu", "Donor")}</th>
                <th className="py-3 px-3">{bilingual("Quỹ", "Fund")}</th>
                <th className="py-3 px-3">{bilingual("Hình Thức", "Method")}</th>
                <th className="py-3 px-3 text-right">{bilingual("Số Tiền", "Amount")}</th>
                <th className="py-3 px-3 text-center">{bilingual("Trạng Thái", "Status")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-amber-100">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="py-2.5 px-3" colSpan={7}>
                      <div className="h-5 bg-amber-100/70 rounded-lg w-full" />
                    </td>
                  </tr>
                ))
              ) : donations.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    {bilingual("Chưa có giao dịch nào phù hợp bộ lọc.", "No transactions found.")}
                  </td>
                </tr>
              ) : (
                donations.map((d) => (
                  <tr key={d.id} className="hover:bg-amber-50/40 transition-colors">
                    <td className="py-3 px-3 font-mono text-slate-600">
                      {new Date(d.createdAt).toLocaleDateString("vi-VN")}
                    </td>
                    <td className="py-3 px-3 font-mono font-semibold text-indigo-900">
                      {d.receiptNumber || "—"}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-900">{d.donorName || "Tín hữu"}</div>
                      <div className="text-[11px] text-slate-500">{d.donorEmail || "—"}</div>
                    </td>
                    <td className="py-3 px-3 uppercase font-semibold text-[11px] text-amber-900">
                      {d.fundType}
                    </td>
                    <td className="py-3 px-3 text-slate-600">{d.paymentMethodType}</td>
                    <td className="py-3 px-3 text-right font-bold text-slate-900">
                      ${Number(d.amount).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                          d.status === "succeeded"
                            ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                            : d.status === "pending"
                              ? "bg-amber-50 text-amber-800 border-amber-200"
                              : "bg-rose-50 text-rose-800 border-rose-200"
                        }`}
                      >
                        {d.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <PaginationBar
          page={page}
          limit={limit}
          total={total}
          totalPages={totalPages}
          onPageChange={setPage}
          onLimitChange={(nextLimit) => {
            setLimit(nextLimit);
            setPage(1);
          }}
        />
      </BentoCard>

      {/* Record Manual Cash/Check Modal */}
      {showManualModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
          <form
            onSubmit={handleRecordManual}
            className="w-full max-w-md bg-white rounded-3xl border border-amber-200 shadow-2xl overflow-hidden"
          >
            <div className="px-6 py-4 bg-[#FCFBF8] border-b border-amber-200/70 flex items-center justify-between">
              <h3 className="font-serif font-bold text-base text-slate-900">
                {bilingual("Ghi Sổ Dâng Hiến Tiền Mặt / Séc", "Record Cash / Check Offering")}
              </h3>
              <button
                type="button"
                onClick={() => setShowManualModal(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <TactileInput
                label={bilingual("Họ tên người dâng (*)", "Donor Full Name (*)")}
                value={donorName}
                onChange={(e) => setDonorName(e.target.value)}
                placeholder="Gia đình Chấp sự..."
                required
              />
              <TactileInput
                label={bilingual("Email (để gộp báo cáo thuế)", "Email (for annual tax statement)")}
                type="email"
                value={donorEmail}
                onChange={(e) => setDonorEmail(e.target.value)}
                placeholder="member@example.com"
              />
              <div className="grid grid-cols-2 gap-3">
                <TactileInput
                  label={bilingual("Số tiền USD (*)", "Amount USD (*)")}
                  type="number"
                  min={1}
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="200"
                  required
                />
                <TactileSelect
                  label={bilingual("Hình thức", "Method")}
                  value={manualMethod}
                  onChange={(e) => setManualMethod(e.target.value)}
                  options={[
                    { value: "cash", label: bilingual("Tiền mặt (Cash)", "Cash") },
                    { value: "check", label: bilingual("Séc (Check)", "Check") },
                  ]}
                />
              </div>
              <TactileSelect
                label={bilingual("Quỹ mục vụ", "Ministry Fund")}
                value={manualFund}
                onChange={(e) => setManualFund(e.target.value)}
                options={FUND_OPTIONS.map((f) => ({
                  value: f.value,
                  label: isEn ? f.labelEn : f.labelVi,
                }))}
              />
              <TactileInput
                label={bilingual("Ghi chú / Số Séc", "Notes / Check #")}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Check #1042 - Chúa Nhật"
              />
            </div>

            <div className="px-6 py-4 bg-[#FCFBF8] border-t border-amber-200/70 flex justify-end gap-2">
              <TactileButton
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setShowManualModal(false)}
              >
                {bilingual("Hủy", "Cancel")}
              </TactileButton>
              <TactileButton type="submit" variant="primary" size="sm" disabled={savingManual}>
                {savingManual
                  ? bilingual("Đang lưu...", "Saving...")
                  : bilingual("Lưu Vào Sổ Quỹ", "Save to Ledger")}
              </TactileButton>
            </div>
          </form>
        </div>
      )}

    </div>
  );
}
