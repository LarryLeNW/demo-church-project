import { BadRequestException, Injectable } from '@nestjs/common';
import ExcelJS from 'exceljs';
import type { Response } from 'express';
import type {
  ExcelColumnConfig,
  ExcelSheetDefinition,
  ParsedExcelRow,
} from './excel.types.js';

const HEADER_BG = 'FF312E81'; // Royal Majesty Indigo
const TITLE_TEXT = 'FF312E81';
const SUBTITLE_TEXT = 'FFB45309'; // Covenant Gold
const ZEBRA_BG = 'FFFBF9F5'; // Sacred Parchment
const BORDER_COLOR = 'FFE2E8F0';
const MAX_IMPORT_ROWS = 5000;

@Injectable()
export class ExcelService {
  /**
   * Xuất 1 sheet Excel (.xlsx) có định dạng tiêu chuẩn SAM.
   */
  async buildWorkbookBuffer<T extends Record<string, unknown>>(
    sheet: ExcelSheetDefinition<T>,
  ): Promise<Buffer> {
    return this.buildMultiSheetWorkbookBuffer([sheet as ExcelSheetDefinition<Record<string, unknown>>]);
  }

  /**
   * Xuất workbook nhiều sheet (.xlsx) với header nổi bật, tự động giãn độ rộng cột.
   */
  async buildMultiSheetWorkbookBuffer(
    sheets: ExcelSheetDefinition<Record<string, unknown>>[],
  ): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'SAM Church LMS Platform';
    workbook.created = new Date();

    for (const sheetDef of sheets) {
      this.appendSheet(workbook, sheetDef);
    }

