import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository, type SelectQueryBuilder } from 'typeorm';
import type { OptionalPaginationQueryDto } from '../common/dto/pagination-query.dto.js';
import { ExcelService } from '../common/excel/excel.service.js';
import type { ExcelImportError, ExcelImportSummary } from '../common/excel/excel.types.js';
import {
  hasPaginationParams,
  paginateQueryBuilder,
} from '../common/utils/pagination.util.js';
import { User } from '../users/entities/user.entity.js';
import { BatchAttendanceDto } from './dto/batch-attendance.dto.js';
import { CreateGroupDto } from './dto/create-group.dto.js';
import { AddGroupMemberDto } from './dto/group-member.dto.js';
import { GroupQueryDto } from './dto/group-query.dto.js';
import { UpdateGroupDto } from './dto/update-group.dto.js';
import { GroupAttendance } from './entities/group-attendance.entity.js';
import { GroupMember } from './entities/group-member.entity.js';
import { SmallGroup } from './entities/small-group.entity.js';
import { GroupCategory } from './enums/group.enums.js';

const MAX_GROUP_EXPORT_ROWS = 5000;

@Injectable()
export class GroupsService {
  constructor(
    @InjectRepository(SmallGroup)
    private readonly groupRepository: Repository<SmallGroup>,
    @InjectRepository(GroupMember)
    private readonly memberRepository: Repository<GroupMember>,
    @InjectRepository(GroupAttendance)
    private readonly attendanceRepository: Repository<GroupAttendance>,
    private readonly dataSource: DataSource,
    @Optional()
    private readonly excelService?: ExcelService,
  ) {}

  private buildFilterQuery(query: GroupQueryDto): SelectQueryBuilder<SmallGroup> {
    const qb = this.groupRepository
      .createQueryBuilder('group')
      .leftJoinAndSelect('group.leader', 'leader')
      .leftJoinAndSelect('group.members', 'members');

    if (query.category) {
      qb.andWhere('group.category = :category', { category: query.category });
    }

    if (query.zipcode) {
      qb.andWhere('group.zipcode = :zipcode', { zipcode: query.zipcode.trim() });
    }

    if (query.search?.trim()) {
      qb.andWhere(
        '(group.name LIKE :search OR group.location LIKE :search OR group.zipcode LIKE :search)',
        { search: `%${query.search.trim()}%` },
      );
    }

    return qb.orderBy('group.createdAt', 'DESC');
  }

  async findAll(query: GroupQueryDto) {
    return paginateQueryBuilder(this.buildFilterQuery(query), query, 20);
  }

  async findById(id: string): Promise<SmallGroup> {
    const group = await this.groupRepository.findOne({
      where: { id },
      relations: { leader: true, members: { user: true } },
    });

    if (!group) {
      throw new NotFoundException('Không tìm thấy nhóm tế bào');
    }

    return group;
  }

  async create(dto: CreateGroupDto): Promise<SmallGroup> {
    const group = this.groupRepository.create({
      name: dto.name.trim(),
      leaderId: dto.leaderId,
      category: dto.category,
      scheduleRule: dto.scheduleRule.trim(),
      location: dto.location?.trim() ?? null,
      zoomLink: dto.zoomLink?.trim() ?? null,
      zipcode: dto.zipcode?.trim() ?? null,
      description: dto.description?.trim() ?? null,
    });

    const savedGroup = await this.groupRepository.save(group);

    // Tự động thêm Trưởng nhóm vào bảng thành viên
    await this.memberRepository.save(
      this.memberRepository.create({
        groupId: savedGroup.id,
        userId: dto.leaderId,
      }),
    );

    return this.findById(savedGroup.id);
  }

  async update(id: string, dto: UpdateGroupDto): Promise<SmallGroup> {
    const group = await this.findById(id);
    if (dto.name) group.name = dto.name.trim();
    if (dto.leaderId) group.leaderId = dto.leaderId;
    if (dto.category) group.category = dto.category;
    if (dto.scheduleRule) group.scheduleRule = dto.scheduleRule.trim();
    if (dto.location !== undefined) group.location = dto.location?.trim() ?? null;
    if (dto.zoomLink !== undefined) group.zoomLink = dto.zoomLink?.trim() ?? null;
    if (dto.zipcode !== undefined) group.zipcode = dto.zipcode?.trim() ?? null;
    if (dto.description !== undefined) group.description = dto.description?.trim() ?? null;

    await this.groupRepository.save(group);
    return this.findById(id);
  }

