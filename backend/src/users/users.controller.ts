import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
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
import { Roles } from '../common/decorators/roles.decorator.js';
import { Role } from '../common/enums/role.enum.js';
import { EXCEL_UPLOAD_OPTIONS, type UploadedExcelFile } from '../common/excel/excel-upload.util.js';
import { ExcelService } from '../common/excel/excel.service.js';
import { UpdateRoleDto, UpdateStatusDto } from './dto/update-user.dto.js';
import { UserQueryDto } from './dto/user-query.dto.js';
import { UsersService } from './users.service.js';

@ApiTags('Church Members & Staff')
@ApiBearerAuth()
@Roles(Role.Admin, Role.SeniorPastor, Role.MinistryLeader)
@Controller('users')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly excelService: ExcelService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Lấy danh sách tín hữu & nhân sự phân trang' })
  @ApiResponse({ status: 200, description: 'Danh sách tín hữu' })
  findAll(@Query() query: UserQueryDto) {
    return this.usersService.findAll(query);
  }

  @Get('export/excel')
  @ApiOperation({ summary: 'Xuất danh sách tín hữu & nhân sự ra file Excel (.xlsx)' })
  @ApiResponse({ status: 200, description: 'File Excel danh sách người dùng' })
  async exportExcel(@Query() query: UserQueryDto, @Res() res: Response) {
    const buffer = await this.usersService.exportUsersExcel(query);
    this.excelService.sendWorkbookResponse(res, buffer, 'sam-users-directory.xlsx');
  }

  @Get('import/template')
  @Roles(Role.Admin, Role.SeniorPastor)
  @ApiOperation({ summary: 'Tải file Excel mẫu để import tín hữu hàng loạt' })
  @ApiResponse({ status: 200, description: 'File mẫu Excel (.xlsx)' })
  async downloadImportTemplate(@Res() res: Response) {
    const buffer = await this.usersService.getImportTemplate();
    this.excelService.sendWorkbookResponse(res, buffer, 'sam-users-import-template.xlsx');
  }

  @Post('import/excel')
  @Roles(Role.Admin, Role.SeniorPastor)
  @UseInterceptors(FileInterceptor('file', EXCEL_UPLOAD_OPTIONS))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
      required: ['file'],
    },
  })
  @ApiOperation({ summary: 'Import danh sách tín hữu hàng loạt từ file Excel (.xlsx)' })
  @ApiResponse({ status: 201, description: 'Kết quả import kèm danh sách lỗi theo dòng nếu có' })
  importExcel(@UploadedFile() file?: UploadedExcelFile) {
    if (!file) {
      throw new BadRequestException('Vui lòng chọn file Excel (.xlsx) để tải lên.');
    }
    return this.usersService.importUsersFromExcel(file.buffer);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Lấy chi tiết tín hữu theo ID' })
  @ApiResponse({ status: 200, description: 'Chi tiết tín hữu' })
  findById(@Param('id') id: string) {
    return this.usersService.findById(id);
  }

  @Patch(':id/role')
  @Roles(Role.Admin, Role.SeniorPastor)
  @ApiOperation({ summary: 'Cập nhật vai trò mục vụ (Chỉ Mục sư / Admin)' })
  @ApiResponse({ status: 200, description: 'Vai trò đã cập nhật' })
  updateRole(@Param('id') id: string, @Body() dto: UpdateRoleDto) {
    return this.usersService.updateRole(id, dto.role);
  }

  @Patch(':id/status')
  @Roles(Role.Admin, Role.SeniorPastor)
  @ApiOperation({ summary: 'Khóa hoặc mở khóa tài khoản tín hữu' })
  @ApiResponse({ status: 200, description: 'Trạng thái đã cập nhật' })
  updateStatus(@Param('id') id: string, @Body() dto: UpdateStatusDto) {
    return this.usersService.updateStatus(id, dto.isActive);
  }
}