    const arrayBuffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(arrayBuffer);
  }

  /**
   * Đọc file Excel (.xlsx) upload từ client, tự động nhận diện dòng header (bỏ qua dòng tiêu đề banner nếu có)
   * và chuẩn hóa giá trị các ô thành map { key: stringValue }.
   */
  async parseExcelBuffer(
    buffer: Buffer,
    options: {
      headerMap: Record<string, string>;
      sheetIndex?: number;
      requiredKeys?: string[];
    },
  ): Promise<ParsedExcelRow[]> {
    if (!buffer || buffer.length === 0) {
      throw new BadRequestException('File Excel tải lên bị rỗng.');
    }

    const workbook = new ExcelJS.Workbook();
    try {
      await workbook.xlsx.load(buffer as unknown as Parameters<ExcelJS.Workbook['xlsx']['load']>[0]);
    } catch {
      throw new BadRequestException('Không thể đọc file Excel. Vui lòng sử dụng định dạng .xlsx hợp lệ.');
    }

    const sheet = workbook.worksheets[(options.sheetIndex ?? 0)];
    if (!sheet) {
      throw new BadRequestException('File Excel không có sheet dữ liệu nào.');
    }

    const normalizedAliasMap = this.buildNormalizedAliasMap(options.headerMap);
    const { headerRowNumber, columnKeyByIndex } = this.detectHeaderRow(sheet, normalizedAliasMap);

    if (headerRowNumber === -1 || columnKeyByIndex.size === 0) {
      throw new BadRequestException(
        'Không nhận diện được các cột tiêu đề hợp lệ. Vui lòng tải file mẫu (.xlsx) mới nhất để nhập dữ liệu.',
      );
    }

    if (options.requiredKeys?.length) {
      const mappedKeys = new Set(columnKeyByIndex.values());
      const missing = options.requiredKeys.filter((k) => !mappedKeys.has(k));
      if (missing.length > 0) {
        throw new BadRequestException(
          `File Excel thiếu các cột bắt buộc: ${missing.join(', ')}`,
        );
      }
    }

    const rows: ParsedExcelRow[] = [];
    for (let r = headerRowNumber + 1; r <= sheet.rowCount; r++) {
      if (rows.length >= MAX_IMPORT_ROWS) {
        throw new BadRequestException(`Mỗi lần import tối đa ${MAX_IMPORT_ROWS} dòng dữ liệu.`);
      }

      const row = sheet.getRow(r);
      const values: Record<string, string> = {};
      let hasAnyValue = false;

      for (const [colIdx, key] of columnKeyByIndex.entries()) {
        const cellText = this.extractCellText(row.getCell(colIdx));
        if (cellText !== '') {
          hasAnyValue = true;
        }
        values[key] = cellText;
      }

      if (hasAnyValue) {
        rows.push({ rowNumber: r, values });
      }
    }

    if (rows.length === 0) {
      throw new BadRequestException('File Excel không có dòng dữ liệu nào để import.');
    }

    return rows;
  }

  /**
   * Trả buffer file .xlsx về HTTP Response với header chuẩn.
   */
  sendWorkbookResponse(res: Response, buffer: Buffer, filename: string): void {
    const safeFilename = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}"`);
    res.setHeader('Cache-Control', 'no-store');
    res.send(buffer);
  }

  private appendSheet(
    workbook: ExcelJS.Workbook,
    sheetDef: ExcelSheetDefinition<Record<string, unknown>>,
  ): void {
    const safeName = sheetDef.sheetName.slice(0, 31).replace(/[*?:\\/[\]]/g, ' ');
    const worksheet = workbook.addWorksheet(safeName || 'Data');
    const colCount = Math.max(sheetDef.columns.length, 1);

    let currentRow = 1;

    if (sheetDef.title) {
      const titleRow = worksheet.getRow(currentRow);
      titleRow.getCell(1).value = sheetDef.title;
      titleRow.getCell(1).font = { name: 'Calibri', size: 14, bold: true, color: { argb: TITLE_TEXT } };
      titleRow.height = 24;
      if (colCount > 1) {
        worksheet.mergeCells(currentRow, 1, currentRow, colCount);
      }
      currentRow++;
    }

    if (sheetDef.subtitle) {
      const subRow = worksheet.getRow(currentRow);
      subRow.getCell(1).value = sheetDef.subtitle;
      subRow.getCell(1).font = { name: 'Calibri', size: 10, italic: true, color: { argb: SUBTITLE_TEXT } };
      subRow.height = 18;
      if (colCount > 1) {
        worksheet.mergeCells(currentRow, 1, currentRow, colCount);
      }
      currentRow++;
    }

    if (sheetDef.title || sheetDef.subtitle) {
      currentRow++; // Blank spacer row
    }

    const headerRowIndex = currentRow;
    const headerRow = worksheet.getRow(headerRowIndex);
    headerRow.height = 24;

    sheetDef.columns.forEach((col, idx) => {
      const cell = headerRow.getCell(idx + 1);
      cell.value = col.header;
      cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_BG } };
      cell.alignment = { vertical: 'middle', horizontal: col.alignment ?? 'left', wrapText: true };
      cell.border = {
        top: { style: 'thin', color: { argb: BORDER_COLOR } },
        bottom: { style: 'thin', color: { argb: BORDER_COLOR } },
        left: { style: 'thin', color: { argb: BORDER_COLOR } },
        right: { style: 'thin', color: { argb: BORDER_COLOR } },
      };
    });

    worksheet.views = [{ state: 'frozen', ySplit: headerRowIndex }];

    const maxLengths = sheetDef.columns.map((c) => c.header.length + 4);

    sheetDef.rows.forEach((rowData, rIdx) => {
      const excelRow = worksheet.getRow(headerRowIndex + 1 + rIdx);
      const isEven = rIdx % 2 === 1;

      sheetDef.columns.forEach((col, cIdx) => {
        const cell = excelRow.getCell(cIdx + 1);
        const formatted = this.sanitizeCellValue(rowData[col.key]);
        cell.value = formatted;
        cell.font = { name: 'Calibri', size: 10 };
        cell.alignment = { vertical: 'middle', horizontal: col.alignment ?? 'left', wrapText: false };
        if (col.numFmt) {
          cell.numFmt = col.numFmt;
        }
        if (isEven) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ZEBRA_BG } };
        }
        cell.border = {
          bottom: { style: 'thin', color: { argb: BORDER_COLOR } },
          left: { style: 'thin', color: { argb: BORDER_COLOR } },
          right: { style: 'thin', color: { argb: BORDER_COLOR } },
        };

        const len = formatted === null || formatted === undefined ? 0 : String(formatted).length;
        if (len + 3 > maxLengths[cIdx]) {
          maxLengths[cIdx] = len + 3;
        }
      });
    });

    sheetDef.columns.forEach((col: ExcelColumnConfig<Record<string, unknown>>, cIdx) => {
      const column = worksheet.getColumn(cIdx + 1);
      column.width = col.width ?? Math.min(Math.max(maxLengths[cIdx], 12), 48);
    });
  }

  private sanitizeCellValue(value: unknown): ExcelJS.CellValue {
    if (value === null || value === undefined) return '';
    if (value instanceof Date || typeof value === 'number' || typeof value === 'boolean') {
      return value;
    }
    const text = String(value);
    // Ngăn chặn CSV/Excel Formula Injection khi người dùng mở file bằng Excel
    if (/^[=+\-@\t\r]/.test(text)) {
      return `'${text}`;
    }
    return text;
  }

  private normalizeHeader(text: string): string {
    return text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[đĐ]/g, 'd')
      .replace(/\([^)]*\)/g, '')
      .replace(/[*:#]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  private buildNormalizedAliasMap(headerMap: Record<string, string>): Map<string, string> {
    const map = new Map<string, string>();
    for (const [alias, targetKey] of Object.entries(headerMap)) {
      const normalized = this.normalizeHeader(alias);
      if (normalized) {
        map.set(normalized, targetKey);
      }
      map.set(this.normalizeHeader(targetKey), targetKey);
    }
    return map;
  }

  private detectHeaderRow(
    sheet: ExcelJS.Worksheet,
    aliasMap: Map<string, string>,
  ): { headerRowNumber: number; columnKeyByIndex: Map<number, string> } {
    const scanLimit = Math.min(sheet.rowCount, 10);
    let bestRow = -1;
    let bestMap = new Map<number, string>();

    for (let r = 1; r <= scanLimit; r++) {
      const row = sheet.getRow(r);
      const currentMap = new Map<number, string>();

      row.eachCell({ includeEmpty: false }, (cell, colNumber) => {
        const text = this.extractCellText(cell);
        const normalized = this.normalizeHeader(text);
        const matchedKey = aliasMap.get(normalized);
        if (matchedKey) {
          currentMap.set(colNumber, matchedKey);
        }
      });

      if (currentMap.size > bestMap.size) {
        bestMap = currentMap;
        bestRow = r;
      }
    }

    return { headerRowNumber: bestRow, columnKeyByIndex: bestMap };
  }

  private extractCellText(cell: ExcelJS.Cell): string {
    const val = cell.value;
    if (val === null || val === undefined) return '';
    if (val instanceof Date) return val.toISOString().slice(0, 10);
    if (typeof val === 'object') {
      if ('text' in val && typeof val.text === 'string') return val.text.trim();
      if ('result' in val && val.result !== undefined && val.result !== null) {
        return String(val.result).trim();
      }
      if ('richText' in val && Array.isArray(val.richText)) {
        return val.richText.map((rt) => rt.text).join('').trim();
      }
    }
    return String(val).trim();
  }
}
