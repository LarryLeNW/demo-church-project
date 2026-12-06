import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { OptionalPaginationQueryDto } from '../../common/dto/pagination-query.dto.js';
import { Classroom } from '../enums/children.enums.js';

export class ActiveRosterQueryDto extends OptionalPaginationQueryDto {
  @ApiPropertyOptional({ enum: Classroom, description: 'Lọc theo phòng học lớp Thiếu Nhi' })
  @IsOptional()
  @IsEnum(Classroom)
  classroom?: Classroom;
}
