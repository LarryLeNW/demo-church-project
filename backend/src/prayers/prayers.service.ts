import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, LessThan, Repository, type SelectQueryBuilder } from 'typeorm';
import type { OptionalPaginationQueryDto } from '../common/dto/pagination-query.dto.js';
import { Role } from '../common/enums/role.enum.js';
import { ExcelService } from '../common/excel/excel.service.js';
import {
  hasPaginationParams,
  paginateArray,
  paginateQueryBuilder,
} from '../common/utils/pagination.util.js';
import { GroupAttendance } from '../groups/entities/group-attendance.entity.js';
import { AttendanceStatus } from '../groups/enums/group.enums.js';
import { User } from '../users/entities/user.entity.js';
import { CreatePrayerDto } from './dto/create-prayer.dto.js';
import { LogPastoralVisitDto } from './dto/log-pastoral-visit.dto.js';
import { PrayerQueryDto } from './dto/prayer-query.dto.js';
import { RecordTestimonyDto } from './dto/record-testimony.dto.js';
import { PastoralVisitLog } from './entities/pastoral-visit-log.entity.js';
import { PrayerIntercession } from './entities/prayer-intercession.entity.js';
import { PrayerRequest } from './entities/prayer-request.entity.js';
import { PrayerStatus } from './enums/prayer.enums.js';

const MAX_PRAYER_EXPORT_ROWS = 5000;

@Injectable()
export class PrayersService {
  constructor(
    @InjectRepository(PrayerRequest)
    private readonly prayerRepo: Repository<PrayerRequest>,
    @InjectRepository(PrayerIntercession)
    private readonly intercessionRepo: Repository<PrayerIntercession>,
    @InjectRepository(PastoralVisitLog)
    private readonly visitLogRepo: Repository<PastoralVisitLog>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(GroupAttendance)
    private readonly attendanceRepo: Repository<GroupAttendance>,
    @Optional()
    private readonly excelService?: ExcelService,
  ) {}

  private buildPrayerFilterQuery(
    user: User | null,
    query: PrayerQueryDto,
  ): SelectQueryBuilder<PrayerRequest> {
    const isPastorOrLeader = user?.role === Role.Admin;

    const qb = this.prayerRepo
      .createQueryBuilder('prayer')
      .where('prayer.status = :status', { status: PrayerStatus.Approved })
      .orderBy('prayer.createdAt', 'DESC');

    if (!isPastorOrLeader) {
      if (user?.id) {
        qb.andWhere(
          '(prayer.isConfidential = false OR prayer.userId = :userId)',
          { userId: user.id },
        );
      } else {
        qb.andWhere('prayer.isConfidential = false');
      }
    }

    if (query.category) {
      qb.andWhere('prayer.category = :category', { category: query.category });
    }

    if (query.isAnswered !== undefined) {
      qb.andWhere('prayer.isAnswered = :isAnswered', { isAnswered: query.isAnswered });
    }

    if (query.search?.trim()) {
      qb.andWhere(
        '(prayer.title LIKE :search OR prayer.content LIKE :search OR prayer.authorName LIKE :search)',
        { search: `%${query.search.trim()}%` },
      );
    }

    return qb;
  }

  async findAll(user: User | null, query: PrayerQueryDto) {
    const qb = this.buildPrayerFilterQuery(user, query);
    const paginated = await paginateQueryBuilder(qb, query, 20);

    let userIntercessionIds = new Set<string>();
    if (user?.id && paginated.items.length > 0) {
      const itemIds = paginated.items.map((i) => i.id);
      const intercessions = await this.intercessionRepo.find({
        where: {
          userId: user.id,
          prayerRequestId: In(itemIds),
        },
      });
      userIntercessionIds = new Set(intercessions.map((i) => i.prayerRequestId));
    }

    return {
      ...paginated,
      items: paginated.items.map((p) => ({
        ...p,
        hasInterceded: userIntercessionIds.has(p.id),
      })),
    };
  }

