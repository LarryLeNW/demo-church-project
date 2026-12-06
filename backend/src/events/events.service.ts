import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository, type SelectQueryBuilder } from 'typeorm';
import type { OptionalPaginationQueryDto } from '../common/dto/pagination-query.dto.js';
import { ExcelService } from '../common/excel/excel.service.js';
import type { ExcelImportError, ExcelImportSummary } from '../common/excel/excel.types.js';
import {
  hasPaginationParams,
  paginateArray,
  paginateQueryBuilder,
} from '../common/utils/pagination.util.js';
import { CreateEventDto } from './dto/create-event.dto.js';
import { EventQueryDto } from './dto/event-query.dto.js';
import { RegisterEventDto } from './dto/register-event.dto.js';
import { UpdateEventDto } from './dto/update-event.dto.js';
import { ChurchEvent } from './entities/church-event.entity.js';
import { EventRegistration } from './entities/event-registration.entity.js';
import {
  EventCategory,
  EventPaymentStatus,
  RegistrationStatus,
} from './enums/event.enums.js';

export function slugifyEvent(text: string): string {
  return text
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9 -]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

const MAX_EVENT_EXPORT_ROWS = 5000;

@Injectable()
export class EventsService {
  constructor(
    @InjectRepository(ChurchEvent)
    private readonly eventRepo: Repository<ChurchEvent>,
    @InjectRepository(EventRegistration)
    private readonly regRepo: Repository<EventRegistration>,
    @Optional()
    private readonly dataSource?: DataSource,
    @Optional()
    private readonly excelService?: ExcelService,
  ) {}

  private buildEventFilterQuery(query: EventQueryDto): SelectQueryBuilder<ChurchEvent> {
    const qb = this.eventRepo
      .createQueryBuilder('e')
      .where('e.is_published = :isPublished', { isPublished: true });

    if (query.campusId && query.campusId !== 'all') {
      qb.andWhere('e.campus_id = :campusId', { campusId: query.campusId });
    }

    if (query.category) {
      qb.andWhere('e.category = :category', { category: query.category });
    }

    if (query.search?.trim()) {
      qb.andWhere(
        '(e.title LIKE :s OR e.title_en LIKE :s OR e.location LIKE :s)',
        { s: `%${query.search.trim()}%` },
      );
    }

    if (query.upcomingOnly === 'true') {
      const nowIso = new Date().toISOString().split('T')[0];
      qb.andWhere('e.start_date >= :nowIso', { nowIso });
    }

    return qb.orderBy('e.start_date', 'ASC');
  }

  async findAll(query: EventQueryDto) {
    const qb = this.buildEventFilterQuery(query);
    if (hasPaginationParams(query)) {
      return paginateQueryBuilder(qb, query, 20);
    }
    return qb.getMany();
  }

  async findByIdOrSlug(idOrSlug: string): Promise<ChurchEvent> {
    const event = await this.eventRepo.findOne({
      where: [{ id: idOrSlug }, { slug: idOrSlug }],
    });
    if (!event) {
      throw new NotFoundException('Không tìm thấy sự kiện này.');
    }
    return event;
  }

  async createEvent(dto: CreateEventDto): Promise<ChurchEvent> {
    let baseSlug = slugifyEvent(dto.title);
    if (!baseSlug) baseSlug = `event-${Date.now()}`;

    let slug = baseSlug;
    let counter = 1;
    while (await this.eventRepo.findOne({ where: { slug } })) {
      slug = `${baseSlug}-${counter++}`;
    }

    const event = this.eventRepo.create({
      title: dto.title,
      titleEn: dto.titleEn,
      slug,
      description: dto.description || null,
      category: dto.category,
      campusId: dto.campusId,
      startDate: dto.startDate,
      endDate: dto.endDate || null,
      location: dto.location,
      bannerUrl: dto.bannerUrl || null,
      requiresRegistration: dto.requiresRegistration ?? true,
      maxAttendees: dto.maxAttendees || null,
      registeredCount: 0,
      registrationDeadline: dto.registrationDeadline || null,
      cost: dto.cost || 0,
      isPublished: dto.isPublished ?? true,
    });

    return this.eventRepo.save(event);
  }

