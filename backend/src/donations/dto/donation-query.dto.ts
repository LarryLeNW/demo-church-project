import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto.js';
import { DonationStatus, FundType } from '../enums/donation.enums.js';

export class DonationQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: FundType })
  @IsOptional()
  @IsEnum(FundType)
  fundType?: FundType;

  @ApiPropertyOptional({ enum: DonationStatus })
  @IsOptional()
  @IsEnum(DonationStatus)
  status?: DonationStatus;

  @ApiPropertyOptional({ example: 2026, description: 'Năm tính thuế IRS 501(c)(3)' })
  @Type(() => Number)
  @IsInt()
  @Min(2020)
  @Max(2035)
  @IsOptional()
  year?: number;

  @ApiPropertyOptional({ description: 'Tìm theo tên người dâng, email hoặc mã biên nhận' })
  @IsOptional()
  @IsString()
  search?: string;
}
