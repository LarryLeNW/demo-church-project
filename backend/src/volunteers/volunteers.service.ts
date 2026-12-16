import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository, type SelectQueryBuilder } from 'typeorm';
import type { OptionalPaginationQueryDto } from '../common/dto/pagination-query.dto.js';
import { ExcelService } from '../common/excel/excel.service.js';
import type { ExcelImportError, ExcelImportSummary } from '../common/excel/excel.types.js';
import {
  buildPaginatedResult,
  hasPaginationParams,
  normalizePagination,
  paginateArray,
} from '../common/utils/pagination.util.js';
import { User } from '../users/entities/user.entity.js';
import { AssignRosterDto } from './dto/assign-roster.dto.js';
import { CreateTeamDto } from './dto/create-team.dto.js';
import { JoinTeamDto } from './dto/join-team.dto.js';
import { RosterQueryDto } from './dto/roster-query.dto.js';
import { TeamQueryDto } from './dto/team-query.dto.js';
import { UpdateRosterStatusDto } from './dto/update-roster-status.dto.js';
import { MinistryTeam } from './entities/ministry-team.entity.js';
import { SundayRoster } from './entities/sunday-roster.entity.js';
import { VolunteerMember } from './entities/volunteer-member.entity.js';
import {
  BackgroundCheckStatus,
  RosterStatus,
  VolunteerStatus,
} from './enums/volunteer.enums.js';

export interface RosterDetail {
  roster: SundayRoster;
  team: MinistryTeam;
  volunteer: {
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
  };
}

const MAX_ROSTER_EXPORT_ROWS = 5000;

@Injectable()
export class VolunteersService {
  constructor(
    @InjectRepository(MinistryTeam)
    private readonly teamRepo: Repository<MinistryTeam>,
    @InjectRepository(VolunteerMember)
    private readonly memberRepo: Repository<VolunteerMember>,
    @InjectRepository(SundayRoster)
    private readonly rosterRepo: Repository<SundayRoster>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @Optional()
    private readonly excelService?: ExcelService,
  ) {}

  /**
   * Lấy danh sách ban mục vụ kèm số lượng nhân sự và tên trưởng ban (không còn N+1 query).
   */
  async getTeams(queryOrCampus?: TeamQueryDto | string) {
    const query: TeamQueryDto =
      typeof queryOrCampus === 'string'
        ? { campusId: queryOrCampus }
        : queryOrCampus ?? {};

    const qb = this.teamRepo
      .createQueryBuilder('t')
      .where('t.is_active = :isActive', { isActive: true });

    if (query.campusId && query.campusId !== 'all') {
      qb.andWhere('t.campus_id = :campusId', { campusId: query.campusId });
    }
    qb.orderBy('t.name', 'ASC');

    let teams: MinistryTeam[];
    let total = 0;
    const isPaginated = hasPaginationParams(query);

    if (isPaginated) {
      const { skip, limit } = normalizePagination(query, 20);
      [teams, total] = await qb.skip(skip).take(limit).getManyAndCount();
    } else {
      teams = await qb.getMany();
      total = teams.length;
    }

    if (teams.length === 0) {
      if (isPaginated) {
        const { page, limit } = normalizePagination(query, 20);
        return buildPaginatedResult([], total, page, limit);
      }
      return [];
    }

    const teamIds = teams.map((t) => t.id);
    const leaderIds = Array.from(
      new Set(teams.map((t) => t.leaderId).filter((id): id is string => Boolean(id))),
    );

    const [memberCountsRaw, leaders] = await Promise.all([
      this.memberRepo
        .createQueryBuilder('m')
        .select('m.team_id', 'teamId')
        .addSelect('COUNT(m.id)', 'cnt')
        .where('m.team_id IN (:...teamIds)', { teamIds })
        .andWhere('m.status = :status', { status: VolunteerStatus.ACTIVE })
        .groupBy('m.team_id')
        .getRawMany<{ teamId: string; cnt: string }>(),
      leaderIds.length > 0
        ? this.userRepo.find({ where: { id: In(leaderIds) }, select: { id: true, fullName: true } })
        : Promise.resolve([]),
    ]);

    const countByTeam = new Map(memberCountsRaw.map((r) => [r.teamId, Number(r.cnt) || 0]));
    const leaderNameById = new Map(leaders.map((l) => [l.id, l.fullName]));

    const enriched = teams.map((team) => ({
      ...team,
      memberCount: countByTeam.get(team.id) ?? 0,
      leaderName: team.leaderId ? leaderNameById.get(team.leaderId) ?? null : null,
    }));

    if (isPaginated) {
      const { page, limit } = normalizePagination(query, 20);
      return buildPaginatedResult(enriched, total, page, limit);
    }

    return enriched;
  }

