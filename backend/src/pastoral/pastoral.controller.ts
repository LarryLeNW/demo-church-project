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
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { OptionalPaginationQueryDto } from '../common/dto/pagination-query.dto.js';
import { Role } from '../common/enums/role.enum.js';
import { EXCEL_UPLOAD_OPTIONS, type UploadedExcelFile } from '../common/excel/excel-upload.util.js';
import { ExcelService } from '../common/excel/excel.service.js';
import { AssignCareRequestDto, CompleteCareRequestDto } from './dto/assign-care-request.dto.js';
import { CareQueryDto } from './dto/care-query.dto.js';
import { CreateCareRequestDto } from './dto/create-care-request.dto.js';
import { CreateHouseholdDto } from './dto/create-household.dto.js';
import { HouseholdQueryDto } from './dto/household-query.dto.js';
import { PastoralService } from './pastoral.service.js';

@ApiTags('Pastoral Care & Family Directory (Chăm Sóc Mục Vụ & Danh Bạ Gia Đình)')
@ApiBearerAuth()
@Controller('pastoral')
export class PastoralController {
  constructor(
    private readonly pastoralService: PastoralService,
    private readonly excelService: ExcelService,
  ) {}

  @Post('requests')
  @ApiOperation({ summary: 'Tín hữu gửi yêu cầu Mục sư thăm viếng hoặc cầu nguyện xức dầu' })
  @ApiResponse({ status: 201, description: 'Yêu cầu được chuyển đến Mục sư phụ trách' })
  createRequest(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateCareRequestDto,
  ) {
    return this.pastoralService.createCareRequest(userId, dto);
  }

  @Get('my-requests')
  @ApiOperation({ summary: 'Lấy danh sách các yêu cầu chăm sóc mục vụ của tôi (hỗ trợ ?page=&limit=)' })
  @ApiResponse({ status: 200, description: 'Danh sách yêu cầu cá nhân' })
  getMyRequests(
    @CurrentUser('id') userId: string,
    @Query() pagination: OptionalPaginationQueryDto,
  ) {
    return this.pastoralService.getMyCareRequests(userId, pagination);
  }

  @Roles(Role.SeniorPastor, Role.Admin, Role.MinistryLeader)
  @Get('overview')
  @ApiOperation({ summary: 'Thống kê tổng quan chăm sóc mục vụ & thăm viếng' })
  @ApiResponse({ status: 200, description: 'Số liệu tổng hợp thăm viếng và gia đình' })
  getOverview(@Query('campusId') campusId?: string) {
    return this.pastoralService.getPastoralOverview(campusId);
  }

  @Roles(Role.SeniorPastor, Role.Admin, Role.MinistryLeader)
  @Get('requests')
  @ApiOperation({ summary: 'Xem toàn bộ danh sách yêu cầu chăm sóc mục vụ (hỗ trợ ?page=&limit=)' })
  @ApiResponse({ status: 200, description: 'Danh sách yêu cầu thăm viếng' })
  getAllRequests(@Query() query: CareQueryDto) {
    return this.pastoralService.getAllCareRequests(query);
  }

  @Roles(Role.SeniorPastor, Role.Admin, Role.MinistryLeader)
  @Get('requests/export/excel')
  @ApiOperation({ summary: 'Xuất danh sách yêu cầu chăm sóc mục vụ ra file Excel (.xlsx)' })
  @ApiResponse({ status: 200, description: 'File Excel yêu cầu chăm sóc mục vụ' })
  async exportRequestsExcel(@Query() query: CareQueryDto, @Res() res: Response) {
    const buffer = await this.pastoralService.exportCareRequestsExcel(query);
    this.excelService.sendWorkbookResponse(res, buffer, 'sam-pastoral-care-requests.xlsx');
  }

  @Roles(Role.SeniorPastor, Role.Admin)
  @Patch('requests/:id/assign')
  @ApiOperation({ summary: 'Chỉ định Mục sư phụ trách và lên lịch giờ thăm viếng' })
  @ApiResponse({ status: 200, description: 'Phân công thành công' })
  assignRequest(
    @Param('id') id: string,
    @Body() dto: AssignCareRequestDto,
  ) {
    return this.pastoralService.assignCareRequest(id, dto);
  }

