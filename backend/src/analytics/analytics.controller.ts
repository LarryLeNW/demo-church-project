import { Controller, Get, Query, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { Roles } from '../common/decorators/roles.decorator.js';
import { Role } from '../common/enums/role.enum.js';
import { ExcelService } from '../common/excel/excel.service.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { AnalyticsService } from './analytics.service.js';
import { AnalyticsQueryDto } from './dto/analytics-query.dto.js';

@ApiTags('Executive Analytics & Spiritual Health')
@ApiBearerAuth()
@Controller('analytics')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AnalyticsController {
  constructor(
    private readonly analyticsService: AnalyticsService,
    private readonly excelService: ExcelService,
  ) {}

  @Get('overview')
  @Roles(Role.SeniorPastor, Role.Admin, Role.MinistryLeader)
  @ApiOperation({ summary: 'Tổng quan 5 trụ cột sức khỏe Hội Thánh & Phễu môn đồ hóa' })
  @ApiResponse({ status: 200, description: 'Số liệu tổng hợp đa chiều' })
  async getOverview(@Query() query: AnalyticsQueryDto) {
    return this.analyticsService.getExecutiveOverview(query.campusId);
  }

  @Get('report/annual')
  @Roles(Role.SeniorPastor, Role.Admin)
  @ApiOperation({ summary: 'Báo cáo thường niên dành cho Đại Hội Đồng Hội Thánh' })
  @ApiResponse({ status: 200, description: 'Dữ liệu báo cáo năm' })
  async getAnnualReport(@Query() query: AnalyticsQueryDto) {
    const year = query.year ? parseInt(query.year, 10) : new Date().getFullYear();
    return this.analyticsService.getAnnualExecutiveReport(query.campusId, year);
  }

  @Get('export/excel')
  @Roles(Role.SeniorPastor, Role.Admin, Role.MinistryLeader)
  @ApiOperation({ summary: 'Xuất báo cáo Sức khỏe Hội Thánh nhiều sheet ra file Excel (.xlsx)' })
  @ApiResponse({ status: 200, description: 'File Excel báo cáo tổng hợp' })
  async exportExcel(@Query() query: AnalyticsQueryDto, @Res() res: Response) {
    const year = query.year ? parseInt(query.year, 10) : new Date().getFullYear();
    const buffer = await this.analyticsService.exportExecutiveReportExcel(query.campusId, year);
    this.excelService.sendWorkbookResponse(res, buffer, `sam-executive-health-${year}.xlsx`);
  }
}
