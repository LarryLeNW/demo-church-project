import {
  BadRequestException,
  Body,
  Controller,
  Delete,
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
import { AssignRosterDto } from './dto/assign-roster.dto.js';
import { CreateTeamDto } from './dto/create-team.dto.js';
import { JoinTeamDto } from './dto/join-team.dto.js';
import { RosterQueryDto } from './dto/roster-query.dto.js';
import { TeamQueryDto } from './dto/team-query.dto.js';
import { UpdateRosterStatusDto } from './dto/update-roster-status.dto.js';
import { BackgroundCheckStatus } from './enums/volunteer.enums.js';
import { VolunteersService } from './volunteers.service.js';

@ApiTags('Ministry Rostering & Volunteer Operations (Phụng Vụ & Lịch Trực Chúa Nhật)')
@ApiBearerAuth()
@Controller('volunteers')
export class VolunteersController {
  constructor(
    private readonly volunteersService: VolunteersService,
    private readonly excelService: ExcelService,
  ) {}

  @Get('teams')
  @ApiOperation({ summary: 'Lấy danh sách các ban ngành phụng vụ của Hội Thánh (hỗ trợ ?page=&limit=)' })
  @ApiResponse({ status: 200, description: 'Danh sách ban mục vụ kèm số lượng nhân sự' })
  getTeams(@Query() query: TeamQueryDto) {
    return this.volunteersService.getTeams(query);
  }

  @Roles(Role.SeniorPastor, Role.Admin)
  @Post('teams')
  @ApiOperation({ summary: 'Tạo ban mục vụ mới (Mục sư / Ban Trị Sự)' })
  @ApiResponse({ status: 201, description: 'Ban mục vụ khởi tạo thành công' })
  createTeam(@Body() dto: CreateTeamDto) {
    return this.volunteersService.createTeam(dto);
  }

  @Post('join-team')
  @ApiOperation({ summary: 'Tín hữu nộp đơn đăng ký tham gia ban phụng vụ' })
  @ApiResponse({ status: 201, description: 'Đăng ký tham gia ban phụng vụ thành công' })
  joinTeam(@CurrentUser('id') userId: string, @Body() dto: JoinTeamDto) {
    return this.volunteersService.joinTeam(userId, dto);
  }

  @Get('my-schedule')
  @ApiOperation({ summary: 'Lấy lịch phục vụ Chúa Nhật của cá nhân tôi (hỗ trợ ?page=&limit=)' })
  @ApiResponse({ status: 200, description: 'Danh sách ca trực sắp tới và lịch sử' })
  getMySchedule(
    @CurrentUser('id') userId: string,
    @Query() pagination: OptionalPaginationQueryDto,
  ) {
    return this.volunteersService.getMySchedule(userId, pagination);
  }

  @Patch('roster/:id/status')
  @ApiOperation({ summary: 'Tín hữu xác nhận (Confirm), từ chối (Decline), hoặc yêu cầu đổi ca (Swap)' })
  @ApiResponse({ status: 200, description: 'Cập nhật trạng thái ca trực thành công' })
  updateMyRosterStatus(
    @Param('id') rosterId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateRosterStatusDto,
  ) {
    return this.volunteersService.updateMyRosterStatus(rosterId, userId, dto);
  }

  @Roles(Role.SeniorPastor, Role.Admin, Role.MinistryLeader)
  @Get('roster')
  @ApiOperation({ summary: 'Mục sư / Trưởng ban xem bảng phân công ca trực Chúa Nhật (hỗ trợ ?page=&limit=)' })
  @ApiResponse({ status: 200, description: 'Toàn bộ danh sách phân công và tỷ lệ xác nhận' })
  getRosterOverview(@Query() query: RosterQueryDto) {
    return this.volunteersService.getRosterOverview(query);
  }

  @Roles(Role.SeniorPastor, Role.Admin, Role.MinistryLeader)
  @Get('roster/export/excel')
  @ApiOperation({ summary: 'Xuất bảng phân công lịch trực Chúa Nhật ra file Excel (.xlsx)' })
  @ApiResponse({ status: 200, description: 'File Excel lịch trực phụng vụ' })
  async exportRosterExcel(@Query() query: RosterQueryDto, @Res() res: Response) {
    const buffer = await this.volunteersService.exportRosterExcel(query);
    this.excelService.sendWorkbookResponse(res, buffer, 'sam-volunteer-roster.xlsx');
  }

  @Roles(Role.SeniorPastor, Role.Admin, Role.MinistryLeader)
  @Get('roster/import/template')
  @ApiOperation({ summary: 'Tải file Excel mẫu để import phân công lịch trực' })
  @ApiResponse({ status: 200, description: 'File mẫu Excel (.xlsx)' })
  async downloadRosterTemplate(@Res() res: Response) {
    const buffer = await this.volunteersService.getRosterImportTemplate();
    this.excelService.sendWorkbookResponse(res, buffer, 'sam-volunteer-roster-template.xlsx');
  }

  @Roles(Role.SeniorPastor, Role.Admin, Role.MinistryLeader)
  @Post('roster/import/excel')
  @UseInterceptors(FileInterceptor('file', EXCEL_UPLOAD_OPTIONS))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
      required: ['file'],
    },
  })
  @ApiOperation({ summary: 'Import hàng loạt lịch trực phụng vụ từ file Excel (.xlsx)' })
  @ApiResponse({ status: 201, description: 'Kết quả import lịch trực' })
  importRosterExcel(@UploadedFile() file?: UploadedExcelFile) {
    if (!file) {
      throw new BadRequestException('Vui lòng chọn file Excel (.xlsx) để tải lên.');
    }
    return this.volunteersService.importRosterFromExcel(file.buffer);
  }

  @Roles(Role.SeniorPastor, Role.Admin, Role.MinistryLeader)
  @Post('roster/assign')
  @ApiOperation({ summary: 'Phân công nhân sự vào vị trí phụng vụ Chúa Nhật' })
  @ApiResponse({ status: 201, description: 'Phân công ca trực thành công' })
  assignRoster(@Body() dto: AssignRosterDto) {
    return this.volunteersService.assignRoster(dto);
  }

  @Roles(Role.SeniorPastor, Role.Admin, Role.MinistryLeader)
  @Delete('roster/:id')
  @ApiOperation({ summary: 'Xóa vị trí phân công ca trực' })
  @ApiResponse({ status: 200, description: 'Xóa ca trực thành công' })
  removeRoster(@Param('id') rosterId: string) {
    return this.volunteersService.removeRoster(rosterId);
  }

  @Roles(Role.SeniorPastor, Role.Admin)
  @Patch('clearance/:memberId')
  @ApiOperation({ summary: 'Cập nhật trạng thái an toàn lý lịch tình nguyện viên (Child Safety)' })
  @ApiResponse({ status: 200, description: 'Cập nhật kiểm tra an toàn thành công' })
  updateClearance(
    @Param('memberId') memberId: string,
    @Body('status') status: BackgroundCheckStatus,
  ) {
    return this.volunteersService.updateClearance(memberId, status);
  }
}
