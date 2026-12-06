import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, type SelectQueryBuilder } from 'typeorm';
import type { OptionalPaginationQueryDto } from '../common/dto/pagination-query.dto.js';
import { ExcelService } from '../common/excel/excel.service.js';
import type { ExcelImportError, ExcelImportSummary } from '../common/excel/excel.types.js';
import {
  hasPaginationParams,
  paginateQueryBuilder,
} from '../common/utils/pagination.util.js';
import { AssignCareRequestDto, CompleteCareRequestDto } from './dto/assign-care-request.dto.js';
import { CareQueryDto } from './dto/care-query.dto.js';
import { CreateCareRequestDto } from './dto/create-care-request.dto.js';
import { CreateHouseholdDto } from './dto/create-household.dto.js';
import { HouseholdQueryDto } from './dto/household-query.dto.js';
import { Household } from './entities/household.entity.js';
import { PastoralCareRequest } from './entities/pastoral-care-request.entity.js';
import { CareStatus, CareUrgency } from './enums/pastoral.enums.js';

const MAX_PASTORAL_EXPORT_ROWS = 5000;

@Injectable()
export class PastoralService {
  constructor(
    @InjectRepository(PastoralCareRequest)
    private readonly careRepo: Repository<PastoralCareRequest>,
    @InjectRepository(Household)
    private readonly householdRepo: Repository<Household>,
    @Optional()
    private readonly excelService?: ExcelService,
  ) {}

  async createCareRequest(
    userId: string,
    dto: CreateCareRequestDto,
  ): Promise<PastoralCareRequest> {
    const request = this.careRepo.create({
      userId,
      householdId: dto.householdId || null,
      requestType: dto.requestType,
      urgency: dto.urgency,
      patientOrMemberName: dto.patientOrMemberName,
      hospitalOrAddress: dto.hospitalOrAddress,
      contactPhone: dto.contactPhone,
      description: dto.description,
      campusId: dto.campusId || 'Dallas Main Campus',
      status: CareStatus.PENDING,
    });

    return this.careRepo.save(request);
  }

  async getMyCareRequests(userId: string, pagination?: OptionalPaginationQueryDto) {
    if (hasPaginationParams(pagination)) {
      const qb = this.careRepo
        .createQueryBuilder('c')
        .where('c.userId = :userId', { userId })
        .orderBy('c.createdAt', 'DESC');
      return paginateQueryBuilder(qb, pagination, 20);
    }

    return this.careRepo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }

  private buildCareRequestFilterQuery(query: CareQueryDto): SelectQueryBuilder<PastoralCareRequest> {
    const qb = this.careRepo.createQueryBuilder('c');

    if (query.campusId && query.campusId !== 'all') {
      qb.andWhere('c.campus_id = :campusId', { campusId: query.campusId });
    }
    if (query.requestType) {
      qb.andWhere('c.request_type = :type', { type: query.requestType });
    }
    if (query.urgency) {
      qb.andWhere('c.urgency = :urgency', { urgency: query.urgency });
    }
    if (query.status) {
      qb.andWhere('c.status = :status', { status: query.status });
    }
    if (query.search?.trim()) {
      qb.andWhere(
        '(c.patient_or_member_name LIKE :s OR c.hospital_or_address LIKE :s OR c.contact_phone LIKE :s)',
        { s: `%${query.search.trim()}%` },
      );
    }

    return qb
      .addOrderBy('CASE WHEN c.urgency = "emergency" THEN 1 WHEN c.urgency = "urgent" THEN 2 ELSE 3 END', 'ASC')
      .addOrderBy('c.created_at', 'DESC');
  }

  async getAllCareRequests(query: CareQueryDto) {
    const qb = this.buildCareRequestFilterQuery(query);
    if (hasPaginationParams(query)) {
      return paginateQueryBuilder(qb, query, 20);
    }
    return qb.getMany();
  }

  async assignCareRequest(
    id: string,
    dto: AssignCareRequestDto,
  ): Promise<PastoralCareRequest> {
    const request = await this.careRepo.findOne({ where: { id } });
    if (!request) {
      throw new NotFoundException('Không tìm thấy yêu cầu chăm sóc mục vụ này.');
    }

    request.assignedPastorId = dto.assignedPastorId;
    request.assignedPastorName = dto.assignedPastorName;
    request.scheduledAt = dto.scheduledAt || null;
    request.status = CareStatus.SCHEDULED;

    return this.careRepo.save(request);
  }

