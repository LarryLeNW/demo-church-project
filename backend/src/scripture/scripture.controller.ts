import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { Role } from '../common/enums/role.enum.js';
import { EXCEL_UPLOAD_OPTIONS, type UploadedExcelFile } from '../common/excel/excel-upload.util.js';
import { ExcelService } from '../common/excel/excel.service.js';
import { AddMemoryVerseDto } from './dto/add-memory-verse.dto.js';
import { ScriptureLibraryQueryDto } from './dto/library-query.dto.js';
import { ReviewVerseDto } from './dto/review-verse.dto.js';
import { ScriptureQueryDto } from './dto/scripture-query.dto.js';
import { ScriptureService } from './scripture.service.js';

@ApiTags('Scripture Memory SRS (Ghi Nhớ Lời Chúa Theo Thuật Toán Ngắt Quãng)')
@ApiBearerAuth()
@Controller('scripture')
export class ScriptureController {
  constructor(
    private readonly scriptureService: ScriptureService,
    private readonly excelService: ExcelService,
  ) {}

  @Public()
  @Get('library')
  @ApiOperation({ summary: 'Xem danh mục các câu gốc mẫu theo chủ đề của Hội Thánh (hỗ trợ ?page=&limit=)' })
  @ApiResponse({ status: 200, description: 'Danh mục câu gốc mẫu' })
  getLibrary(@Query() query: ScriptureLibraryQueryDto) {
    return this.scriptureService.getVerseLibrary(query);
  }

  @Roles(Role.SeniorPastor, Role.Admin, Role.MinistryLeader)
  @Get('library/export/excel')
  @ApiOperation({ summary: 'Xuất thư viện câu gốc Lời Chúa ra file Excel (.xlsx)' })
  @ApiResponse({ status: 200, description: 'File Excel thư viện câu gốc' })
  async exportLibraryExcel(@Query() query: ScriptureLibraryQueryDto, @Res() res: Response) {
    const buffer = await this.scriptureService.exportLibraryExcel(query);
    this.excelService.sendWorkbookResponse(res, buffer, 'sam-scripture-library.xlsx');
  }

  @Roles(Role.SeniorPastor, Role.Admin, Role.MinistryLeader)
  @Get('library/import/template')
  @ApiOperation({ summary: 'Tải file Excel mẫu để import câu gốc vào thư viện' })
  @ApiResponse({ status: 200, description: 'File mẫu Excel (.xlsx)' })
  async downloadLibraryTemplate(@Res() res: Response) {
    const buffer = await this.scriptureService.getLibraryImportTemplate();
    this.excelService.sendWorkbookResponse(res, buffer, 'sam-scripture-import-template.xlsx');
  }

  @Roles(Role.SeniorPastor, Role.Admin, Role.MinistryLeader)
  @Post('library/import/excel')
  @UseInterceptors(FileInterceptor('file', EXCEL_UPLOAD_OPTIONS))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
      required: ['file'],
    },
  })
  @ApiOperation({ summary: 'Import hàng loạt câu gốc vào thư viện từ Excel (.xlsx)' })
  @ApiResponse({ status: 201, description: 'Kết quả import câu gốc' })
  importLibraryExcel(@UploadedFile() file?: UploadedExcelFile) {
    if (!file) {
      throw new BadRequestException('Vui lòng chọn file Excel (.xlsx) để tải lên.');
    }
    return this.scriptureService.importLibraryFromExcel(file.buffer);
  }

  @Get('my-memories')
  @ApiOperation({ summary: 'Lấy danh sách các câu gốc đang học và đến hạn ôn tập của cá nhân' })
  @ApiResponse({ status: 200, description: 'Danh sách câu gốc cá nhân' })
  getMyMemories(
    @CurrentUser('id') userId: string,
    @Query() query: ScriptureQueryDto,
  ) {
    return this.scriptureService.getMyMemories(userId, query);
  }

  @Post('memories')
  @ApiOperation({ summary: 'Thêm một câu gốc mới vào lộ trình ghi nhớ của cá nhân' })
  @ApiResponse({ status: 201, description: 'Đã thêm câu gốc' })
  addVerse(
    @CurrentUser('id') userId: string,
    @Body() dto: AddMemoryVerseDto,
  ) {
    return this.scriptureService.addVerseToMemory(userId, dto);
  }

  @Post('memories/:id/review')
  @ApiOperation({ summary: 'Gửi kết quả ôn tập flashcard theo thuật toán SuperMemo SM-2' })
  @ApiResponse({ status: 200, description: 'Đã cập nhật lịch ôn tập tiếp theo' })
  reviewVerse(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: ReviewVerseDto,
  ) {
    return this.scriptureService.reviewVerse(userId, id, dto);
  }

  @Delete('memories/:id')
  @ApiOperation({ summary: 'Xóa câu gốc khỏi danh sách ôn tập cá nhân' })
  @ApiResponse({ status: 200, description: 'Đã xóa' })
  removeVerse(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    return this.scriptureService.removeVerse(userId, id);
  }
}
