import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '../common/decorators/public.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { Role } from '../common/enums/role.enum.js';
import { UploadMedia } from '../common/media/media-upload.interceptor.js';
import { CreateLibraryResourceDto } from './dto/create-library-resource.dto.js';
import { LibraryQueryDto } from './dto/library-query.dto.js';
import { UpdateLibraryResourceDto } from './dto/update-library-resource.dto.js';
import { LibraryService } from './library.service.js';

const LIBRARY_MEDIA = { coverUrl: 'image', fileUrl: 'book', videoUrl: 'video' } as const;

@ApiTags('Spiritual Library (Thư Viện Sách & Video Bồi Linh)')
@ApiBearerAuth()
@Controller('library')
export class LibraryController {
  constructor(private readonly libraryService: LibraryService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Danh sách sách & video bồi linh đã xuất bản (công khai)' })
  @ApiResponse({ status: 200, description: 'Danh sách tài liệu thư viện đã xuất bản' })
  findPublished(@Query() query: LibraryQueryDto) {
    return this.libraryService.findAll(query, { publishedOnly: true });
  }

  @Roles(Role.Admin)
  @Get('admin/list')
  @ApiOperation({ summary: 'Danh sách toàn bộ tài liệu thư viện, gồm cả bản nháp (Admin)' })
  @ApiResponse({ status: 200, description: 'Danh sách tài liệu thư viện' })
  findAllForAdmin(@Query() query: LibraryQueryDto) {
    return this.libraryService.findAll(query, { publishedOnly: false });
  }

  @Roles(Role.Admin)
  @Get('admin/:id')
  @ApiOperation({ summary: 'Xem chi tiết tài liệu thư viện để chỉnh sửa (Admin)' })
  @ApiResponse({ status: 200, description: 'Chi tiết tài liệu thư viện' })
  findForAdmin(@Param('id', ParseUUIDPipe) id: string) {
    return this.libraryService.findById(id);
  }

  @Roles(Role.Admin)
  @Post()
  @UploadMedia(LIBRARY_MEDIA)
  @ApiOperation({ summary: 'Thêm sách / video mới vào thư viện (Admin)' })
  @ApiResponse({ status: 201, description: 'Tài liệu đã tạo' })
  create(@Body() dto: CreateLibraryResourceDto) {
    return this.libraryService.create(dto);
  }

  @Roles(Role.Admin)
  @Patch(':id')
  @UploadMedia(LIBRARY_MEDIA)
  @ApiOperation({ summary: 'Cập nhật tài liệu thư viện (Admin)' })
  @ApiResponse({ status: 200, description: 'Tài liệu đã cập nhật' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateLibraryResourceDto) {
    return this.libraryService.update(id, dto);
  }

  @Roles(Role.Admin)
  @Delete(':id')
  @ApiOperation({ summary: 'Xóa tài liệu thư viện (Admin)' })
  @ApiResponse({ status: 200, description: 'Đã xóa tài liệu' })
  delete(@Param('id', ParseUUIDPipe) id: string) {
    return this.libraryService.delete(id);
  }
}
