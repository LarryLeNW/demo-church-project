"use client";

import React, { useCallback, useState } from "react";
import {
  BookOpen,
  Video,
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n/language-context";
import { usePopup } from "@/components/ui/popup-provider";
import { apiFetch, ApiError } from "@/lib/api/client";
import { useRefreshableRequest } from "@/lib/api/use-refreshable-request";
import { useDebouncedSearch } from "@/lib/use-debounced-search";
import {
  LIBRARY_CATEGORY_LABELS,
  LIBRARY_TYPE_LABELS,
  formatVideoDuration,
  type LibraryCategory,
  type LibraryResource,
  type LibraryResourceType,
} from "@/lib/api/library";
import { BentoCard } from "@/components/ui/bento-card";
import { TactileButton } from "@/components/ui/tactile-button";
import { AdminActionLink } from "@/components/admin/admin-action-link";
import { TactileSelect } from "@/components/ui/tactile-select";
import { AdminFilterBar } from "@/components/admin/admin-filter-bar";
import { PaginationBar, type PaginatedResponse } from "@/components/admin/pagination-bar";

export default function AdminLibraryPage() {
  const { isEn, bilingual } = useLanguage();
  const popup = usePopup();

  const [resources, setResources] = useState<LibraryResource[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [totalPages, setTotalPages] = useState(1);

  const { input: searchInput, query: search, update: updateSearch } = useDebouncedSearch(() => setPage(1));
  const [typeFilter, setTypeFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Modal tạo / sửa: null = đóng, "new" = tạo mới, LibraryResource = đang sửa

  const label = (entry: { vi: string; en: string }) => (isEn ? entry.en : entry.vi);
  const titleOf = (r: LibraryResource) => (isEn ? r.titleEn || r.titleVi : r.titleVi);

  const categoryOptions = (Object.keys(LIBRARY_CATEGORY_LABELS) as LibraryCategory[]).map((value) => ({
    value,
    label: label(LIBRARY_CATEGORY_LABELS[value]),
  }));
  const typeOptions = (Object.keys(LIBRARY_TYPE_LABELS) as LibraryResourceType[]).map((value) => ({
    value,
    label: label(LIBRARY_TYPE_LABELS[value]),
  }));

  const fetchResources = useCallback(async (signal: AbortSignal) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (search) params.set("search", search);
      if (typeFilter) params.set("type", typeFilter);
      if (categoryFilter) params.set("category", categoryFilter);
      if (statusFilter) params.set("isPublished", statusFilter);
      const res = await apiFetch<PaginatedResponse<LibraryResource>>(`/library/admin/list?${params}`, { signal });
      if (signal.aborted) return;
      setResources(res.items);
      setTotal(res.total);
      setTotalPages(res.totalPages);
    } catch (err) {
      if (signal.aborted) return;
      popup.error(
        err instanceof ApiError
          ? err.message
          : bilingual("Không thể tải thư viện.", "Unable to load library."),
      );
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [page, limit, search, typeFilter, categoryFilter, statusFilter, bilingual, popup]);

  const refreshResources = useRefreshableRequest(fetchResources);

  const handleTogglePublish = async (r: LibraryResource) => {
    setUpdatingId(r.id);
    try {
      const updated = await apiFetch<LibraryResource>(`/library/${r.id}`, {
        method: "PATCH",
        body: { isPublished: !r.isPublished },
      });
      setResources((prev) => prev.map((x) => (x.id === r.id ? updated : x)));
      popup.success(
        updated.isPublished
          ? bilingual(`Đã xuất bản "${r.titleVi}".`, `Published "${titleOf(r)}".`)
          : bilingual(`Đã ẩn "${r.titleVi}" khỏi trang Thư Viện.`, `Hid "${titleOf(r)}" from the Library page.`),
      );
    } catch (err) {
      popup.error(
        err instanceof ApiError
          ? err.message
          : bilingual("Không thể đổi trạng thái xuất bản.", "Failed to change publish status."),
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (r: LibraryResource) => {
    if (
      !(await popup.confirm(
        bilingual(
          `Xóa "${r.titleVi}" khỏi thư viện? Không thể hoàn tác.`,
          `Delete "${titleOf(r)}" from the library? This cannot be undone.`,
        ),
        { destructive: true, confirmLabel: bilingual("Xóa", "Delete") },
      ))
    ) {
      return;
    }

    setUpdatingId(r.id);
    try {
      await apiFetch(`/library/${r.id}`, { method: "DELETE" });
      popup.success(bilingual(`Đã xóa "${r.titleVi}".`, `Deleted "${titleOf(r)}".`));
      refreshResources();
    } catch (err) {
      popup.error(
        err instanceof ApiError
          ? err.message
          : bilingual("Không thể xóa tài liệu.", "Failed to delete resource."),
      );
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex flex-wrap items-center gap-2 lg:justify-end">
        <AdminActionLink variant="secondary" href="/dashboard/library/new/video">
          <Video className="w-4 h-4 text-primary-700" />
          <span>{bilingual("Thêm Video", "New Video")}</span>
        </AdminActionLink>
        <AdminActionLink variant="primary" href="/dashboard/library/new/book">
          <Plus className="w-4 h-4" />
          <span>{bilingual("Thêm Sách", "New Book")}</span>
        </AdminActionLink>
      </div>


      <AdminFilterBar
        search={{
          label: bilingual("Tìm kiếm", "Search"),
          placeholder: bilingual("Tiêu đề, tác giả hoặc mô tả...", "Title, author or description..."),
          value: searchInput,
          onChange: updateSearch,
        }}
        loading={loading}
        onRefresh={refreshResources}
      >
        <TactileSelect
          selectSize="compact"
          label={bilingual("Loại", "Type")}
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value);
            setPage(1);
          }}
          options={[{ value: "", label: bilingual("Sách & Video", "Books & Videos") }, ...typeOptions]}
        />

        <TactileSelect
          selectSize="compact"
          label={bilingual("Chủ đề", "Topic")}
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
          options={[{ value: "", label: bilingual("Tất cả chủ đề", "All topics") }, ...categoryOptions]}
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
            { value: "true", label: bilingual("Đã xuất bản", "Published") },
            { value: "false", label: bilingual("Bản nháp", "Draft") },
          ]}
        />
      </AdminFilterBar>

      {/* Resources Table */}
      <BentoCard
        title={bilingual("Danh Mục Thư Viện", "Library Catalog")}
        badge={
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
            {total} {bilingual("tài liệu", "items")}
          </span>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-amber-200 text-[11px] uppercase tracking-wider text-slate-500 font-serif bg-[#FCFBF8]">
                <th className="py-3 px-3">{bilingual("Tài Liệu", "Resource")}</th>
                <th className="py-3 px-3">{bilingual("Loại", "Type")}</th>
                <th className="py-3 px-3">{bilingual("Chủ Đề", "Topic")}</th>
                <th className="py-3 px-3">{bilingual("Chi Tiết", "Details")}</th>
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
              ) : resources.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    {bilingual("Chưa có tài liệu nào khớp bộ lọc.", "No resources found.")}
                  </td>
                </tr>
              ) : (
                resources.map((r) => (
                  <tr key={r.id} className="hover:bg-amber-50/40 transition-colors">
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2.5">
                        {r.coverUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={r.coverUrl}
                            alt=""
                            className="w-10 h-12 rounded-md object-cover border border-amber-200 shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-12 rounded-md bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
                            {r.type === "book" ? (
                              <BookOpen className="w-4 h-4 text-amber-700" />
                            ) : (
                              <Video className="w-4 h-4 text-amber-700" />
                            )}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 truncate max-w-[300px]">{titleOf(r)}</div>
                          <div className="text-[11px] text-slate-500 truncate max-w-[300px]">{r.author}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="inline-flex items-center gap-1 text-slate-700">
                        {r.type === "book" ? (
                          <BookOpen className="w-3.5 h-3.5 text-amber-700" />
                        ) : (
                          <Video className="w-3.5 h-3.5 text-amber-700" />
                        )}
                        {label(LIBRARY_TYPE_LABELS[r.type])}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-700">{label(LIBRARY_CATEGORY_LABELS[r.category])}</td>
                    <td className="py-2.5 px-3 text-slate-700">
                      {r.type === "book" ? (
                        <>
                          <div>
                            {r.pages ? `${r.pages} ${bilingual("trang", "pages")}` : "—"}
                            {r.format ? ` • ${r.format}` : ""}
                          </div>
                          <div className={`text-[11px] ${r.fileUrl ? "text-emerald-700" : "text-rose-700"}`}>
                            {r.fileUrl ? bilingual("Có file tải", "File attached") : bilingual("Chưa có file", "No file")}
                          </div>
                        </>
                      ) : (
                        <>
                          <div>{r.duration ? formatVideoDuration(r.duration) : "—"}</div>
                          <div className={`text-[11px] ${r.videoUrl ? "text-emerald-700" : "text-rose-700"}`}>
                            {r.videoUrl ? bilingual("Có video", "Video attached") : bilingual("Chưa có video", "No video")}
                          </div>
                        </>
                      )}
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                          r.isPublished
                            ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                            : "bg-slate-100 text-slate-700 border-slate-300"
                        }`}
                      >
                        {r.isPublished ? bilingual("Đã xuất bản", "Published") : bilingual("Bản nháp", "Draft")}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                        <AdminActionLink
                          href={"/dashboard/library/" + encodeURIComponent(r.id) + "/edit"}
                          iconOnly
                          disabled={updatingId === r.id}
                          title={bilingual("Sửa", "Edit")}
                          aria-label={bilingual("Sửa", "Edit")}
                        >
                          <Pencil aria-hidden="true" className="w-3.5 h-3.5 text-indigo-700" />
                        </AdminActionLink>
                        <TactileButton
                          type="button"
                          variant="secondary"
                          size="icon"
                          disabled={updatingId === r.id}
                          onClick={() => handleTogglePublish(r)}
                          title={r.isPublished ? bilingual("Ẩn", "Unpublish") : bilingual("Xuất bản", "Publish")}
                          aria-label={r.isPublished ? bilingual("Ẩn", "Unpublish") : bilingual("Xuất bản", "Publish")}
                        >
                          {r.isPublished ? (
                            <EyeOff aria-hidden="true" className="w-3.5 h-3.5 text-slate-600" />
                          ) : (
                            <Eye aria-hidden="true" className="w-3.5 h-3.5 text-emerald-700" />
                          )}
                        </TactileButton>
                        <TactileButton
                          type="button"
                          variant="danger-outline"
                          size="icon"
                          disabled={updatingId === r.id}
                          onClick={() => handleDelete(r)}
                          title={bilingual("Xóa", "Delete")}
                          aria-label={bilingual("Xóa", "Delete")}
                        >
                          <Trash2 aria-hidden="true" className="w-3.5 h-3.5" />
                        </TactileButton>
                      </div>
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
    </div>
  );
}