  @Roles(Role.SeniorPastor, Role.Admin)
  @Patch('requests/:id/complete')
  @ApiOperation({ summary: 'Hoàn tất buổi thăm viếng và ghi báo cáo mục vụ' })
  @ApiResponse({ status: 200, description: 'Ghi báo cáo thành công' })
  completeRequest(
    @Param('id') id: string,
    @Body() dto: CompleteCareRequestDto,
  ) {
    return this.pastoralService.completeCareRequest(id, dto);
  }

  @Roles(Role.SeniorPastor, Role.Admin, Role.MinistryLeader)
  @Get('households')
  @ApiOperation({ summary: 'Lấy danh bạ các hộ gia đình trong Hội Thánh (hỗ trợ ?page=&limit=)' })
  @ApiResponse({ status: 200, description: 'Danh bạ hộ gia đình' })
  getHouseholds(@Query() query: HouseholdQueryDto) {
    return this.pastoralService.getHouseholds(query);
  }

  @Roles(Role.SeniorPastor, Role.Admin, Role.MinistryLeader)
  @Get('households/export/excel')
  @ApiOperation({ summary: 'Xuất danh bạ hộ gia đình ra file Excel (.xlsx)' })
  @ApiResponse({ status: 200, description: 'File Excel danh bạ hộ gia đình' })
  async exportHouseholdsExcel(@Query() query: HouseholdQueryDto, @Res() res: Response) {
    const buffer = await this.pastoralService.exportHouseholdsExcel(query);
    this.excelService.sendWorkbookResponse(res, buffer, 'sam-households-directory.xlsx');
  }

  @Roles(Role.SeniorPastor, Role.Admin)
  @Get('households/import/template')
  @ApiOperation({ summary: 'Tải file Excel mẫu để import danh bạ hộ gia đình' })
  @ApiResponse({ status: 200, description: 'File mẫu Excel (.xlsx)' })
  async downloadHouseholdsTemplate(@Res() res: Response) {
    const buffer = await this.pastoralService.getHouseholdsImportTemplate();
    this.excelService.sendWorkbookResponse(res, buffer, 'sam-households-import-template.xlsx');
  }

  @Roles(Role.SeniorPastor, Role.Admin)
  @Post('households/import/excel')
  @UseInterceptors(FileInterceptor('file', EXCEL_UPLOAD_OPTIONS))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
      required: ['file'],
    },
  })
  @ApiOperation({ summary: 'Import danh bạ hộ gia đình hàng loạt từ file Excel (.xlsx)' })
  @ApiResponse({ status: 201, description: 'Kết quả import hộ gia đình' })
  importHouseholdsExcel(@UploadedFile() file?: UploadedExcelFile) {
    if (!file) {
      throw new BadRequestException('Vui lòng chọn file Excel (.xlsx) để tải lên.');
    }
    return this.pastoralService.importHouseholdsFromExcel(file.buffer);
  }

  @Roles(Role.SeniorPastor, Role.Admin, Role.MinistryLeader)
  @Get('households/:id')
  @ApiOperation({ summary: 'Xem chi tiết một hộ gia đình và thành viên' })
  @ApiResponse({ status: 200, description: 'Chi tiết gia đình' })
  getHouseholdById(@Param('id') id: string) {
    return this.pastoralService.getHouseholdById(id);
  }

  @Roles(Role.SeniorPastor, Role.Admin)
  @Post('households')
  @ApiOperation({ summary: 'Tạo hồ sơ hộ gia đình mới' })
  @ApiResponse({ status: 201, description: 'Tạo hộ gia đình thành công' })
  createHousehold(@Body() dto: CreateHouseholdDto) {
    return this.pastoralService.createHousehold(dto);
  }

  @Roles(Role.SeniorPastor, Role.Admin)
  @Patch('households/:id')
  @ApiOperation({ summary: 'Cập nhật thông tin hộ gia đình' })
  @ApiResponse({ status: 200, description: 'Cập nhật thành công' })
  updateHousehold(
    @Param('id') id: string,
    @Body() dto: Partial<CreateHouseholdDto>,
  ) {
    return this.pastoralService.updateHousehold(id, dto);
  }
}
