export type ExcelCellValue = string | number | boolean | Date | null | undefined;

export interface ExcelColumnConfig<T extends Record<string, unknown> = Record<string, unknown>> {
  /** Header hiển thị trên dòng tiêu đề Excel */
  header: string;
  /** Key tương ứng trong object dữ liệu */
  key: keyof T & string;
  /** Chiều rộng cột gợi ý */
  width?: number;
  /** Căn lề nội dung */
  alignment?: 'left' | 'center' | 'right';
  /** Format số/tiền tệ Excel (vd: '#,##0.00', '$#,##0.00', 'yyyy-mm-dd') */
  numFmt?: string;
}

export interface ExcelSheetDefinition<T extends Record<string, unknown> = Record<string, unknown>> {
  sheetName: string;
  title?: string;
  subtitle?: string;
  columns: ExcelColumnConfig<T>[];
  rows: T[];
}

export interface ParsedExcelRow {
  rowNumber: number;
  values: Record<string, string>;
}

export interface ExcelImportError {
  row: number;
  message: string;
}

export interface ExcelImportSummary<T = unknown> {
  totalRows: number;
  importedCount: number;
  skippedCount: number;
  errors: ExcelImportError[];
  items?: T[];
}
