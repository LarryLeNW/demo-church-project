import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { OptionalPaginationQueryDto } from '../common/dto/pagination-query.dto.js';
import { Role } from '../common/enums/role.enum.js';
import { ExcelService } from '../common/excel/excel.service.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { CampusListQueryDto } from './dto/campus-list-query.dto.js';
import { CreateReservationDto } from './dto/create-reservation.dto.js';
import { CreateRoomDto } from './dto/create-room.dto.js';
import { ReservationQueryDto } from './dto/reservation-query.dto.js';
import { ReviewReservationDto } from './dto/review-reservation.dto.js';
import { FacilitiesService } from './facilities.service.js';

@ApiTags('Facilities & Room Reservations (Cơ Sở Vật Chất & Đặt Phòng)')
@ApiBearerAuth()
@Controller('facilities')
@UseGuards(JwtAuthGuard, RolesGuard)
export class FacilitiesController {
  constructor(
    private readonly facilitiesService: FacilitiesService,
    private readonly excelService: ExcelService,
  ) {}

  @Get('overview')
  @ApiOperation({ summary: 'Thống kê tổng quan phòng nhóm, đơn đặt phòng và thiết bị' })
  async getOverview(@Query('campusId') campusId?: string) {
    return this.facilitiesService.getFacilitiesOverview(campusId);
  }

  @Get('rooms')
  @ApiOperation({ summary: 'Danh sách phòng nhóm (hỗ trợ ?page=&limit=)' })
  async getRooms(@Query() query: CampusListQueryDto) {
    return this.facilitiesService.getRooms(query);
  }

  @Get('rooms/:id')
  @ApiOperation({ summary: 'Chi tiết phòng nhóm' })
  async getRoomById(@Param('id') id: string) {
    return this.facilitiesService.getRoomById(id);
  }

  @Post('rooms')
  @Roles(Role.SeniorPastor, Role.Admin)
  @ApiOperation({ summary: 'Tạo phòng nhóm mới' })
  async createRoom(@Body() dto: CreateRoomDto) {
    return this.facilitiesService.createRoom(dto);
  }

  @Get('reservations')
  @ApiOperation({ summary: 'Danh sách đơn đặt phòng (hỗ trợ ?page=&limit=)' })
  async getReservations(@Query() query: ReservationQueryDto) {
    return this.facilitiesService.getAllReservations(query);
  }

  @Get('reservations/export/excel')
  @Roles(Role.SeniorPastor, Role.Admin, Role.MinistryLeader)
  @ApiOperation({ summary: 'Xuất danh sách đơn đặt phòng ra file Excel (.xlsx)' })
  @ApiResponse({ status: 200, description: 'File Excel lịch đặt phòng' })
  async exportReservationsExcel(@Query() query: ReservationQueryDto, @Res() res: Response) {
    const buffer = await this.facilitiesService.exportReservationsExcel(query);
    this.excelService.sendWorkbookResponse(res, buffer, 'sam-facility-reservations.xlsx');
  }

  @Get('reservations/my')
  @ApiOperation({ summary: 'Danh sách đơn đặt phòng của tôi (hỗ trợ ?page=&limit=)' })
  async getMyReservations(
    @CurrentUser('id') userId: string,
    @Query() pagination: OptionalPaginationQueryDto,
  ) {
    return this.facilitiesService.getMyReservations(userId, pagination);
  }

  @Post('reservations')
  @ApiOperation({ summary: 'Gửi đơn đặt phòng mới' })
  async createReservation(
    @CurrentUser('id') userId: string,
    @CurrentUser('fullName') userName: string,
    @Body() dto: CreateReservationDto,
  ) {
    return this.facilitiesService.createReservation(
      userId,
      userName || 'Tín Hữu',
      dto,
    );
  }

  @Patch('reservations/:id/review')
  @Roles(Role.SeniorPastor, Role.Admin, Role.MinistryLeader)
  @ApiOperation({ summary: 'Duyệt hoặc từ chối đơn đặt phòng' })
  async reviewReservation(
    @Param('id') id: string,
    @CurrentUser('id') reviewerId: string,
    @CurrentUser('fullName') reviewerName: string,
    @Body() dto: ReviewReservationDto,
  ) {
    return this.facilitiesService.reviewReservation(
      id,
      reviewerId,
      reviewerName || 'Ban Quản Trị',
      dto,
    );
  }

  @Get('equipment')
  @ApiOperation({ summary: 'Danh sách thiết bị mục vụ (hỗ trợ ?page=&limit=)' })
  async getEquipment(@Query() query: CampusListQueryDto) {
    return this.facilitiesService.getEquipment(query);
  }
}
