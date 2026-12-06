"use client";

import React, { useRef, useState } from "react";
import {
  Download,
  FileSpreadsheet,
  Upload,
  X,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { apiDownloadBlob, apiFetch, ApiError } from "@/lib/api/client";
import { useLanguage } from "@/lib/i18n/language-context";
import { usePopup } from "@/components/ui/popup-provider";
import { TactileButton } from "@/components/ui/tactile-button";

export interface ExcelImportSummary {
  totalRows: number;
  importedCount: number;
  skippedCount: number;
  errors: Array<{ row: number; message: string }>;
}

interface ExcelActionsBarProps {
  exportPath: string;
  exportFilename: string;
  templatePath?: string;
  templateFilename?: string;
  importPath?: string;
  onImportSuccess?: () => void;
  importTitleVi?: string;
  importTitleEn?: string;
}

export function ExcelActionsBar({
  exportPath,
  exportFilename,
  templatePath,
  templateFilename,
  importPath,
  onImportSuccess,
  importTitleVi = "Import Dữ Liệu Từ Excel (.xlsx)",
  importTitleEn = "Import Data From Excel (.xlsx)",
}: ExcelActionsBarProps) {
  const { isEn, bilingual } = useLanguage();
  const popup = usePopup();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [exporting, setExporting] = useState(false);
  const [downloadingTpl, setDownloadingTpl] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [summary, setSummary] = useState<ExcelImportSummary | null>(null);

  const handleExport = async () => {
    setExporting(true);
    try {
      await apiDownloadBlob(exportPath, exportFilename);
    } catch (err) {
      popup.error(
        err instanceof ApiError
          ? err.message
          : bilingual("Không thể xuất file Excel.", "Failed to export Excel file."),
      );
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadTemplate = async () => {
    if (!templatePath) return;
    setDownloadingTpl(true);
    try {
      await apiDownloadBlob(templatePath, templateFilename || "template.xlsx");
    } catch (err) {
      popup.error(
        err instanceof ApiError
          ? err.message
          : bilingual("Không thể tải file mẫu.", "Failed to download template."),
      );
    } finally {
      setDownloadingTpl(false);
    }
  };

  const handleUploadImport = async () => {
    if (!importPath || !selectedFile) return;
    setImporting(true);
    setSummary(null);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const res = await apiFetch<ExcelImportSummary>(importPath, {
        method: "POST",
        body: formData,
      });
      setSummary(res);
      if (res.importedCount > 0 && onImportSuccess) {
        onImportSuccess();
      }
    } catch (err) {
      popup.error(
        err instanceof ApiError
          ? err.message
          : bilingual("Import Excel thất bại.", "Excel import failed."),
      );
    } finally {
      setImporting(false);
    }
  };

  const resetModal = () => {
    setShowImportModal(false);
    setSelectedFile(null);
    setSummary(null);
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-1.5">
        <TactileButton
          type="button"
          variant="secondary"
          size="compact"
          disabled={exporting}
          onClick={handleExport}
        >
          {exporting ? (
            <Loader2 aria-hidden="true" className="mr-1.5 size-3.5 animate-spin text-emerald-700" />
          ) : (
            <Download aria-hidden="true" className="mr-1.5 size-3.5 text-emerald-700" />
          )}
          <span>{isEn ? "Export Excel" : "Xuất Excel"}</span>
        </TactileButton>

        {importPath && (
          <TactileButton
            type="button"
            variant="secondary"
            size="compact"
            onClick={() => {
              setSummary(null);
              setSelectedFile(null);
              setShowImportModal(true);
            }}
          >
            <Upload aria-hidden="true" className="mr-1.5 size-3.5 text-primary-700" />
            <span>{isEn ? "Import Excel" : "Nhập Excel"}</span>
          </TactileButton>
        )}
      </div>


      {showImportModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-lg bg-white rounded-3xl border border-amber-200 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-[#FCFBF8] border-b border-amber-200/70 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-base text-slate-900">
                    {isEn ? importTitleEn : importTitleVi}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {bilingual("Chỉ hỗ trợ định dạng .xlsx (tối đa 10MB)", "Supports .xlsx format only (max 10MB)")}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={resetModal}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-amber-50 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {templatePath && (
                <div className="p-3.5 rounded-2xl bg-[#FCFBF8] border border-amber-200/70 flex items-center justify-between gap-3">
                  <div className="text-xs text-slate-700">
                    <p className="font-semibold text-slate-900">
                      {bilingual("Bước 1: Tải file mẫu chuẩn cột", "Step 1: Download standard template")}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {bilingual("File mẫu có sẵn hướng dẫn giá trị hợp lệ.", "Includes sample rows and valid code guide.")}
                    </p>
                  </div>
                  <TactileButton
                    type="button"
                    variant="secondary"
                    size="compact"
                    disabled={downloadingTpl}
                    onClick={handleDownloadTemplate}
                  >
                    <Download className="w-3.5 h-3.5 mr-1.5 text-amber-800" />
                    <span>{bilingual("Tải Mẫu", "Template")}</span>
                  </TactileButton>
                </div>
              )}

              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-800 block">
                  {bilingual("Bước 2: Chọn file Excel (.xlsx) để tải lên", "Step 2: Select .xlsx file to upload")}
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  onChange={(e) => {
                    setSelectedFile(e.target.files?.[0] || null);
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full p-5 rounded-2xl border-2 border-dashed border-amber-300 bg-amber-50/40 hover:bg-amber-50 transition-colors text-center cursor-pointer space-y-1.5"
                >
                  <Upload className="w-6 h-6 text-primary-700 mx-auto" />
                  <p className="text-xs font-semibold text-slate-800">
                    {selectedFile
                      ? selectedFile.name
                      : bilingual("Bấm để chọn file .xlsx từ máy tính", "Click to browse .xlsx file")}
                  </p>
                  {selectedFile && (
                    <p className="text-[11px] text-slate-500">
                      {(selectedFile.size / 1024).toFixed(1)} KB
                    </p>
                  )}
                </button>
              </div>


              {summary && (
                <div className="p-4 rounded-2xl bg-[#FCFBF8] border border-amber-200 space-y-2.5 text-xs">
                  <div className="flex items-center gap-2 font-semibold text-slate-900">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                    <span>
                      {bilingual(
                        `Đã xử lý ${summary.totalRows} dòng: Thành công ${summary.importedCount}, Bỏ qua ${summary.skippedCount}`,
                        `Processed ${summary.totalRows} rows: Imported ${summary.importedCount}, Skipped ${summary.skippedCount}`,
                      )}
                    </span>
                  </div>
                  {summary.errors.length > 0 && (
                    <div className="max-h-36 overflow-y-auto rounded-xl border border-rose-200 bg-rose-50/70 p-2.5 space-y-1">
                      {summary.errors.map((err, i) => (
                        <div key={i} className="text-[11px] text-rose-800">
                          <span className="font-bold">
                            {bilingual(`Dòng ${err.row}:`, `Row ${err.row}:`)}
                          </span>{" "}
                          {err.message}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="px-6 py-4 bg-[#FCFBF8] border-t border-amber-200/70 flex items-center justify-end gap-2.5">
              <TactileButton type="button" variant="secondary" size="compact" onClick={resetModal}>
                {bilingual("Đóng", "Close")}
              </TactileButton>
              <TactileButton
                type="button"
                variant="primary"
                size="compact"
                disabled={!selectedFile || importing}
                onClick={handleUploadImport}
              >
                {importing ? (
                  <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4 mr-1.5" />
                )}
                <span>{importing ? bilingual("Đang Import...", "Importing...") : bilingual("Thực Hiện Import", "Run Import")}</span>
              </TactileButton>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
