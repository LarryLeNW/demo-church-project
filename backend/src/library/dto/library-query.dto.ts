import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { LibraryCategory, LibraryResourceType } from '../enums/library.enums.js';

export class LibraryQueryDto {
  @ApiPropertyOptional({ default: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page = 1;

  @ApiPropertyOptional({ default: 20 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  limit = 20;

  @ApiPropertyOptional({ description: 'Tìm theo tiêu đề, tác giả hoặc mô tả' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: LibraryResourceType })
  @IsOptional()
  @IsEnum(LibraryResourceType)
  type?: LibraryResourceType;

  @ApiPropertyOptional({ enum: LibraryCategory })
  @IsOptional()
  @IsEnum(LibraryCategory)
  category?: LibraryCategory;

  @ApiPropertyOptional({ description: 'Chỉ dùng cho admin: lọc theo trạng thái xuất bản' })
  @IsOptional()
  @Transform(({ value }) => (value === 'true' ? true : value === 'false' ? false : value))
  @IsBoolean()
  isPublished?: boolean;
}
