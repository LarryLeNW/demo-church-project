import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { OptionalPaginationQueryDto } from '../../common/dto/pagination-query.dto.js';

export class GroupAttendanceQueryDto extends OptionalPaginationQueryDto {
  @ApiPropertyOptional({ example: '2026-11-08', description: 'Lọc theo ngày sinh hoạt (YYYY-MM-DD)' })
  @IsOptional()
  @IsString()
  sessionDate?: string;
}