  async completeCareRequest(
    id: string,
    dto: CompleteCareRequestDto,
  ): Promise<PastoralCareRequest> {
    const request = await this.careRepo.findOne({ where: { id } });
    if (!request) {
      throw new NotFoundException('Không tìm thấy yêu cầu chăm sóc mục vụ.');
    }

    request.pastoralReport = dto.pastoralReport;
    request.status = CareStatus.COMPLETED;

    return this.careRepo.save(request);
  }

  private buildHouseholdFilterQuery(campusId?: string, search?: string): SelectQueryBuilder<Household> {
    const qb = this.householdRepo.createQueryBuilder('h');

    if (campusId && campusId !== 'all') {
      qb.andWhere('h.campus_id = :campusId', { campusId });
    }
    if (search?.trim()) {
      qb.andWhere(
        '(h.name LIKE :s OR h.city LIKE :s OR h.zipcode LIKE :s OR h.primary_phone LIKE :s)',
        { s: `%${search.trim()}%` },
      );
    }

    return qb.orderBy('h.name', 'ASC');
  }

  async getHouseholds(queryOrCampusId?: HouseholdQueryDto | string, searchArg?: string) {
    const query: HouseholdQueryDto =
      typeof queryOrCampusId === 'string'
        ? { campusId: queryOrCampusId, search: searchArg }
        : queryOrCampusId ?? {};

    const qb = this.buildHouseholdFilterQuery(query.campusId, query.search);
    if (hasPaginationParams(query)) {
      return paginateQueryBuilder(qb, query, 20);
    }
    return qb.getMany();
  }

  async getHouseholdById(id: string): Promise<Household> {
    const household = await this.householdRepo.findOne({ where: { id } });
    if (!household) {
      throw new NotFoundException('Không tìm thấy thông tin hộ gia đình.');
    }
    return household;
  }

  async createHousehold(dto: CreateHouseholdDto): Promise<Household> {
    const household = this.householdRepo.create({
      name: dto.name,
      campusId: dto.campusId || 'Dallas Main Campus',
      primaryPhone: dto.primaryPhone,
      addressLine1: dto.addressLine1,
      city: dto.city,
      state: dto.state,
      zipcode: dto.zipcode,
      weddingAnniversary: dto.weddingAnniversary || null,
      members: dto.members || [],
      notes: dto.notes || null,
    });

    return this.householdRepo.save(household);
  }

  async updateHousehold(id: string, dto: Partial<CreateHouseholdDto>): Promise<Household> {
    const household = await this.getHouseholdById(id);
    Object.assign(household, dto);
    return this.householdRepo.save(household);
  }

  /**
   * Thống kê tổng quan chăm sóc mục vụ bằng SQL aggregation thay vì tải toàn bảng vào RAM.
   */
  async getPastoralOverview(campusId?: string) {
    const careQb = this.careRepo
      .createQueryBuilder('c')
      .select('COUNT(c.id)', 'totalRequests')
      .addSelect(
        `SUM(CASE WHEN c.status = :pending THEN 1 ELSE 0 END)`,
        'pendingCount',
      )
      .addSelect(
        `SUM(CASE WHEN c.urgency = :emergency AND c.status != :completed THEN 1 ELSE 0 END)`,
        'emergencyCount',
      )
      .addSelect(
        `SUM(CASE WHEN c.status = :scheduled THEN 1 ELSE 0 END)`,
        'scheduledCount',
      )
      .addSelect(
        `SUM(CASE WHEN c.status = :completed THEN 1 ELSE 0 END)`,
        'completedCount',
      )
      .setParameters({
        pending: CareStatus.PENDING,
        emergency: CareUrgency.EMERGENCY,
        scheduled: CareStatus.SCHEDULED,
        completed: CareStatus.COMPLETED,
      });

    if (campusId && campusId !== 'all') {
      careQb.andWhere('c.campus_id = :campusId', { campusId });
    }

    const householdQb = this.householdRepo.createQueryBuilder('h');
    if (campusId && campusId !== 'all') {
      householdQb.andWhere('h.campus_id = :campusId', { campusId });
    }

    const [careStats, totalHouseholds] = await Promise.all([
      careQb.getRawOne<{
        totalRequests: string;
        pendingCount: string;
        emergencyCount: string;
        scheduledCount: string;
        completedCount: string;
      }>(),
      householdQb.getCount(),
    ]);

    return {
      totalRequests: Number(careStats?.totalRequests) || 0,
      pendingCount: Number(careStats?.pendingCount) || 0,
      emergencyCount: Number(careStats?.emergencyCount) || 0,
      scheduledCount: Number(careStats?.scheduledCount) || 0,
      completedCount: Number(careStats?.completedCount) || 0,
      totalHouseholds,
    };
  }