  async updateEvent(id: string, dto: UpdateEventDto): Promise<ChurchEvent> {
    const event = await this.findByIdOrSlug(id);

    if (dto.title !== undefined) event.title = dto.title;
    if (dto.titleEn !== undefined) event.titleEn = dto.titleEn;
    if (dto.description !== undefined) event.description = dto.description;
    if (dto.category !== undefined) event.category = dto.category;
    if (dto.campusId !== undefined) event.campusId = dto.campusId;
    if (dto.startDate !== undefined) event.startDate = dto.startDate;
    if (dto.endDate !== undefined) event.endDate = dto.endDate;
    if (dto.location !== undefined) event.location = dto.location;
    if (dto.bannerUrl !== undefined) event.bannerUrl = dto.bannerUrl;
    if (dto.requiresRegistration !== undefined) event.requiresRegistration = dto.requiresRegistration;
    if (dto.maxAttendees !== undefined) event.maxAttendees = dto.maxAttendees;
    if (dto.registrationDeadline !== undefined) event.registrationDeadline = dto.registrationDeadline;
    if (dto.cost !== undefined) event.cost = dto.cost;
    if (dto.isPublished !== undefined) event.isPublished = dto.isPublished;

    return this.eventRepo.save(event);
  }

  async deleteEvent(id: string): Promise<{ success: boolean }> {
    const event = await this.findByIdOrSlug(id);
    await this.regRepo.delete({ eventId: event.id });
    await this.eventRepo.remove(event);
    return { success: true };
  }

  async registerForEvent(
    eventId: string,
    userId: string,
    dto: RegisterEventDto,
  ): Promise<EventRegistration> {
    const event = await this.findByIdOrSlug(eventId);

    if (!event.requiresRegistration) {
      throw new BadRequestException('Sự kiện này không yêu cầu đăng ký trước.');
    }

    if (event.registrationDeadline) {
      const deadline = new Date(event.registrationDeadline);
      if (new Date() > deadline) {
        throw new BadRequestException('Thời hạn đăng ký sự kiện này đã kết thúc.');
      }
    }

    const existing = await this.regRepo.findOne({
      where: { eventId: event.id, userId, status: RegistrationStatus.CONFIRMED },
    });
    if (existing) {
      throw new BadRequestException('Bạn đã đăng ký tham gia sự kiện này rồi.');
    }

    const additionalAttendees = (dto.adultCount || 1) + (dto.childCount || 0);

    let status = RegistrationStatus.CONFIRMED;
    if (event.maxAttendees && event.registeredCount + additionalAttendees > event.maxAttendees) {
      status = RegistrationStatus.WAITLIST;
    }

    const reg = this.regRepo.create({
      eventId: event.id,
      userId,
      attendeeName: dto.attendeeName,
      attendeeEmail: dto.attendeeEmail,
      attendeePhone: dto.attendeePhone || null,
      adultCount: dto.adultCount || 1,
      childCount: dto.childCount || 0,
      dietaryRestrictions: dto.dietaryRestrictions || null,
      paymentStatus: Number(event.cost) > 0 ? EventPaymentStatus.PENDING : EventPaymentStatus.FREE,
      status,
      notes: dto.notes || null,
    });

    if (this.dataSource) {
      return this.dataSource.transaction(async (manager) => {
        const saved = await manager.save(EventRegistration, reg);
        if (status === RegistrationStatus.CONFIRMED) {
          event.registeredCount += additionalAttendees;
          await manager.save(ChurchEvent, event);
        }
        return saved;
      });
    }

    const saved = await this.regRepo.save(reg);
    if (status === RegistrationStatus.CONFIRMED) {
      event.registeredCount += additionalAttendees;
      await this.eventRepo.save(event);
    }

    return saved;
  }