  async createTeam(dto: CreateTeamDto): Promise<MinistryTeam> {
    const team = this.teamRepo.create({
      name: dto.name,
      nameEn: dto.nameEn,
      leaderId: dto.leaderId || null,
      campusId: dto.campusId || 'Dallas Main Campus',
      description: dto.description || null,
      requiredClearance: dto.requiredClearance ?? false,
      color: dto.color || 'indigo',
      iconName: dto.iconName || 'Users',
    });
    return this.teamRepo.save(team);
  }

  async joinTeam(userId: string, dto: JoinTeamDto): Promise<VolunteerMember> {
    const team = await this.teamRepo.findOne({ where: { id: dto.teamId } });
    if (!team) {
      throw new NotFoundException('Không tìm thấy ban mục vụ này.');
    }

    let member = await this.memberRepo.findOne({
      where: { teamId: dto.teamId, userId },
    });

    if (member) {
      if (member.status === VolunteerStatus.ACTIVE) {
        throw new BadRequestException('Bạn đã là thành viên chính thức của ban mục vụ này.');
      }
      member.status = VolunteerStatus.ACTIVE;
      member.roleInTeam = dto.roleInTeam || member.roleInTeam;
      return this.memberRepo.save(member);
    }

    member = this.memberRepo.create({
      teamId: dto.teamId,
      userId,
      roleInTeam: dto.roleInTeam || 'Thành viên phụng sự',
      status: VolunteerStatus.ACTIVE,
      backgroundCheckStatus: team.requiredClearance
        ? BackgroundCheckStatus.PENDING
        : BackgroundCheckStatus.NOT_REQUIRED,
      notes: dto.notes || null,
    });

    return this.memberRepo.save(member);
  }

  async getMySchedule(userId: string, pagination?: OptionalPaginationQueryDto) {
    const rosters = await this.rosterRepo
      .createQueryBuilder('r')
      .where('r.user_id = :userId', { userId })
      .orderBy('r.service_date', 'DESC')
      .getMany();

    if (rosters.length === 0) {
      return hasPaginationParams(pagination) ? paginateArray([], pagination, 20) : [];
    }

    const teamIds = [...new Set(rosters.map((r) => r.teamId))];
    const [teams, user] = await Promise.all([
      this.teamRepo.createQueryBuilder('t').where('t.id IN (:...teamIds)', { teamIds }).getMany(),
      this.userRepo.findOne({ where: { id: userId } }),
    ]);

    const teamMap = new Map(teams.map((t) => [t.id, t]));
    const mapped: RosterDetail[] = rosters.map((roster) => ({
      roster,
      team: teamMap.get(roster.teamId) || ({} as MinistryTeam),
      volunteer: {
        id: user?.id || userId,
        fullName: user?.fullName || 'Tín Hữu',
        email: user?.email || '',
        phone: user?.phone || null,
      },
    }));

    return hasPaginationParams(pagination) ? paginateArray(mapped, pagination, 20) : mapped;
  }

  async updateMyRosterStatus(
    rosterId: string,
    userId: string,
    dto: UpdateRosterStatusDto,
  ): Promise<SundayRoster> {
    const roster = await this.rosterRepo.findOne({ where: { id: rosterId } });
    if (!roster) {
      throw new NotFoundException('Không tìm thấy ca trực phụng sự này.');
    }

    if (roster.userId !== userId) {
      throw new ForbiddenException('Bạn chỉ có thể cập nhật trạng thái ca trực của chính mình.');
    }

    roster.status = dto.status;
    if (dto.declineReason) {
      roster.declineReason = dto.declineReason;
    }
    if (dto.swapTargetUserId) {
      roster.swapTargetUserId = dto.swapTargetUserId;
    }
    if (dto.swapNotes) {
      roster.swapNotes = dto.swapNotes;
    }

    return this.rosterRepo.save(roster);
  }