  async exportCareRequestsExcel(query: CareQueryDto): Promise<Buffer> {
    if (!this.excelService) {
      throw new BadRequestException('Excel service chưa được khởi tạo.');
    }

    const requests = await this.buildCareRequestFilterQuery(query)
      .take(MAX_PASTORAL_EXPORT_ROWS)
      .getMany();

    return this.excelService.buildWorkbookBuffer({
      sheetName: 'Cham Soc Muc Vu',
      title: 'DANH SÁCH YÊU CẦU CHĂM SÓC & THĂM VIẾNG MỤC VỤ',
      subtitle: `Tổng số: ${requests.length} yêu cầu`,
      columns: [
        { header: 'Ngày Tạo', key: 'createdAt', width: 14, alignment: 'center' },
        { header: 'Tín Hữu / Bệnh Nhân', key: 'patientOrMemberName', width: 26 },
        { header: 'Loại Yêu Cầu', key: 'requestType', width: 18, alignment: 'center' },
        { header: 'Mức Độ', key: 'urgency', width: 14, alignment: 'center' },
        { header: 'Trạng Thái', key: 'status', width: 14, alignment: 'center' },
        { header: 'Cơ Sở', key: 'campusId', width: 20 },
        { header: 'SĐT Liên Hệ', key: 'contactPhone', width: 16 },
        { header: 'Địa Chỉ / Bệnh Viện', key: 'hospitalOrAddress', width: 32 },
        { header: 'Mục Sư Phụ Trách', key: 'assignedPastorName', width: 22 },
        { header: 'Nội Dung', key: 'description', width: 38 },
      ],
      rows: requests.map((r) => ({
        createdAt: r.createdAt ? r.createdAt.toISOString().slice(0, 10) : '',
        patientOrMemberName: r.patientOrMemberName,
        requestType: r.requestType,
        urgency: r.urgency,
        status: r.status,
        campusId: r.campusId,
        contactPhone: r.contactPhone,
        hospitalOrAddress: r.hospitalOrAddress,
        assignedPastorName: r.assignedPastorName ?? '',
        description: r.description,
      })),
    });
  }

  async exportHouseholdsExcel(query: HouseholdQueryDto): Promise<Buffer> {
    if (!this.excelService) {
      throw new BadRequestException('Excel service chưa được khởi tạo.');
    }

    const households = await this.buildHouseholdFilterQuery(query.campusId, query.search)
      .take(MAX_PASTORAL_EXPORT_ROWS)
      .getMany();

    return this.excelService.buildWorkbookBuffer({
      sheetName: 'Danh Ba Gia Dinh',
      title: 'DANH BẠ HỘ GIA ĐÌNH HỘI THÁNH (CHURCH FAMILY DIRECTORY)',
      subtitle: `Tổng số: ${households.length} hộ gia đình`,
      columns: [
        { header: 'Tên Hộ Gia Đình', key: 'name', width: 28 },
        { header: 'Cơ Sở', key: 'campusId', width: 20 },
        { header: 'SĐT Chính', key: 'primaryPhone', width: 16 },
        { header: 'Địa Chỉ', key: 'addressLine1', width: 28 },
        { header: 'Thành Phố', key: 'city', width: 16 },
        { header: 'Tiểu Bang', key: 'state', width: 10, alignment: 'center' },
        { header: 'Zipcode', key: 'zipcode', width: 12, alignment: 'center' },
        { header: 'Kỷ Niệm Cưới', key: 'weddingAnniversary', width: 14, alignment: 'center' },
        { header: 'Thành Viên', key: 'membersText', width: 36 },
        { header: 'Ghi Chú', key: 'notes', width: 30 },
      ],
      rows: households.map((h) => ({
        name: h.name,
        campusId: h.campusId,
        primaryPhone: h.primaryPhone,
        addressLine1: h.addressLine1,
        city: h.city,
        state: h.state,
        zipcode: h.zipcode,
        weddingAnniversary: h.weddingAnniversary ?? '',
        membersText: (h.members || []).map((m) => `${m.fullName} (${m.roleInFamily})`).join(', '),
        notes: h.notes ?? '',
      })),
    });
  }