  async getMyRegistrations(userId: string, pagination?: OptionalPaginationQueryDto) {
    const registrations = await this.regRepo.find({
      where: { userId },
      order: { registeredAt: 'DESC' },
    });

    if (registrations.length === 0) {
      return hasPaginationParams(pagination) ? paginateArray([], pagination, 20) : [];
    }

    const eventIds = [...new Set(registrations.map((r) => r.eventId))];
    const events = await this.eventRepo
      .createQueryBuilder('e')
      .where('e.id IN (:...eventIds)', { eventIds })
      .getMany();

    const eventMap = new Map(events.map((e) => [e.id, e]));
    const items = registrations.map((reg) => ({
      registration: reg,
      event: eventMap.get(reg.eventId) || null,
    }));

    return hasPaginationParams(pagination) ? paginateArray(items, pagination, 20) : items;
  }

  async cancelRegistration(
    regId: string,
    userId: string,
  ): Promise<{ success: boolean }> {
    const reg = await this.regRepo.findOne({ where: { id: regId } });
    if (!reg) {
      throw new NotFoundException('Không tìm thấy thông tin đăng ký.');
    }

    if (reg.userId !== userId) {
      throw new ForbiddenException('Bạn không có quyền hủy đăng ký của người khác.');
    }

    if (reg.status === RegistrationStatus.CANCELLED) {
      return { success: true };
    }

    const event = await this.eventRepo.findOne({ where: { id: reg.eventId } });
    if (event && reg.status === RegistrationStatus.CONFIRMED) {
      const count = (reg.adultCount || 1) + (reg.childCount || 0);
      event.registeredCount = Math.max(0, event.registeredCount - count);
      await this.eventRepo.save(event);
    }

    reg.status = RegistrationStatus.CANCELLED;
    await this.regRepo.save(reg);

    return { success: true };
  }

  async getAttendees(eventId: string, pagination?: OptionalPaginationQueryDto) {
    const event = await this.findByIdOrSlug(eventId);
    const qb = this.regRepo
      .createQueryBuilder('reg')
      .where('reg.eventId = :eventId', { eventId: event.id })
      .orderBy('reg.registeredAt', 'ASC');

    if (hasPaginationParams(pagination)) {
      return paginateQueryBuilder(qb, pagination, 20);
    }

    return this.regRepo.find({
      where: { eventId: event.id },
      order: { registeredAt: 'ASC' },
    });
  }

  async exportEventsExcel(query: EventQueryDto): Promise<Buffer> {
    if (!this.excelService) {
      throw new BadRequestException('Excel service chưa được khởi tạo.');
    }

    const events = await this.buildEventFilterQuery(query).take(MAX_EVENT_EXPORT_ROWS).getMany();

    return this.excelService.buildWorkbookBuffer({
      sheetName: 'Su Kien Hoi Thanh',
      title: 'LỊCH SỰ KIỆN & CHƯƠNG TRÌNH HỘI THÁNH (SAM)',
      subtitle: `Tổng số: ${events.length} sự kiện`,
      columns: [
        { header: 'Tên Sự Kiện', key: 'title', width: 34 },
        { header: 'Tên Tiếng Anh', key: 'titleEn', width: 28 },
        { header: 'Phân Loại', key: 'category', width: 16, alignment: 'center' },
        { header: 'Cơ Sở', key: 'campusId', width: 22 },
        { header: 'Bắt Đầu', key: 'startDate', width: 20, alignment: 'center' },
        { header: 'Địa Điểm', key: 'location', width: 28 },
        { header: 'Đã Đăng Ký', key: 'registeredCount', width: 14, alignment: 'right', numFmt: '#,##0' },
        { header: 'Giới Hạn', key: 'maxAttendees', width: 12, alignment: 'right', numFmt: '#,##0' },
        { header: 'Chi Phí (USD)', key: 'cost', width: 14, alignment: 'right', numFmt: '$#,##0.00' },
      ],
      rows: events.map((e) => ({
        title: e.title,
        titleEn: e.titleEn,
        category: e.category,
        campusId: e.campusId,
        startDate: e.startDate,
        location: e.location,
        registeredCount: e.registeredCount,
        maxAttendees: e.maxAttendees ?? '',
        cost: Number(e.cost) || 0,
      })),
    });
  }

