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
import { Public } from '../common/decorators/public.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { OptionalPaginationQueryDto } from '../common/dto/pagination-query.dto.js';
import { Role } from '../common/enums/role.enum.js';
import { EXCEL_UPLOAD_OPTIONS, type UploadedExcelFile } from '../common/excel/excel-upload.util.js';
import { ExcelService } from '../common/excel/excel.service.js';
import { CreateEventDto } from './dto/create-event.dto.js';
import { EventQueryDto } from './dto/event-query.dto.js';
import { RegisterEventDto } from './dto/register-event.dto.js';
import { UpdateEventDto } from './dto/update-event.dto.js';
import { EventsService } from './events.service.js';

@ApiTags('Church Events & RSVP (Lịch Sự Kiện & Đăng Ký Sinh Hoạt)')
@ApiBearerAuth()
@Controller('events')
export class EventsController {
  constructor(
    private readonly eventsService: EventsService,
    private readonly excelService: ExcelService,
  ) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Lấy danh sách sự kiện sắp diễn ra của Hội Thánh (hỗ trợ ?page=&limit=)' })
  @ApiResponse({ status: 200, description: 'Danh sách sự kiện được lọc theo campus và danh mục' })
  findAll(@Query() query: EventQueryDto) {
    return this.eventsService.findAll(query);
  }

  @Get('my/registrations')
  @ApiOperation({ summary: 'Lấy danh sách các sự kiện tôi đã đăng ký tham gia' })
  @ApiResponse({ status: 200, description: 'Danh sách đăng ký cá nhân và gia đình' })
  getMyRegistrations(
    @CurrentUser('id') userId: string,
    @Query() pagination: OptionalPaginationQueryDto,
  ) {
    return this.eventsService.getMyRegistrations(userId, pagination);
  }

  @Roles(Role.SeniorPastor, Role.Admin, Role.MinistryLeader)
  @Get('export/excel')
  @ApiOperation({ summary: 'Xuất danh sách sự kiện Hội Thánh ra file Excel (.xlsx)' })
  @ApiResponse({ status: 200, description: 'File Excel lịch sự kiện' })
  async exportEventsExcel(@Query() query: EventQueryDto, @Res() res: Response) {
    const buffer = await this.eventsService.exportEventsExcel(query);
    this.excelService.sendWorkbookResponse(res, buffer, 'sam-church-events.xlsx');
  }

  @Roles(Role.SeniorPastor, Role.Admin, Role.MinistryLeader)
  @Get('import/template')
  @ApiOperation({ summary: 'Tải file Excel mẫu để import sự kiện' })
  @ApiResponse({ status: 200, description: 'File mẫu Excel (.xlsx)' })
  async downloadImportTemplate(@Res() res: Response) {
    const buffer = await this.eventsService.getImportTemplate();
    this.excelService.sendWorkbookResponse(res, buffer, 'sam-events-import-template.xlsx');
  }

  @Roles(Role.SeniorPastor, Role.Admin, Role.MinistryLeader)
  @Post('import/excel')
  @UseInterceptors(FileInterceptor('file', EXCEL_UPLOAD_OPTIONS))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
      required: ['file'],
    },
  })
  @ApiOperation({ summary: 'Import danh sách sự kiện hàng loạt từ file Excel (.xlsx)' })
  @ApiResponse({ status: 201, description: 'Kết quả import sự kiện' })
  importEventsExcel(@UploadedFile() file?: UploadedExcelFile) {
    if (!file) {
      throw new BadRequestException('Vui lòng chọn file Excel (.xlsx) để tải lên.');
    }
    return this.eventsService.importEventsFromExcel(file.buffer);
  }

  @Public()
  @Get(':idOrSlug')
  @ApiOperation({ summary: 'Lấy chi tiết một sự kiện theo ID hoặc Slug' })
  @ApiResponse({ status: 200, description: 'Thông tin chi tiết sự kiện' })
  findOne(@Param('idOrSlug') idOrSlug: string) {
    return this.eventsService.findByIdOrSlug(idOrSlug);
  }

  @Roles(Role.SeniorPastor, Role.Admin, Role.MinistryLeader)
  @Post()
  @ApiOperation({ summary: 'Tạo sự kiện Hội Thánh mới (Mục sư / Ban Trị Sự)' })
  @ApiResponse({ status: 201, description: 'Sự kiện được khởi tạo thành công' })
  create(@Body() dto: CreateEventDto) {
    return this.eventsService.createEvent(dto);
  }

  @Roles(Role.SeniorPastor, Role.Admin, Role.MinistryLeader)
  @Patch(':id')
  @ApiOperation({ summary: 'Cập nhật thông tin sự kiện' })
  @ApiResponse({ status: 200, description: 'Cập nhật thành công' })
  update(@Param('id') id: string, @Body() dto: UpdateEventDto) {
    return this.eventsService.updateEvent(id, dto);
  }

  @Roles(Role.SeniorPastor, Role.Admin, Role.MinistryLeader)
  @Delete(':id')
  @ApiOperation({ summary: 'Hủy / Xóa sự kiện' })
  @ApiResponse({ status: 200, description: 'Xóa thành công' })
  remove(@Param('id') id: string) {
    return this.eventsService.deleteEvent(id);
  }

  @Post(':id/register')
  @ApiOperation({ summary: 'Tín hữu đăng ký tham gia sự kiện (RSVP)' })
  @ApiResponse({ status: 201, description: 'Đăng ký thành công' })
  register(
    @Param('id') eventId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: RegisterEventDto,
  ) {
    return this.eventsService.registerForEvent(eventId, userId, dto);
  }

  @Delete('registrations/:regId')
  @ApiOperation({ summary: 'Hủy phiếu đăng ký tham gia của tôi' })
  @ApiResponse({ status: 200, description: 'Hủy đăng ký thành công' })
  cancelRegistration(
    @Param('regId') regId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.eventsService.cancelRegistration(regId, userId);
  }

  @Roles(Role.SeniorPastor, Role.Admin, Role.MinistryLeader)
  @Get(':id/attendees')
  @ApiOperation({ summary: 'Mục sư xem danh sách đăng ký tham dự sự kiện (hỗ trợ ?page=&limit=)' })
  @ApiResponse({ status: 200, description: 'Danh sách người tham dự (Attendees roster)' })
  getAttendees(
    @Param('id') eventId: string,
    @Query() pagination: OptionalPaginationQueryDto,
  ) {
    return this.eventsService.getAttendees(eventId, pagination);
  }

  @Roles(Role.SeniorPastor, Role.Admin, Role.MinistryLeader)
  @Get(':id/attendees/export/excel')
  @ApiOperation({ summary: 'Xuất danh sách người đăng ký tham dự sự kiện ra Excel (.xlsx)' })
  @ApiResponse({ status: 200, description: 'File Excel danh sách tham dự' })
  async exportAttendeesExcel(@Param('id') eventId: string, @Res() res: Response) {
    const buffer = await this.eventsService.exportAttendeesExcel(eventId);
    this.excelService.sendWorkbookResponse(res, buffer, `sam-event-attendees-${eventId.slice(0, 8)}.xlsx`);
  }
}
