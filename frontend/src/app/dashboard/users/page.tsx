"use client";

import React, { useCallback, useState } from "react";
import {
  Shield,
  Lock,
  Unlock,
  Mail,
  Phone,
  MapPin,
} from "lucide-react";
import { useAuth, type User } from "@/lib/auth-context";
import { useLanguage } from "@/lib/i18n/language-context";
import { usePopup } from "@/components/ui/popup-provider";
import { apiFetch, ApiError } from "@/lib/api/client";
import { useRefreshableRequest } from "@/lib/api/use-refreshable-request";
import { useDebouncedSearch } from "@/lib/use-debounced-search";
import { BentoCard } from "@/components/ui/bento-card";
import { TactileButton } from "@/components/ui/tactile-button";
import { TactileSelect } from "@/components/ui/tactile-select";
import { AdminFilterBar } from "@/components/admin/admin-filter-bar";
import { PaginationBar, type PaginatedResponse } from "@/components/admin/pagination-bar";
import { ExcelActionsBar } from "@/components/admin/excel-actions-bar";

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const { bilingual } = useLanguage();
  const popup = usePopup();

  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [totalPages, setTotalPages] = useState(1);

  const { input: searchInput, query: search, update: updateSearch } = useDebouncedSearch(() => setPage(1));
  const [roleFilter, setRoleFilter] = useState("");
  const [campusFilter, setCampusFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("");

  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const buildQueryString = useCallback(
    (includePaging: boolean) => {
      const params = new URLSearchParams();
      if (includePaging) {
        params.set("page", String(page));
        params.set("limit", String(limit));
      }
      if (search) params.set("search", search);
      if (roleFilter) params.set("role", roleFilter);
      if (campusFilter && campusFilter !== "all") params.set("campusId", campusFilter);
      if (statusFilter) params.set("isActive", statusFilter);
      return params.toString();
    },
    [page, limit, search, roleFilter, campusFilter, statusFilter],
  );

  const fetchUsers = useCallback(async (signal: AbortSignal) => {
    setLoading(true);
    try {
      const qs = buildQueryString(true);
      const res = await apiFetch<PaginatedResponse<User>>(`/users?${qs}`, { signal });
      if (signal.aborted) return;
      setUsers(res.items);
      setTotal(res.total);
      setTotalPages(res.totalPages);
    } catch (err) {
      if (signal.aborted) return;
      popup.error(
        err instanceof ApiError
          ? err.message
          : bilingual("Không thể tải danh sách người dùng.", "Unable to load users."),
      );
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [buildQueryString, bilingual, popup]);

  const refreshUsers = useRefreshableRequest(fetchUsers);

  const handleToggleRole = async (target: User) => {
    const nextRole = target.role === "admin" ? "user" : "admin";
    setUpdatingId(target.id);

    try {
      const updated = await apiFetch<User>(`/users/${target.id}/role`, {
        method: "PATCH",
        body: { role: nextRole },
      });
      setUsers((prev) => prev.map((u) => (u.id === target.id ? updated : u)));
      popup.success(
        bilingual(
          `Đã cập nhật vai trò của ${target.fullName} thành ${nextRole.toUpperCase()}.`,
          `Updated role of ${target.fullName} to ${nextRole.toUpperCase()}.`,
        ),
      );
    } catch (err) {
      popup.error(
        err instanceof ApiError
          ? err.message
          : bilingual("Không thể cập nhật vai trò.", "Failed to update role."),
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const handleToggleStatus = async (target: User) => {
    const nextStatus = !target.isActive;
    setUpdatingId(target.id);

    try {
      const updated = await apiFetch<User>(`/users/${target.id}/status`, {
        method: "PATCH",
        body: { isActive: nextStatus },
      });
      setUsers((prev) => prev.map((u) => (u.id === target.id ? updated : u)));
      popup.success(
        nextStatus
          ? bilingual(`Đã mở khóa tài khoản ${target.fullName}.`, `Unlocked ${target.fullName}.`)
          : bilingual(`Đã khóa tài khoản ${target.fullName}.`, `Locked ${target.fullName}.`),
      );
    } catch (err) {
      popup.error(
        err instanceof ApiError
          ? err.message
          : bilingual("Không thể thay đổi trạng thái.", "Failed to update status."),
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const exportQuery = buildQueryString(false);
  const exportPath = exportQuery ? `/users/export/excel?${exportQuery}` : "/users/export/excel";

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex flex-col items-start gap-2 lg:items-end">
        <ExcelActionsBar
          exportPath={exportPath}
          exportFilename="sam-users-directory.xlsx"
          templatePath="/users/import/template"
          templateFilename="sam-users-import-template.xlsx"
          importPath="/users/import/excel"
          importTitleVi="Import Danh Sách Tín Hữu Từ Excel"
          importTitleEn="Import Member Accounts From Excel"
          onImportSuccess={() => {
            setPage(1);
            refreshUsers();
          }}
        />
      </div>


      <AdminFilterBar
        search={{
          label: bilingual("Tìm kiếm tín hữu", "Search member"),
          placeholder: bilingual("Tên, email hoặc SĐT...", "Name, email or phone..."),
          value: searchInput,
          onChange: updateSearch,
        }}
        loading={loading}
        onRefresh={refreshUsers}
      >
        <TactileSelect
          selectSize="compact"
          label={bilingual("Vai trò RBAC", "RBAC Role")}
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(1);
          }}
          options={[
            { value: "", label: bilingual("Tất cả vai trò", "All roles") },
            { value: "admin", label: bilingual("Quản trị viên (Admin)", "Administrator (Admin)") },
            { value: "user", label: bilingual("Thành viên (User)", "Member (User)") },
          ]}
        />

        <TactileSelect
          selectSize="compact"
          label={bilingual("Cơ sở (Campus)", "Campus")}
          value={campusFilter}
          onChange={(e) => {
            setCampusFilter(e.target.value);
            setPage(1);
          }}
          options={[
            { value: "all", label: bilingual("Tất cả cơ sở", "All campuses") },
            { value: "Dallas Main Campus", label: "Dallas Main Campus" },
            { value: "Houston Campus", label: "Houston Campus" },
            { value: "Fort Worth Campus", label: "Fort Worth Campus" },
            { value: "Austin Campus", label: "Austin Campus" },
          ]}
        />

        <TactileSelect
          selectSize="compact"
          containerClassName="col-span-2 lg:col-span-1"
          label={bilingual("Trạng thái", "Status")}
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          options={[
            { value: "", label: bilingual("Tất cả", "All") },
            { value: "true", label: bilingual("Đang hoạt động", "Active") },
            { value: "false", label: bilingual("Đã khóa", "Locked") },
          ]}
        />
      </AdminFilterBar>

      {/* Users Table */}
      <BentoCard
        title={bilingual("Danh Sách Tài Khoản Hệ Thống", "System Accounts Directory")}
        badge={
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
            {total} {bilingual("tài khoản", "users")}
          </span>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-amber-200 text-[11px] uppercase tracking-wider text-slate-500 font-serif bg-[#FCFBF8]">
                <th className="py-3 px-3">{bilingual("Tín Hữu / Nhân Sự", "Member / Staff")}</th>
                <th className="py-3 px-3">{bilingual("Liên Hệ", "Contact")}</th>
                <th className="py-3 px-3">{bilingual("Cơ Sở", "Campus")}</th>
                <th className="py-3 px-3">{bilingual("Vai Trò", "Role")}</th>
                <th className="py-3 px-3">{bilingual("Trạng Thái", "Status")}</th>
                <th className="py-3 px-3 text-right">{bilingual("Thao Tác", "Actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-amber-100">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="py-2.5 px-3" colSpan={6}>
                      <div className="h-5 bg-amber-100/70 rounded-lg w-full" />
                    </td>
                  </tr>
                ))
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    {bilingual("Không tìm thấy tài khoản nào khớp bộ lọc.", "No accounts found.")}
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const isSelf = currentUser?.id === u.id;
                  const isAdminRole = u.role === "admin" || u.role === "senior_pastor" || u.role === "ministry_leader";
                  return (
                    <tr key={u.id} className="hover:bg-amber-50/40 transition-colors">
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-full bg-primary-700 text-white font-serif font-bold flex items-center justify-center shrink-0">
                            {u.fullName.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                              <span>{u.fullName}</span>
                              {isSelf && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 font-bold">
                                  {bilingual("Bạn", "You")}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {u.authProvider ? `Auth: ${u.authProvider}` : "local"} •{" "}
                              {u.lastLoginAt
                                ? `${bilingual("Đăng nhập:", "Last:")} ${new Date(u.lastLoginAt).toLocaleDateString("vi-VN")}`
                                : bilingual("Chưa đăng nhập", "Never logged in")}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-2.5 px-3 space-y-0.5 text-slate-700">
                        <div className="flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{u.email}</span>
                        </div>
                        {u.phone && (
                          <div className="flex items-center gap-1.5 text-slate-500">
                            <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{u.phone}</span>
                          </div>
                        )}
                      </td>

                      <td className="py-2.5 px-3 text-slate-700">
                        <div className="inline-flex items-center gap-1 text-[11px]">
                          <MapPin className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                          <span>{u.campusId || "Dallas Main Campus"}</span>
                        </div>
                      </td>

                      <td className="py-2.5 px-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                            isAdminRole
                              ? "bg-indigo-50 text-indigo-900 border-indigo-200"
                              : "bg-slate-100 text-slate-700 border-slate-300"
                          }`}
                        >
                          <Shield className="w-3 h-3" />
                          <span>{isAdminRole ? "Admin" : "User"}</span>
                        </span>
                      </td>

                      <td className="py-2.5 px-3">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                            u.isActive
                              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                              : "bg-rose-50 text-rose-800 border-rose-200"
                          }`}
                        >
                          {u.isActive
                            ? bilingual("Hoạt động", "Active")
                            : bilingual("Đã khóa", "Locked")}
                        </span>
                      </td>

                      <td className="py-2.5 px-3">
                        <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                          <TactileButton
                            type="button"
                            variant="secondary"
                            size="compact"
                            disabled={isSelf || updatingId === u.id}
                            onClick={() => handleToggleRole(u)}
                          >
                            <Shield className="w-3.5 h-3.5 mr-1 text-indigo-700" />
                            <span>
                              {isAdminRole
                                ? bilingual("Hạ User", "Set User")
                                : bilingual("Cấp Admin", "Set Admin")}
                            </span>
                          </TactileButton>

                          <TactileButton
                            type="button"
                            variant={u.isActive ? "danger-outline" : "secondary"}
                            size="compact"
                            disabled={isSelf || updatingId === u.id}
                            onClick={() => handleToggleStatus(u)}
                          >
                            {u.isActive ? (
                              <>
                                <Lock className="w-3.5 h-3.5 mr-1" />
                                <span>{bilingual("Khóa", "Lock")}</span>
                              </>
                            ) : (
                              <>
                                <Unlock className="w-3.5 h-3.5 mr-1 text-emerald-700" />
                                <span>{bilingual("Mở", "Unlock")}</span>
                              </>
                            )}
                          </TactileButton>
                        </div>
                      </td>
                    </tr>
                  );
                })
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
    </div>
  );
}
