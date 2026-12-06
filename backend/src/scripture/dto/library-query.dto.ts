import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { OptionalPaginationQueryDto } from '../../common/dto/pagination-query.dto.js';
import { ScriptureTopic } from '../enums/scripture.enums.js';

export class ScriptureLibraryQueryDto extends OptionalPaginationQueryDto {
  @ApiPropertyOptional({ enum: ScriptureTopic, description: 'Lọc theo chủ đề câu gốc' })
  @IsOptional()
  @IsEnum(ScriptureTopic)
  topic?: ScriptureTopic;

  @ApiPropertyOptional({ description: 'Tìm theo câu gốc hoặc nội dung' })
  @IsOptional()
  @IsString()
  search?: string;
}