  async addMember(groupId: string, dto: AddGroupMemberDto): Promise<GroupMember> {
    await this.findById(groupId);

    const exists = await this.memberRepository.findOne({
      where: { groupId, userId: dto.userId },
    });

    if (exists) {
      throw new ConflictException('Tín hữu này đã tham gia nhóm');
    }

    const member = this.memberRepository.create({
      groupId,
      userId: dto.userId,
      role: dto.role,
    });

    return this.memberRepository.save(member);
  }

  async removeMember(groupId: string, userId: string): Promise<void> {
    await this.memberRepository.delete({ groupId, userId });
  }

  async getMembers(groupId: string, pagination?: OptionalPaginationQueryDto) {
    const qb = this.memberRepository
      .createQueryBuilder('member')
      .leftJoinAndSelect('member.user', 'user')
      .where('member.groupId = :groupId', { groupId })
      .orderBy('member.joinedAt', 'ASC');

    if (hasPaginationParams(pagination)) {
      return paginateQueryBuilder(qb, pagination, 20);
    }

    return qb.getMany();
  }

  /**
   * Điểm danh buổi sinh hoạt nhóm hàng loạt (Batch Attendance).
   * Tải trước bản ghi hiện có bằng 1 query IN(...) và lưu batch trong Transaction để tránh N+1.
   */
  async recordAttendance(
    groupId: string,
    markedById: string,
    dto: BatchAttendanceDto,
  ) {
    await this.findById(groupId);

    if (dto.records.length === 0) {
      return [];
    }

    return this.dataSource.transaction(async (manager) => {
      const userIds = dto.records.map((r) => r.userId);
      const existingRows = await manager.find(GroupAttendance, {
        where: {
          groupId,
          sessionDate: dto.sessionDate,
          userId: In(userIds),
        },
      });

      const existingMap = new Map(existingRows.map((row) => [row.userId, row]));
      const toSave: GroupAttendance[] = [];

      for (const record of dto.records) {
        const existing = existingMap.get(record.userId);
        if (existing) {
          existing.status = record.status;
          existing.notes = record.notes?.trim() ?? null;
          existing.markedById = markedById;
          toSave.push(existing);
        } else {
          toSave.push(
            manager.create(GroupAttendance, {
              groupId,
              userId: record.userId,
              sessionDate: dto.sessionDate,
              status: record.status,
              notes: record.notes?.trim() ?? null,
              markedById,
            }),
          );
        }
      }

      return manager.save(GroupAttendance, toSave);
    });
  }

  async getAttendanceHistory(
    groupId: string,
    sessionDate?: string,
    pagination?: OptionalPaginationQueryDto,
  ) {
    const qb = this.attendanceRepository
      .createQueryBuilder('att')
      .leftJoinAndSelect('att.user', 'user')
      .where('att.groupId = :groupId', { groupId });

    if (sessionDate) {
      qb.andWhere('att.sessionDate = :sessionDate', { sessionDate });
    }

    qb.orderBy('att.sessionDate', 'DESC').addOrderBy('user.fullName', 'ASC');

    if (hasPaginationParams(pagination)) {
      return paginateQueryBuilder(qb, pagination, 20);
    }

    return qb.getMany();
  }

