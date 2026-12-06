import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { OptionalPaginationQueryDto } from '../../common/dto/pagination-query.dto.js';

export class TeamQueryDto extends OptionalPaginationQueryDto {
  @ApiPropertyOptional({ description: 'Lọc theo cơ sở (Campus)' })
  @IsOptional()
  @IsString()
  campusId?: string;
}
