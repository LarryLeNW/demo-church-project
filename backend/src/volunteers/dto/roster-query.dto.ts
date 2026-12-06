import { IsDateString, IsEnum, IsOptional, IsString } from 'class-validator';
import { OptionalPaginationQueryDto } from '../../common/dto/pagination-query.dto.js';
import { RosterStatus } from '../enums/volunteer.enums.js';

export class RosterQueryDto extends OptionalPaginationQueryDto {
  @IsOptional()
  @IsDateString()
  serviceDate?: string;

  @IsOptional()
  @IsString()
  campusId?: string;

  @IsOptional()
  @IsString()
  teamId?: string;

  @IsOptional()
  @IsEnum(RosterStatus)
  status?: RosterStatus;
}