  async assignRoster(dto: AssignRosterDto): Promise<SundayRoster> {
    const team = await this.teamRepo.findOne({ where: { id: dto.teamId } });
    if (!team) {
      throw new NotFoundException('Không tìm thấy ban mục vụ.');
    }

    const volunteer = await this.userRepo.findOne({ where: { id: dto.userId } });
    if (!volunteer) {
      throw new NotFoundException('Không tìm thấy tín hữu được phân công.');
    }

    const roster = this.rosterRepo.create({
      serviceDate: dto.serviceDate,
      serviceTitle: dto.serviceTitle || 'Lễ Thờ Phượng Chúa Nhật',
      campusId: dto.campusId,
      teamId: dto.teamId,
      userId: dto.userId,
      roleTitle: dto.roleTitle,
      status: RosterStatus.PENDING,
      notes: dto.notes || null,
    });

    return this.rosterRepo.save(roster);
  }

  async removeRoster(rosterId: string): Promise<{ success: boolean }> {
    const roster = await this.rosterRepo.findOne({ where: { id: rosterId } });
    if (!roster) {
      throw new NotFoundException('Không tìm thấy ca trực.');
    }
    await this.rosterRepo.remove(roster);
    return { success: true };
  }

  private buildRosterFilterQuery(query: RosterQueryDto): SelectQueryBuilder<SundayRoster> {
    const qb = this.rosterRepo.createQueryBuilder('r');

    if (query.serviceDate) {
      qb.andWhere('r.service_date = :serviceDate', { serviceDate: query.serviceDate });
    }
    if (query.campusId && query.campusId !== 'all') {
      qb.andWhere('r.campus_id = :campusId', { campusId: query.campusId });
    }
    if (query.teamId) {
      qb.andWhere('r.team_id = :teamId', { teamId: query.teamId });
    }
    if (query.status) {
      qb.andWhere('r.status = :status', { status: query.status });
    }

    return qb.orderBy('r.service_date', 'ASC');
  }

  private async enrichRosterItems(rosters: SundayRoster[]): Promise<RosterDetail[]> {
    if (rosters.length === 0) return [];

    const teamIds = [...new Set(rosters.map((r) => r.teamId))];
    const userIds = [...new Set(rosters.map((r) => r.userId))];

    const [teams, users] = await Promise.all([
      this.teamRepo.createQueryBuilder('t').where('t.id IN (:...teamIds)', { teamIds }).getMany(),
      this.userRepo.createQueryBuilder('u').where('u.id IN (:...userIds)', { userIds }).getMany(),
    ]);

    const teamMap = new Map(teams.map((t) => [t.id, t]));
    const userMap = new Map(users.map((u) => [u.id, u]));

    return rosters.map((roster) => {
      const u = userMap.get(roster.userId);
      return {
        roster,
        team: teamMap.get(roster.teamId) || ({} as MinistryTeam),
        volunteer: {
          id: u?.id || roster.userId,
          fullName: u?.fullName || 'Tín Hữu',
          email: u?.email || '',
          phone: u?.phone || null,
        },
      };
    });
  }

  async getRosterOverview(query: RosterQueryDto) {
    const rosters = await this.buildRosterFilterQuery(query).getMany();

    if (rosters.length === 0) {
      return {
        stats: { total: 0, confirmed: 0, pending: 0, declined: 0, confirmationRate: 0 },
        items: [],
        total: 0,
        page: 1,
        limit: query.limit ?? 20,
        totalPages: 0,
      };
    }

    let confirmedCount = 0;
    let pendingCount = 0;
    let declinedCount = 0;

    for (const roster of rosters) {
      if (roster.status === RosterStatus.CONFIRMED) confirmedCount++;
      if (roster.status === RosterStatus.PENDING) pendingCount++;
      if (roster.status === RosterStatus.DECLINED) declinedCount++;
    }

    const total = rosters.length;
    const confirmationRate = total > 0 ? Math.round((confirmedCount / total) * 100) : 0;

    const { page, limit, skip } = normalizePagination(query, 20);
    const pagedRosters = hasPaginationParams(query)
      ? rosters.slice(skip, skip + limit)
      : rosters;

    const items = await this.enrichRosterItems(pagedRosters);

    return {
      stats: {
        total,
        confirmed: confirmedCount,
        pending: pendingCount,
        declined: declinedCount,
        confirmationRate,
      },
      items,
      total,
      page,
      limit: hasPaginationParams(query) ? limit : total,
      totalPages: hasPaginationParams(query) ? Math.ceil(total / limit) : 1,
    };
  }

