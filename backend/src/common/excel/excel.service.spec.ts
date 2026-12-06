import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { ExcelService } from './excel.service.js';
import {
  buildPaginatedResult,
  hasPaginationParams,
  normalizePagination,
  paginateArray,
} from '../utils/pagination.util.js';

describe('ExcelService & Pagination Utilities', () => {
  const excelService = new ExcelService();

  it('builds an xlsx buffer and parses rows back accurately (handling title banner)', async () => {
    const buffer = await excelService.buildWorkbookBuffer({
      sheetName: 'Members',
      title: 'DANH SÁCH THỬ NGHIỆM',
      subtitle: 'Xuất tự động',
      columns: [
        { header: 'Họ và Tên (*)', key: 'fullName', width: 25 },
        { header: 'Email (*)', key: 'email', width: 28 },
        { header: 'Số Tiền', key: 'amount', width: 14, numFmt: '#,##0.00' },
      ],
      rows: [
        { fullName: 'Nguyễn Văn A', email: 'a@example.com', amount: 250 },
        { fullName: '=HYPERLINK("bad")', email: 'b@example.com', amount: 100 },
      ],
    });

    expect(Buffer.isBuffer(buffer)).toBe(true);
    expect(buffer.length).toBeGreaterThan(500);

    const parsed = await excelService.parseExcelBuffer(buffer, {
      headerMap: {
        'Ho va Ten': 'fullName',
        'Email': 'email',
        'So Tien': 'amount',
      },
      requiredKeys: ['fullName', 'email'],
    });

    expect(parsed).toHaveLength(2);
    expect(parsed[0].values.fullName).toBe('Nguyễn Văn A');
    expect(parsed[0].values.email).toBe('a@example.com');
    expect(parsed[0].values.amount).toBe('250');
    // Formula injection protection prepends single quote
    expect(parsed[1].values.fullName).toBe("'=HYPERLINK(\"bad\")");
  });

  it('throws BadRequestException when required columns are missing', async () => {
    const buffer = await excelService.buildWorkbookBuffer({
      sheetName: 'Bad',
      columns: [{ header: 'Ghi Chú', key: 'note' }],
      rows: [{ note: 'hello' }],
    });

    await expect(
      excelService.parseExcelBuffer(buffer, {
        headerMap: { 'Ghi Chu': 'note', Email: 'email' },
        requiredKeys: ['email'],
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('normalizes and paginates arrays cleanly', () => {
    expect(hasPaginationParams(undefined)).toBe(false);
    expect(hasPaginationParams({ page: 1 })).toBe(true);
    expect(normalizePagination({ page: -5, limit: 500 }, 20, 100)).toEqual({
      page: 1,
      limit: 100,
      skip: 0,
    });

    const page2 = paginateArray([1, 2, 3, 4, 5], { page: 2, limit: 2 });
    expect(page2).toEqual({
      items: [3, 4],
      total: 5,
      page: 2,
      limit: 2,
      totalPages: 3,
    });

    expect(buildPaginatedResult([], 0, 1, 20).totalPages).toBe(0);
  });
});