  async exportPrayersExcel(user: User, query: PrayerQueryDto): Promise<Buffer> {
    if (!this.excelService) {
      throw new BadRequestException('Excel service chưa được khởi tạo.');
    }

    const prayers = await this.buildPrayerFilterQuery(user, query)
      .take(MAX_PRAYER_EXPORT_ROWS)
      .getMany();

    return this.excelService.buildWorkbookBuffer({
      sheetName: 'Tuong Cau Thay',
      title: 'DANH SÁCH LỜI CẦU THAY & CHỨNG TẠ ƠN CHÚA (SAM)',
      subtitle: `Tổng số: ${prayers.length} lời cầu thay`,
      columns: [
        { header: 'Ngày Gửi', key: 'createdAt', width: 14, alignment: 'center' },
        { header: 'Người Gửi', key: 'authorName', width: 24 },
        { header: 'Danh Mục', key: 'category', width: 16, alignment: 'center' },
        { header: 'Tiêu Đề', key: 'title', width: 32 },
        { header: 'Nội Dung', key: 'content', width: 44 },
        { header: 'Lượt Hiệp Nguyện', key: 'prayerCount', width: 16, alignment: 'right', numFmt: '#,##0' },
        { header: 'Đã Nhậm Lời', key: 'answeredLabel', width: 14, alignment: 'center' },
        { header: 'Bảo Mật Mục Sư', key: 'confidentialLabel', width: 16, alignment: 'center' },
        { header: 'Lời Chứng Tạ Ơn', key: 'praiseReport', width: 36 },
      ],
      rows: prayers.map((p) => ({
        createdAt: p.createdAt ? p.createdAt.toISOString().slice(0, 10) : '',
        authorName: p.authorName,
        category: p.category,
        title: p.title,
        content: p.content,
        prayerCount: p.prayerCount,
        answeredLabel: p.isAnswered ? 'Đã nhậm lời' : 'Đang cầu thay',
        confidentialLabel: p.isConfidential ? 'Kín nhiệm' : 'Công khai',
        praiseReport: p.praiseReport ?? '',
      })),
    });
  }

  async findById(id: string, user: User | null) {
    const prayer = await this.prayerRepo.findOne({
      where: { id },
      relations: { user: true },
    });

    if (!prayer) {
      throw new NotFoundException('Không tìm thấy lời cầu thay.');
    }

    const isPastorOrLeader = user?.role === Role.Admin;

    if (prayer.isConfidential && !isPastorOrLeader && prayer.userId !== user?.id) {
      throw new ForbiddenException('Lời cầu thay này được giữ kín nhiệm cho Mục sư.');
    }

    return prayer;
  }

  async create(user: User | null, dto: CreatePrayerDto) {
    let authorName = 'Tín Hữu Hội Thánh';

    if (dto.isAnonymous) {
      authorName = 'Tín Hữu Ẩn Danh';
    } else if (dto.authorName?.trim()) {
      authorName = dto.authorName.trim();
    } else if (user?.fullName) {
      authorName = user.fullName;
    }

    const prayer = this.prayerRepo.create({
      userId: user?.id || null,
      authorName,
      title: dto.title.trim(),
      content: dto.content.trim(),
      category: dto.category,
      isConfidential: dto.isConfidential ?? false,
      isAnonymous: dto.isAnonymous ?? false,
      isAnswered: false,
      prayerCount: 0,
      status: PrayerStatus.Approved,
    });

    return this.prayerRepo.save(prayer);
  }

  async intercede(prayerRequestId: string, userId: string) {
    const prayer = await this.prayerRepo.findOne({
      where: { id: prayerRequestId },
    });

    if (!prayer) {
      throw new NotFoundException('Không tìm thấy lời cầu thay.');
    }

    const existing = await this.intercessionRepo.findOne({
      where: { prayerRequestId, userId },
    });

    if (existing) {
      return {
        alreadyInterceded: true,
        prayerCount: prayer.prayerCount,
        prayer,
      };
    }

    const intercession = this.intercessionRepo.create({
      prayerRequestId,
      userId,
    });

    await this.intercessionRepo.save(intercession);

    prayer.prayerCount += 1;
    const updated = await this.prayerRepo.save(prayer);

    return {
      alreadyInterceded: false,
      prayerCount: updated.prayerCount,
      prayer: updated,
    };
  }

  async recordTestimony(
    prayerRequestId: string,
    user: User,
    dto: RecordTestimonyDto,
  ) {
    const prayer = await this.prayerRepo.findOne({
      where: { id: prayerRequestId },
    });

    if (!prayer) {
      throw new NotFoundException('Không tìm thấy lời cầu thay.');
    }

    const isPastorOrAdmin = user.role === Role.Admin;

    if (!isPastorOrAdmin && prayer.userId !== user.id) {
      throw new ForbiddenException(
        'Chỉ người đăng lời cầu thay hoặc Mục sư mới có thể ghi nhận lời chứng tạ ơn Chúa.',
      );
    }

    prayer.isAnswered = true;
    prayer.praiseReport = dto.praiseReport.trim();

    return this.prayerRepo.save(prayer);
  }