  async exportAttendeesExcel(eventId: string): Promise<Buffer> {
    if (!this.excelService) {
      throw new BadRequestException('Excel service chưa được khởi tạo.');
    }

    const event = await this.findByIdOrSlug(eventId);
    const attendees = await this.regRepo.find({
      where: { eventId: event.id },
      order: { registeredAt: 'ASC' },
      take: MAX_EVENT_EXPORT_ROWS,
    });

    return this.excelService.buildWorkbookBuffer({
      sheetName: 'Danh Sach Tham Du',
      title: `DANH SÁCH ĐĂNG KÝ THAM DỰ: ${event.title.toUpperCase()}`,
      subtitle: `Thời gian: ${event.startDate} • Địa điểm: ${event.location}`,
      columns: [
        { header: 'Họ và Tên', key: 'attendeeName', width: 26 },
        { header: 'Email', key: 'attendeeEmail', width: 28 },
        { header: 'SĐT', key: 'attendeePhone', width: 18 },
        { header: 'Người Lớn', key: 'adultCount', width: 12, alignment: 'right', numFmt: '#,##0' },
        { header: 'Trẻ Em', key: 'childCount', width: 12, alignment: 'right', numFmt: '#,##0' },
        { header: 'Trạng Thái', key: 'status', width: 14, alignment: 'center' },
        { header: 'Thanh Toán', key: 'paymentStatus', width: 14, alignment: 'center' },
        { header: 'Lưu Ý Ăn Uống', key: 'dietaryRestrictions', width: 24 },
        { header: 'Ghi Chú', key: 'notes', width: 28 },
      ],
      rows: attendees.map((a) => ({
        attendeeName: a.attendeeName,
        attendeeEmail: a.attendeeEmail,
        attendeePhone: a.attendeePhone ?? '',
        adultCount: a.adultCount,
        childCount: a.childCount,
        status: a.status,
        paymentStatus: a.paymentStatus,
        dietaryRestrictions: a.dietaryRestrictions ?? '',
        notes: a.notes ?? '',
      })),
    });
  }

  async getImportTemplate(): Promise<Buffer> {
    if (!this.excelService) {
      throw new BadRequestException('Excel service chưa được khởi tạo.');
    }

    return this.excelService.buildMultiSheetWorkbookBuffer([
      {
        sheetName: 'Events_Template',
        title: 'MẪU IMPORT SỰ KIỆN HỘI THÁNH (CHURCH EVENTS)',
        columns: [
          { header: 'Tên Sự Kiện (*)', key: 'title', width: 32 },
          { header: 'Tên Tiếng Anh (*)', key: 'titleEn', width: 28 },
          { header: 'Phân Loại (*)', key: 'category', width: 16, alignment: 'center' },
          { header: 'Cơ Sở (*)', key: 'campusId', width: 22 },
          { header: 'Ngày Bắt Đầu (*)', key: 'startDate', width: 22 },
          { header: 'Địa Điểm (*)', key: 'location', width: 28 },
          { header: 'Số Chỗ Tối Đa', key: 'maxAttendees', width: 14, alignment: 'right', numFmt: '#,##0' },
          { header: 'Chi Phí USD', key: 'cost', width: 14, alignment: 'right', numFmt: '#,##0.00' },
          { header: 'Mô Tả', key: 'description', width: 36 },
        ],
        rows: [
          {
            title: 'Hội Trại Gia Đình Mùa Xuân 2027',
            titleEn: 'Spring Family Retreat 2027',
            category: EventCategory.CAMP_RETREAT,
            campusId: 'Dallas Main Campus',
            startDate: '2027-04-16T09:00:00',
            location: 'Pine Cove Conference Center, Tyler, TX',
            maxAttendees: 200,
            cost: 45,
            description: 'Kỳ bồi linh cuối tuần dành cho toàn thể các gia đình trong Hội Thánh.',
          },
        ],
      },
      {
        sheetName: 'Phan_Loai_Hop_Le',
        title: 'DANH SÁCH MÃ PHÂN LOẠI SỰ KIỆN',
        columns: [{ header: 'Mã Category', key: 'value', width: 26 }],
        rows: Object.values(EventCategory).map((v) => ({ value: v })),
      },
    ]);
  }