  async getHouseholdsImportTemplate(): Promise<Buffer> {
    if (!this.excelService) {
      throw new BadRequestException('Excel service chưa được khởi tạo.');
    }

    return this.excelService.buildWorkbookBuffer({
      sheetName: 'Households_Template',
      title: 'MẪU IMPORT DANH BẠ HỘ GIA ĐÌNH',
      subtitle: 'Cột Thành Viên ngăn cách bằng dấu phẩy (,).',
      columns: [
        { header: 'Tên Hộ Gia Đình (*)', key: 'name', width: 28 },
        { header: 'Cơ Sở', key: 'campusId', width: 20 },
        { header: 'SĐT Chính (*)', key: 'primaryPhone', width: 16 },
        { header: 'Địa Chỉ (*)', key: 'addressLine1', width: 28 },
        { header: 'Thành Phố (*)', key: 'city', width: 16 },
        { header: 'Tiểu Bang (*)', key: 'state', width: 12, alignment: 'center' },
        { header: 'Zipcode (*)', key: 'zipcode', width: 12, alignment: 'center' },
        { header: 'Kỷ Niệm Cưới (YYYY-MM-DD)', key: 'weddingAnniversary', width: 22, alignment: 'center' },
        { header: 'Thành Viên (Tên cách nhau dấu phẩy)', key: 'membersText', width: 36 },
        { header: 'Ghi Chú', key: 'notes', width: 30 },
      ],
      rows: [
        {
          name: 'Gia đình Anh Phạm Quốc Bảo',
          campusId: 'Dallas Main Campus',
          primaryPhone: '(214) 555-0133',
          addressLine1: '1800 Legacy Dr',
          city: 'Plano',
          state: 'TX',
          zipcode: '75024',
          weddingAnniversary: '2012-05-20',
          membersText: 'Phạm Quốc Bảo, Trần Thu Hà, Bé Bảo An',
          notes: 'Gia đình mới chuyển đến Dallas',
        },
      ],
    });
  }

  async importHouseholdsFromExcel(fileBuffer: Buffer): Promise<ExcelImportSummary> {
    if (!this.excelService) {
      throw new BadRequestException('Excel service chưa được khởi tạo.');
    }

    const parsedRows = await this.excelService.parseExcelBuffer(fileBuffer, {
      headerMap: {
        'Ten Ho Gia Dinh': 'name',
        'Household Name': 'name',
        'Co So': 'campusId',
        'Campus': 'campusId',
        'SDT Chinh': 'primaryPhone',
        'Phone': 'primaryPhone',
        'Dia Chi': 'addressLine1',
        'Address': 'addressLine1',
        'Thanh Pho': 'city',
        'City': 'city',
        'Tieu Bang': 'state',
        'State': 'state',
        'Zipcode': 'zipcode',
        'Ky Niem Cuoi': 'weddingAnniversary',
        'Thanh Vien': 'membersText',
        'Ghi Chu': 'notes',
      },
      requiredKeys: ['name', 'primaryPhone', 'addressLine1', 'city', 'state', 'zipcode'],
    });

    const errors: ExcelImportError[] = [];
    const entities: Household[] = [];

    for (const row of parsedRows) {
      const name = row.values.name?.trim() ?? '';
      const primaryPhone = row.values.primaryPhone?.trim() ?? '';
      const addressLine1 = row.values.addressLine1?.trim() ?? '';
      const city = row.values.city?.trim() ?? '';
      const state = row.values.state?.trim() ?? '';
      const zipcode = row.values.zipcode?.trim() ?? '';

      if (!name || !primaryPhone || !addressLine1 || !city || !state || !zipcode) {
        errors.push({
          row: row.rowNumber,
          message: 'Thiếu thông tin bắt buộc (Tên hộ, SĐT, Địa chỉ, Thành phố, Bang, Zipcode).',
        });
        continue;
      }

      const rawMembers = (row.values.membersText ?? '')
        .split(',')
        .map((m) => m.trim())
        .filter(Boolean);

      entities.push(
        this.householdRepo.create({
          name,
          campusId: row.values.campusId?.trim() || 'Dallas Main Campus',
          primaryPhone,
          addressLine1,
          city,
          state,
          zipcode,
          weddingAnniversary: row.values.weddingAnniversary?.trim() || null,
          members: rawMembers.map((fullName, idx) => {
            const roleInFamily: 'head' | 'spouse' | 'child' =
              idx === 0 ? 'head' : idx === 1 ? 'spouse' : 'child';
            return { fullName, roleInFamily };
          }),
          notes: row.values.notes?.trim() || null,
        }),
      );
    }

    const saved = entities.length > 0 ? await this.householdRepo.save(entities) : [];

    return {
      totalRows: parsedRows.length,
      importedCount: saved.length,
      skippedCount: parsedRows.length - saved.length,
      errors,
    };
  }
}