  async getAbsenteeAlerts(pagination?: OptionalPaginationQueryDto) {
    const recentAbsences = await this.attendanceRepo.find({
      where: { status: AttendanceStatus.Absent },
      relations: { user: true, group: true },
      order: { sessionDate: 'DESC' },
      take: 100,
    });

    const userAbsenceCount: Record<
      string,
      {
        user: User;
        groupName: string;
        absentCount: number;
        lastSessionDate: string;
      }
    > = {};

    for (const record of recentAbsences) {
      if (!record.user) continue;
      const uid = record.user.id;
      if (!userAbsenceCount[uid]) {
        userAbsenceCount[uid] = {
          user: record.user,
          groupName: record.group?.name || 'Nhóm Tế Bào',
          absentCount: 0,
          lastSessionDate: record.sessionDate,
        };
      }
      userAbsenceCount[uid].absentCount += 1;
    }

    const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
    const inactiveUsers = await this.userRepo.find({
      where: [
        {
          role: In([Role.Member, Role.Parent]),
          lastLoginAt: LessThan(fourteenDaysAgo),
        },
      ],
      take: 50,
    });

    const allAbsenteeUserIds = [
      ...Object.keys(userAbsenceCount),
      ...inactiveUsers.map((u) => u.id),
    ];

    const recentLogs =
      allAbsenteeUserIds.length > 0
        ? await this.visitLogRepo.find({
            where: { memberId: In(allAbsenteeUserIds) },
            order: { visitDate: 'DESC' },
          })
        : [];

    const lastLogByMember: Record<string, PastoralVisitLog> = {};
    for (const log of recentLogs) {
      if (!lastLogByMember[log.memberId]) {
        lastLogByMember[log.memberId] = log;
      }
    }

    const absenteeList = [];

    for (const [uid, info] of Object.entries(userAbsenceCount)) {
      if (info.absentCount >= 2) {
        absenteeList.push({
          memberId: uid,
          fullName: info.user.fullName,
          email: info.user.email,
          phone: info.user.phone || '(469) 555-0182',
          campusId: info.user.campusId || 'Dallas Campus',
          alertReason: `Vắng ${info.absentCount} buổi nhóm tế bào (${info.groupName})`,
          consecutiveWeeks: info.absentCount,
          lastActivityDate: info.lastSessionDate,
          urgency: 'high',
          lastContacted: lastLogByMember[uid] || null,
        });
      }
    }

    for (const user of inactiveUsers) {
      if (!userAbsenceCount[user.id]) {
        absenteeList.push({
          memberId: user.id,
          fullName: user.fullName,
          email: user.email,
          phone: user.phone || '(972) 555-0144',
          campusId: user.campusId || 'Dallas Campus',
          alertReason: 'Không đăng nhập đọc Lời Chúa trong 14 ngày qua',
          consecutiveWeeks: 2,
          lastActivityDate: user.lastLoginAt
            ? user.lastLoginAt.toISOString()
            : user.createdAt.toISOString(),
          urgency: 'medium',
          lastContacted: lastLogByMember[user.id] || null,
        });
      }
    }

    if (hasPaginationParams(pagination)) {
      const paginated = paginateArray(absenteeList, pagination, 20);
      return {
        totalAlerts: absenteeList.length,
        absentees: paginated.items,
        ...paginated,
      };
    }

    return {
      totalAlerts: absenteeList.length,
      absentees: absenteeList,
    };
  }

  async logPastoralVisit(pastorId: string, dto: LogPastoralVisitDto) {
    const member = await this.userRepo.findOne({ where: { id: dto.memberId } });
    if (!member) {
      throw new NotFoundException('Không tìm thấy tín hữu.');
    }

    const log = this.visitLogRepo.create({
      pastorId,
      memberId: dto.memberId,
      contactType: dto.contactType || 'phone',
      notes: dto.notes.trim(),
      visitDate: new Date(),
    });

    return this.visitLogRepo.save(log);
  }
}