  async exportGroupsExcel(query: GroupQueryDto): Promise<Buffer> {
    if (!this.excelService) {
      throw new BadRequestException('Excel service chưa được khởi tạo.');
    }

    const groups = await this.buildFilterQuery(query).take(MAX_GROUP_EXPORT_ROWS).getMany();

    return this.excelService.buildWorkbookBuffer({
      sheetName: 'Nhom Te Bao',
      title: 'DANH SÁCH NHÓM TẾ BÀO / LIFE GROUPS (SAM)',
      subtitle: `Tổng số: ${groups.length} nhóm`,
      columns: [
        { header: 'Tên Nhóm', key: 'name', width: 30 },
        { header: 'Phân Loại', key: 'category', width: 16, alignment: 'center' },
        { header: 'Trưởng Nhóm', key: 'leaderName', width: 24 },
        { header: 'Email Trưởng Nhóm', key: 'leaderEmail', width: 28 },
        { header: 'Sĩ Số', key: 'membersCount', width: 12, alignment: 'right', numFmt: '#,##0' },
        { header: 'Lịch Nhóm', key: 'scheduleRule', width: 24 },
        { header: 'Địa Điểm', key: 'location', width: 28 },
        { header: 'Zipcode', key: 'zipcode', width: 12, alignment: 'center' },
        { header: 'Trạng Thái', key: 'statusLabel', width: 14, alignment: 'center' },
      ],
      rows: groups.map((g) => ({
        name: g.name,
        category: g.category,
        leaderName: g.leader?.fullName ?? '',
        leaderEmail: g.leader?.email ?? '',
        membersCount: g.members?.length ?? 0,
        scheduleRule: g.scheduleRule,
        location: g.location ?? '',
        zipcode: g.zipcode ?? '',
        statusLabel: g.isActive ? 'Đang sinh hoạt' : 'Tạm ngưng',
      })),
    });
  }

  async exportAttendanceExcel(groupId: string, sessionDate?: string): Promise<Buffer> {
    if (!this.excelService) {
      throw new BadRequestException('Excel service chưa được khởi tạo.');
    }

    const group = await this.findById(groupId);
    const qb = this.attendanceRepository
      .createQueryBuilder('att')
      .leftJoinAndSelect('att.user', 'user')
      .where('att.groupId = :groupId', { groupId });

    if (sessionDate) {
      qb.andWhere('att.sessionDate = :sessionDate', { sessionDate });
    }

    const records = await qb
      .orderBy('att.sessionDate', 'DESC')
      .addOrderBy('user.fullName', 'ASC')
      .take(MAX_GROUP_EXPORT_ROWS)
      .getMany();

    return this.excelService.buildWorkbookBuffer({
      sheetName: 'Diem Danh Nhom',
      title: `BẢNG ĐIỂM DANH NHÓM: ${group.name.toUpperCase()}`,
      subtitle: sessionDate ? `Buổi nhóm ngày ${sessionDate}` : `Toàn bộ lịch sử điểm danh (${records.length} lượt)`,
      columns: [
        { header: 'Ngày Sinh Hoạt', key: 'sessionDate', width: 16, alignment: 'center' },
        { header: 'Họ và Tên', key: 'fullName', width: 26 },
        { header: 'Email', key: 'email', width: 28 },
        { header: 'Số Điện Thoại', key: 'phone', width: 18 },
        { header: 'Trạng Thái', key: 'status', width: 14, alignment: 'center' },
        { header: 'Ghi Chú', key: 'notes', width: 34 },
      ],
      rows: records.map((r) => ({
        sessionDate: r.sessionDate,
        fullName: r.user?.fullName ?? '',
        email: r.user?.email ?? '',
        phone: r.user?.phone ?? '',
        status: r.status,
        notes: r.notes ?? '',
      })),
    });
  }

  async getImportTemplate(): Promise<Buffer> {
    if (!this.excelService) {
      throw new BadRequestException('Excel service chưa được khởi tạo.');
    }

    return this.excelService.buildMultiSheetWorkbookBuffer([
      {
        sheetName: 'Groups_Template',
        title: 'MẪU IMPORT NHÓM TẾ BÀO / LIFE GROUPS',
        subtitle: 'Cột Email Trưởng Nhóm phải khớp với tài khoản đã có trong hệ thống.',
        columns: [
          { header: 'Tên Nhóm (*)', key: 'name', width: 30 },
          { header: 'Email Trưởng Nhóm (*)', key: 'leaderEmail', width: 28 },
          { header: 'Phân Loại (*)', key: 'category', width: 18, alignment: 'center' },
          { header: 'Lịch Nhóm (*)', key: 'scheduleRule', width: 24 },
          { header: 'Địa Điểm', key: 'location', width: 28 },
          { header: 'Zipcode', key: 'zipcode', width: 12, alignment: 'center' },
          { header: 'Zoom Link', key: 'zoomLink', width: 30 },
          { header: 'Mô Tả', key: 'description', width: 36 },
        ],
        rows: [
          {
            name: 'Nhóm Gia Đình Trẻ Plano',
            leaderEmail: 'admin@teacher.local',
            category: GroupCategory.Families,
            scheduleRule: 'Thứ Sáu hàng tuần 19:30',
            location: '1504 Willowbrook Dr, Plano, TX',
            zipcode: '75093',
            zoomLink: '',
            description: 'Thông công, học Kinh Thánh và cầu thay cho các gia đình trẻ.',
          },
        ],
      },
      {
        sheetName: 'Phan_Loai_Hop_Le',
        title: 'MÃ PHÂN LOẠI HỢP LỆ',
        columns: [
          { header: 'Giá Trị', key: 'value', width: 30 },
        ],
        rows: Object.values(GroupCategory).map((v) => ({ value: v })),
      },
    ]);
  }

