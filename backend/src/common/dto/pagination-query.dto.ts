import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

/**
 * DTO phân trang chuẩn cho các endpoint danh sách.
 */
export class PaginationQueryDto {
  @ApiPropertyOptional({ default: 1, minimum: 1, description: 'Trang hiện tại (bắt đầu từ 1)' })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page = 1;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 100, description: 'Số bản ghi mỗi trang' })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  limit = 20;
}

/**
 * DTO phân trang tùy chọn: giữ tương thích ngược với caller không truyền page/limit,
 * và trả về cấu trúc phân trang chuẩn khi có truyền page hoặc limit.
 */
export class OptionalPaginationQueryDto {
  @ApiPropertyOptional({ minimum: 1, description: 'Trang hiện tại (nếu muốn phân trang)' })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page?: number;

  @ApiPropertyOptional({ minimum: 1, maximum: 100, description: 'Số bản ghi mỗi trang (tối đa 100)' })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  limit?: number;
}
