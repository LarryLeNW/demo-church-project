import type { ObjectLiteral, SelectQueryBuilder } from 'typeorm';

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
}

export function normalizePagination(
  params?: PaginationParams,
  defaultLimit = 20,
  maxLimit = 100,
): { page: number; limit: number; skip: number } {
  const rawPage = Number(params?.page);
  const rawLimit = Number(params?.limit);

  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 1
      ? Math.min(Math.floor(rawLimit), maxLimit)
      : defaultLimit;

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
}

export function hasPaginationParams(params?: PaginationParams): boolean {
  return params?.page !== undefined || params?.limit !== undefined;
}

export function buildPaginatedResult<T>(
  items: T[],
  total: number,
  page: number,
  limit: number,
): PaginatedResult<T> {
  return {
    items,
    total,
    page,
    limit,
    totalPages: total > 0 ? Math.ceil(total / limit) : 0,
  };
}

export function paginateArray<T>(
  allItems: T[],
  params?: PaginationParams,
  defaultLimit = 20,
  maxLimit = 100,
): PaginatedResult<T> {
  const { page, limit, skip } = normalizePagination(params, defaultLimit, maxLimit);
  const items = allItems.slice(skip, skip + limit);
  return buildPaginatedResult(items, allItems.length, page, limit);
}

export async function paginateQueryBuilder<T extends ObjectLiteral>(
  qb: SelectQueryBuilder<T>,
  params?: PaginationParams,
  defaultLimit = 20,
  maxLimit = 100,
): Promise<PaginatedResult<T>> {
  const { page, limit, skip } = normalizePagination(params, defaultLimit, maxLimit);
  const [items, total] = await qb.skip(skip).take(limit).getManyAndCount();
  return buildPaginatedResult(items, total, page, limit);
}