  async importGroupsFromExcel(fileBuffer: Buffer): Promise<ExcelImportSummary> {
    if (!this.excelService) {
      throw new BadRequestException('Excel service chưa được khởi tạo.');
    }

    const parsedRows = await this.excelService.parseExcelBuffer(fileBuffer, {
      headerMap: {
        'Ten Nhom': 'name',
        'Group Name': 'name',
        'Email Truong Nhom': 'leaderEmail',
        'Leader Email': 'leaderEmail',
        'Phan Loai': 'category',
        'Category': 'category',
        'Lich Nhom': 'scheduleRule',
        'Schedule': 'scheduleRule',
        'Dia Diem': 'location',
        'Location': 'location',
        'Zipcode': 'zipcode',
        'Zoom Link': 'zoomLink',
        'Mo Ta': 'description',
        'Description': 'description',
      },
      requiredKeys: ['name', 'leaderEmail', 'scheduleRule'],
    });

    const leaderEmails = Array.from(
      new Set(
        parsedRows
          .map((r) => r.values.leaderEmail?.trim().toLowerCase())
          .filter((e): e is string => Boolean(e)),
      ),
    );

    const leaders = leaderEmails.length
      ? await this.dataSource.getRepository(User).find({
          where: { email: In(leaderEmails) },
          select: { id: true, email: true },
        })
      : [];
    const leaderByEmail = new Map<string, string>();
    leaders.forEach((leader) => {
      if (leader.email) leaderByEmail.set(leader.email.toLowerCase(), leader.id);
    });

    const validCategories = new Set<string>(Object.values(GroupCategory));
    const errors: ExcelImportError[] = [];
    const groupsToSave: SmallGroup[] = [];

    for (const row of parsedRows) {
      const name = row.values.name?.trim() ?? '';
      const leaderEmail = row.values.leaderEmail?.trim().toLowerCase() ?? '';
      const scheduleRule = row.values.scheduleRule?.trim() ?? '';
      const category = (row.values.category ?? GroupCategory.Families).trim().toLowerCase();

      if (name.length < 2) {
        errors.push({ row: row.rowNumber, message: 'Tên nhóm không được để trống.' });
        continue;
      }
      const leaderId = leaderByEmail.get(leaderEmail);
      if (!leaderId) {
        errors.push({
          row: row.rowNumber,
          message: `Không tìm thấy tài khoản Trưởng nhóm với email: "${leaderEmail}"`,
        });
        continue;
      }
      if (!scheduleRule) {
        errors.push({ row: row.rowNumber, message: 'Lịch nhóm không được để trống.' });
        continue;
      }
      if (!validCategories.has(category)) {
        errors.push({ row: row.rowNumber, message: `Phân loại nhóm không hợp lệ: "${category}"` });
        continue;
      }

      groupsToSave.push(
        this.groupRepository.create({
          name,
          leaderId,
          category: category as GroupCategory,
          scheduleRule,
          location: row.values.location?.trim() || null,
          zipcode: row.values.zipcode?.trim() || null,
          zoomLink: row.values.zoomLink?.trim() || null,
          description: row.values.description?.trim() || null,
        }),
      );
    }

    if (groupsToSave.length > 0) {
      await this.dataSource.transaction(async (manager) => {
        const savedGroups = await manager.save(SmallGroup, groupsToSave);
        const members = savedGroups.map((g) =>
          manager.create(GroupMember, {
            groupId: g.id,
            userId: g.leaderId,
          }),
        );
        await manager.save(GroupMember, members);
      });
    }

    return {
      totalRows: parsedRows.length,
      importedCount: groupsToSave.length,
      skippedCount: parsedRows.length - groupsToSave.length,
      errors,
    };
  }
}