  async exportRosterExcel(query: RosterQueryDto): Promise<Buffer> {
    if (!this.excelService) {
      throw new BadRequestException('Excel service chưa được khởi tạo.');
    }

    const rosters = await this.buildRosterFilterQuery(query)
      .take(MAX_ROSTER_EXPORT_ROWS)
      .getMany();
    const details = await this.enrichRosterItems(rosters);

    return this.excelService.buildWorkbookBuffer({
      sheetName: 'Lich Truc Phung Vu',
      title: 'BẢNG PHÂN CÔNG LỊCH TRỰC PHỤNG VỤ CHÚA NHẬT (SAM)',
      subtitle: `Tổng số ca trực: ${details.length}`,
      columns: [
        { header: 'Ngày Lễ', key: 'serviceDate', width: 14, alignment: 'center' },
        { header: 'Buổi Lễ', key: 'serviceTitle', width: 26 },
        { header: 'Cơ Sở', key: 'campusId', width: 20 },
        { header: 'Ban Mục Vụ', key: 'teamName', width: 24 },
        { header: 'Nhân Sự', key: 'volunteerName', width: 24 },
        { header: 'Email', key: 'volunteerEmail', width: 26 },
        { header: 'SĐT', key: 'volunteerPhone', width: 16 },
        { header: 'Vị Trí / Vai Trò', key: 'roleTitle', width: 22 },
        { header: 'Trạng Thái', key: 'status', width: 14, alignment: 'center' },
        { header: 'Ghi Chú', key: 'notes', width: 28 },
      ],
      rows: details.map((d) => ({
        serviceDate: d.roster.serviceDate,
        serviceTitle: d.roster.serviceTitle,
        campusId: d.roster.campusId,
        teamName: d.team.name ?? '',
        volunteerName: d.volunteer.fullName,
        volunteerEmail: d.volunteer.email,
        volunteerPhone: d.volunteer.phone ?? '',
        roleTitle: d.roster.roleTitle,
        status: d.roster.status,
        notes: d.roster.notes ?? '',
      })),
    });
  }

  async getRosterImportTemplate(): Promise<Buffer> {
    if (!this.excelService) {
      throw new BadRequestException('Excel service chưa được khởi tạo.');
    }

    const teams = await this.teamRepo.find({ where: { isActive: true }, order: { name: 'ASC' } });

    return this.excelService.buildMultiSheetWorkbookBuffer([
      {
        sheetName: 'Roster_Template',
        title: 'MẪU IMPORT PHÂN CÔNG LỊCH TRỰC PHỤNG VỤ CHÚA NHẬT',
        subtitle: 'Điền đúng Tên Ban Mục Vụ và Email Nhân Sự đã có trong hệ thống.',
        columns: [
          { header: 'Ngày Lễ (YYYY-MM-DD) (*)', key: 'serviceDate', width: 22, alignment: 'center' },
          { header: 'Buổi Lễ', key: 'serviceTitle', width: 26 },
          { header: 'Cơ Sở (*)', key: 'campusId', width: 22 },
          { header: 'Tên Ban Mục Vụ (*)', key: 'teamName', width: 24 },
          { header: 'Email Nhân Sự (*)', key: 'volunteerEmail', width: 28 },
          { header: 'Vị Trí / Vai Trò (*)', key: 'roleTitle', width: 22 },
          { header: 'Ghi Chú', key: 'notes', width: 28 },
        ],
        rows: [
          {
            serviceDate: '2026-12-06',
            serviceTitle: 'Lễ Thờ Phượng Chúa Nhật',
            campusId: 'Dallas Main Campus',
            teamName: teams[0]?.name ?? 'Ban Thờ Phượng',
            volunteerEmail: 'admin@teacher.local',
            roleTitle: 'Hướng dẫn thờ phượng',
            notes: 'Tập dợt lúc 08:30 sáng',
          },
        ],
      },
      {
        sheetName: 'Danh_Sach_Ban_Muc_Vu',
        title: 'DANH SÁCH BAN MỤC VỤ HIỆN CÓ',
        columns: [
          { header: 'Tên Ban Mục Vụ', key: 'name', width: 30 },
          { header: 'Cơ Sở', key: 'campusId', width: 24 },
        ],
        rows: teams.map((t) => ({ name: t.name, campusId: t.campusId })),
      },
    ]);
  }