  async importEventsFromExcel(fileBuffer: Buffer): Promise<ExcelImportSummary> {
    if (!this.excelService) {
      throw new BadRequestException('Excel service chưa được khởi tạo.');
    }

    const parsedRows = await this.excelService.parseExcelBuffer(fileBuffer, {
      headerMap: {
        'Ten Su Kien': 'title',
        'Title': 'title',
        'Ten Tieng Anh': 'titleEn',
        'Title En': 'titleEn',
        'Phan Loai': 'category',
        'Category': 'category',
        'Co So': 'campusId',
        'Campus': 'campusId',
        'Ngay Bat Dau': 'startDate',
        'Start Date': 'startDate',
        'Dia Diem': 'location',
        'Location': 'location',
        'So Cho Toi Da': 'maxAttendees',
        'Max Attendees': 'maxAttendees',
        'Chi Phi USD': 'cost',
        'Cost': 'cost',
        'Mo Ta': 'description',
        'Description': 'description',
      },
      requiredKeys: ['title', 'startDate', 'location'],
    });

    const validCategories = new Set<string>(Object.values(EventCategory));
    const errors: ExcelImportError[] = [];
    const entities: ChurchEvent[] = [];

    for (const row of parsedRows) {
      const title = row.values.title?.trim() ?? '';
      const startDate = row.values.startDate?.trim() ?? '';
      const location = row.values.location?.trim() ?? '';
      const category = (row.values.category ?? EventCategory.FELLOWSHIP).trim().toLowerCase();

      if (title.length < 3 || !startDate || !location) {
        errors.push({ row: row.rowNumber, message: 'Thiếu Tên sự kiện, Ngày bắt đầu hoặc Địa điểm.' });
        continue;
      }
      if (!validCategories.has(category)) {
        errors.push({ row: row.rowNumber, message: `Phân loại sự kiện không hợp lệ: "${category}"` });
        continue;
      }

      const baseSlug = slugifyEvent(title) || `event-${Date.now()}`;
      const maxAttendees = Number(row.values.maxAttendees || '0');
      const cost = Number((row.values.cost || '0').replace(/[$,\s]/g, ''));

      entities.push(
        this.eventRepo.create({
          title,
          titleEn: row.values.titleEn?.trim() || title,
          slug: `${baseSlug}-${Date.now().toString().slice(-4)}-${row.rowNumber}`,
          description: row.values.description?.trim() || null,
          category: category as EventCategory,
          campusId: row.values.campusId?.trim() || 'Dallas Main Campus',
          startDate,
          location,
          requiresRegistration: true,
          maxAttendees: Number.isFinite(maxAttendees) && maxAttendees > 0 ? maxAttendees : null,
          registeredCount: 0,
          cost: Number.isFinite(cost) && cost >= 0 ? cost : 0,
          isPublished: true,
        }),
      );
    }

    const saved = entities.length > 0 ? await this.eventRepo.save(entities) : [];

    return {
      totalRows: parsedRows.length,
      importedCount: saved.length,
      skippedCount: parsedRows.length - saved.length,
      errors,
    };
  }
}
