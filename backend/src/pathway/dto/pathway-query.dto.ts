import { IsEnum, IsOptional, IsString } from 'class-validator';
import { OptionalPaginationQueryDto } from '../../common/dto/pagination-query.dto.js';
import { BaptismStatus, SpiritualStage } from '../enums/pathway.enums.js';

export class PathwayQueryDto extends OptionalPaginationQueryDto {
  @IsOptional()
  @IsEnum(SpiritualStage)
  stage?: SpiritualStage;

  @IsOptional()
  @IsEnum(BaptismStatus)
  baptismStatus?: BaptismStatus;

  @IsOptional()
  @IsString()
  campusId?: string;

  @IsOptional()
  @IsString()
  search?: string;
}