  async importRosterFromExcel(fileBuffer: Buffer): Promise<ExcelImportSummary> {
    if (!this.excelService) {
      throw new BadRequestException('Excel service chưa được khởi tạo.');
    }

    const parsedRows = await this.excelService.parseExcelBuffer(fileBuffer, {
      headerMap: {
        'Ngay Le': 'serviceDate',
        'Service Date': 'serviceDate',
        'Buoi Le': 'serviceTitle',
        'Service Title': 'serviceTitle',
        'Co So': 'campusId',
        'Campus': 'campusId',
        'Ten Ban Muc Vu': 'teamName',
        'Team Name': 'teamName',
        'Email Nhan Su': 'volunteerEmail',
        'Volunteer Email': 'volunteerEmail',
        'Vi Tri Vai Tro': 'roleTitle',
        'Role Title': 'roleTitle',
        'Ghi Chu': 'notes',
        'Notes': 'notes',
      },
      requiredKeys: ['serviceDate', 'teamName', 'volunteerEmail', 'roleTitle'],
    });

    const emails = Array.from(
      new Set(
        parsedRows
          .map((r) => r.values.volunteerEmail?.trim().toLowerCase())
          .filter((e): e is string => Boolean(e)),
      ),
    );

    const [allTeams, users] = await Promise.all([
      this.teamRepo.find({ where: { isActive: true } }),
      emails.length > 0
        ? this.userRepo.find({ where: { email: In(emails) }, select: { id: true, email: true } })
        : Promise.resolve([]),
    ]);

    const teamByName = new Map(allTeams.map((t) => [t.name.trim().toLowerCase(), t]));
    const userByEmail = new Map<string, string>();
    users.forEach((user) => {
      if (user.email) userByEmail.set(user.email.toLowerCase(), user.id);
    });

    const errors: ExcelImportError[] = [];
    const entities: SundayRoster[] = [];

    for (const row of parsedRows) {
      const serviceDate = row.values.serviceDate?.trim() ?? '';
      const teamName = row.values.teamName?.trim().toLowerCase() ?? '';
      const volunteerEmail = row.values.volunteerEmail?.trim().toLowerCase() ?? '';
      const roleTitle = row.values.roleTitle?.trim() ?? '';

      const team = teamByName.get(teamName);
      const userId = userByEmail.get(volunteerEmail);

      if (!/^\d{4}-\d{2}-\d{2}$/.test(serviceDate)) {
        errors.push({ row: row.rowNumber, message: `Ngày lễ không đúng định dạng YYYY-MM-DD: "${serviceDate}"` });
        continue;
      }
      if (!team) {
        errors.push({ row: row.rowNumber, message: `Không tìm thấy ban mục vụ: "${row.values.teamName ?? ''}"` });
        continue;
      }
      if (!userId) {
        errors.push({ row: row.rowNumber, message: `Không tìm thấy nhân sự với email: "${volunteerEmail}"` });
        continue;
      }
      if (!roleTitle) {
        errors.push({ row: row.rowNumber, message: 'Vị trí / vai trò trực không được để trống.' });
        continue;
      }

      entities.push(
        this.rosterRepo.create({
          serviceDate,
          serviceTitle: row.values.serviceTitle?.trim() || 'Lễ Thờ Phượng Chúa Nhật',
          campusId: row.values.campusId?.trim() || team.campusId,
          teamId: team.id,
          userId,
          roleTitle,
          status: RosterStatus.PENDING,
          notes: row.values.notes?.trim() || null,
        }),
      );
    }

    const saved = entities.length > 0 ? await this.rosterRepo.save(entities) : [];

    return {
      totalRows: parsedRows.length,
      importedCount: saved.length,
      skippedCount: parsedRows.length - saved.length,
      errors,
    };
  }

  async updateClearance(volunteerMemberId: string, status: BackgroundCheckStatus) {
    const member = await this.memberRepo.findOne({ where: { id: volunteerMemberId } });
    if (!member) {
      throw new NotFoundException('Không tìm thấy hồ sơ tình nguyện viên.');
    }
    member.backgroundCheckStatus = status;
    if (status === BackgroundCheckStatus.APPROVED) {
      member.backgroundCheckApprovedAt = new Date().toISOString().split('T')[0];
    }
    return this.memberRepo.save(member);
  }
}
