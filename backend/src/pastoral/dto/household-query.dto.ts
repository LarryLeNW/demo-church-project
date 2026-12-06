import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { OptionalPaginationQueryDto } from '../../common/dto/pagination-query.dto.js';

export class HouseholdQueryDto extends OptionalPaginationQueryDto {
  @ApiPropertyOptional({ description: 'Lọc theo cơ sở (Campus)' })
  @IsOptional()
  @IsString()
  campusId?: string;

  @ApiPropertyOptional({ description: 'Tìm theo tên gia đình, thành phố, zipcode hoặc SĐT' })
  @IsOptional()
  @IsString()
  search?: string;
}
