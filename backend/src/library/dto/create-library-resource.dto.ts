import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';
import { LibraryCategory, LibraryResourceType } from '../enums/library.enums.js';

// Chỉ chấp nhận link http(s) hoặc đường dẫn tương đối của site (VD: /covers/a.svg), chặn javascript: / data:
const SAFE_URL = /^(https?:\/\/|\/(?!\/))\S+$/i;
const SAFE_URL_MESSAGE = 'Đường dẫn phải bắt đầu bằng http(s):// hoặc /';

export class CreateLibraryResourceDto {
  @ApiProperty({ enum: LibraryResourceType, example: LibraryResourceType.Book })
  @IsEnum(LibraryResourceType)
  type: LibraryResourceType;

  @ApiProperty({ example: 'Nguyên Tắc Môn Đồ Hóa Vững Vàng' })
  @IsString()
  @IsNotEmpty({ message: 'Tiêu đề tiếng Việt không được để trống' })
  @MaxLength(200)
  titleVi: string;

  @ApiPropertyOptional({ example: 'Foundations of Solid Discipleship' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  titleEn?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  descriptionVi?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  descriptionEn?: string | null;

  @ApiProperty({ example: 'Chấp sự Tabitha Nguyen' })
  @IsString()
  @IsNotEmpty({ message: 'Tác giả / diễn giả không được để trống' })
  @MaxLength(150)
  author: string;

  @ApiPropertyOptional({ example: 'Chủ tịch SAM • Giảng viên Môn đồ hóa' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  authorRoleVi?: string | null;

  @ApiPropertyOptional({ example: 'SAM President • Discipleship Faculty' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  authorRoleEn?: string | null;

  @ApiPropertyOptional({ enum: LibraryCategory, default: LibraryCategory.Discipleship })
  @IsOptional()
  @IsEnum(LibraryCategory)
  category?: LibraryCategory;

  @ApiPropertyOptional({ example: '/covers/discipleship-101.svg' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  @Matches(SAFE_URL, { message: SAFE_URL_MESSAGE })
  coverUrl?: string | null;

  @ApiPropertyOptional({ example: 'https://example.com/books/discipleship.pdf' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  @Matches(SAFE_URL, { message: SAFE_URL_MESSAGE })
  fileUrl?: string | null;

  @ApiPropertyOptional({ example: 'https://www.youtube.com/watch?v=abc' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  @Matches(SAFE_URL, { message: SAFE_URL_MESSAGE })
  videoUrl?: string | null;

  @ApiPropertyOptional({ example: 148 })
  @IsOptional()
  @IsInt()
  @Min(0)
  pages?: number | null;

  @ApiPropertyOptional({ example: '3.4 MB' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  fileSize?: string | null;

  @ApiPropertyOptional({ example: 'PDF' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  format?: string | null;

  @ApiPropertyOptional({ example: 2535, description: 'Thời lượng video (giây)' })
  @IsOptional()
  @IsInt()
  @Min(0)
  duration?: number | null;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsInt()
  @Min(0)
  orderIndex?: number;
}
