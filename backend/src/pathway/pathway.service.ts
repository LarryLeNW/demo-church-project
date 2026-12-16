import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role } from '../common/enums/role.enum.js';
import { ExcelService } from '../common/excel/excel.service.js';
import {
  buildPaginatedResult,
  hasPaginationParams,
  normalizePagination,
} from '../common/utils/pagination.util.js';
import { User } from '../users/entities/user.entity.js';
import { PathwayQueryDto } from './dto/pathway-query.dto.js';
import { UpdateMyProfileDto } from './dto/update-my-profile.dto.js';
import { VerifyMilestoneDto } from './dto/verify-milestone.dto.js';
import { SpiritualProfile } from './entities/spiritual-profile.entity.js';
import {
  BaptismStatus,
  MilestoneHistoryRecord,
  STAGE_DETAILS,
  SpiritualStage,
} from './enums/pathway.enums.js';

export interface UserSpiritualSummary {
  profile: SpiritualProfile;
  user: {
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
    role: Role;
    avatarUrl: string | null;
    campusId: string | null;
  };
  stageMeta: (typeof STAGE_DETAILS)[SpiritualStage];
}

const MAX_PATHWAY_EXPORT_ROWS = 5000;

@Injectable()
export class PathwayService {
  constructor(
    @InjectRepository(SpiritualProfile)
    private readonly profileRepo: Repository<SpiritualProfile>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @Optional()
    private readonly excelService?: ExcelService,
  ) {}

  async getOrCreateProfile(user: {
    id: string;
    role?: Role | string;
    fullName?: string;
    campusId?: string | null;
  }): Promise<SpiritualProfile> {
    let profile = await this.profileRepo.findOne({
      where: { userId: user.id },
    });

    if (!profile) {
      const isLeader =
        user.role === Role.SeniorPastor ||
        user.role === Role.Admin ||
        user.role === Role.MinistryLeader;

      const initialStage = isLeader
        ? SpiritualStage.MINISTRY_LEADER
        : SpiritualStage.NEW_BELIEVER;

      const initialMilestones: MilestoneHistoryRecord[] = [
        {
          stage: initialStage,
          title: STAGE_DETAILS[initialStage].titleVi,
          achievedAt: new Date().toISOString(),
          notes: isLeader ? 'Khởi tạo vai trò lãnh đạo mục vụ' : 'Bắt đầu hành trình môn đồ hóa',
          verifiedBy: 'Hội Thánh',
        },
      ];

      profile = this.profileRepo.create({
        userId: user.id,
        currentStage: initialStage,
        baptismStatus: isLeader ? BaptismStatus.BAPTIZED : BaptismStatus.NOT_STARTED,
        communionEligible: isLeader,
        campusId: user.campusId || 'Dallas Main Campus',
        milestoneHistory: initialMilestones,
      });

      profile = await this.profileRepo.save(profile);
    }

    return profile;
  }

  async getMyProfileWithMeta(user: {
    id: string;
    role?: Role | string;
    fullName?: string;
    campusId?: string | null;
  }) {
    const profile = await this.getOrCreateProfile(user);
    const stageMeta = STAGE_DETAILS[profile.currentStage];
    return {
      profile,
      stageMeta,
      allStages: STAGE_DETAILS,
    };
  }

  async updateMyProfile(
    userId: string,
    dto: UpdateMyProfileDto,
  ): Promise<SpiritualProfile> {
    const profile = await this.getOrCreateProfile({ id: userId });

    if (dto.salvationDate !== undefined) {
      profile.salvationDate = dto.salvationDate;
    }
    if (dto.salvationTestimony !== undefined) {
      profile.salvationTestimony = dto.salvationTestimony;
    }
    if (dto.mentorName !== undefined) {
      profile.mentorName = dto.mentorName;
    }
    if (dto.campusId !== undefined) {
      profile.campusId = dto.campusId;
    }

    if (dto.enrollInBaptismClass) {
      if (
        profile.currentStage === SpiritualStage.SEEKER ||
        profile.currentStage === SpiritualStage.NEW_BELIEVER
      ) {
        profile.currentStage = SpiritualStage.BAPTISM_CANDIDATE;
      }
      profile.baptismStatus = BaptismStatus.ENROLLED_CLASS;

      const history = profile.milestoneHistory || [];
      const alreadyHasCandidate = history.some(
        (h) => h.stage === SpiritualStage.BAPTISM_CANDIDATE,
      );
      if (!alreadyHasCandidate) {
        history.push({
          stage: SpiritualStage.BAPTISM_CANDIDATE,
          title: STAGE_DETAILS[SpiritualStage.BAPTISM_CANDIDATE].titleVi,
          achievedAt: new Date().toISOString(),
          notes: 'Đăng ký tham gia lớp giáo lý Báp-têm',
          verifiedBy: 'Tín hữu đăng ký',
        });
        profile.milestoneHistory = history;
      }
    }

    return this.profileRepo.save(profile);
  }

  /**
   * Thống kê tổng quan hành trình môn đồ hóa bằng SQL aggregation.
   */
  async adminGetOverview(campusId?: string) {
    const qb = this.profileRepo
      .createQueryBuilder('p')
      .select('COUNT(p.id)', 'total')
      .addSelect(`SUM(CASE WHEN p.current_stage = :seeker THEN 1 ELSE 0 END)`, 'seekerCount')
      .addSelect(`SUM(CASE WHEN p.current_stage = :newBeliever THEN 1 ELSE 0 END)`, 'newBelieverCount')
      .addSelect(`SUM(CASE WHEN p.current_stage = :candidate THEN 1 ELSE 0 END)`, 'baptismCandidateCount')
      .addSelect(`SUM(CASE WHEN p.current_stage = :baptized THEN 1 ELSE 0 END)`, 'baptizedCount')
      .addSelect(`SUM(CASE WHEN p.current_stage = :disciple THEN 1 ELSE 0 END)`, 'discipleCount')
      .addSelect(`SUM(CASE WHEN p.current_stage = :leader THEN 1 ELSE 0 END)`, 'ministryLeaderCount')
      .addSelect(`SUM(CASE WHEN p.communion_eligible = true THEN 1 ELSE 0 END)`, 'communionEligibleCount')
      .addSelect(`SUM(CASE WHEN p.baptism_status = :enrolled THEN 1 ELSE 0 END)`, 'inBaptismClassCount')
      .addSelect(`SUM(CASE WHEN p.baptism_status = :completedClass THEN 1 ELSE 0 END)`, 'readyForBaptismCount')
      .setParameters({
        seeker: SpiritualStage.SEEKER,
        newBeliever: SpiritualStage.NEW_BELIEVER,
        candidate: SpiritualStage.BAPTISM_CANDIDATE,
        baptized: SpiritualStage.BAPTIZED,
        disciple: SpiritualStage.DISCIPLE,
        leader: SpiritualStage.MINISTRY_LEADER,
        enrolled: BaptismStatus.ENROLLED_CLASS,
        completedClass: BaptismStatus.COMPLETED_CLASS,
      });

    if (campusId && campusId !== 'all') {
      qb.andWhere('p.campus_id = :campusId', { campusId });
    }

    const row = await qb.getRawOne<Record<string, string | null>>();

    return {
      total: Number(row?.total) || 0,
      seekerCount: Number(row?.seekerCount) || 0,
      newBelieverCount: Number(row?.newBelieverCount) || 0,
      baptismCandidateCount: Number(row?.baptismCandidateCount) || 0,
      baptizedCount: Number(row?.baptizedCount) || 0,
      discipleCount: Number(row?.discipleCount) || 0,
      ministryLeaderCount: Number(row?.ministryLeaderCount) || 0,
      communionEligibleCount: Number(row?.communionEligibleCount) || 0,
      inBaptismClassCount: Number(row?.inBaptismClassCount) || 0,
      readyForBaptismCount: Number(row?.readyForBaptismCount) || 0,
    };
  }

  private buildCandidatesQuery(query: PathwayQueryDto) {
    const qb = this.profileRepo
      .createQueryBuilder('p')
      .innerJoinAndMapOne('p.userRef', User, 'u', 'u.id = p.user_id');

    if (query.stage) {
      qb.andWhere('p.current_stage = :stage', { stage: query.stage });
    }
    if (query.baptismStatus) {
      qb.andWhere('p.baptism_status = :baptismStatus', {
        baptismStatus: query.baptismStatus,
      });
    }
    if (query.campusId && query.campusId !== 'all') {
      qb.andWhere('p.campus_id = :campusId', { campusId: query.campusId });
    }
    if (query.search?.trim()) {
      const term = `%${query.search.trim()}%`;
      qb.andWhere(
        '(u.full_name LIKE :search OR u.email LIKE :search OR u.phone LIKE :search)',
        { search: term },
      );
    }

    return qb.orderBy('p.updated_at', 'DESC');
  }

  private mapProfilesToSummaries(
    profiles: Array<SpiritualProfile & { userRef?: User }>,
  ): UserSpiritualSummary[] {
    return profiles
      .filter((p): p is SpiritualProfile & { userRef: User } => Boolean(p.userRef))
      .map((profile) => {
        const user = profile.userRef;
        return {
          profile,
          user: {
            id: user.id,
            fullName: user.fullName,
            email: user.email ?? '',
            phone: user.phone,
            role: user.role,
            avatarUrl: user.avatarUrl,
            campusId: user.campusId,
          },
          stageMeta: STAGE_DETAILS[profile.currentStage],
        };
      });
  }

  async adminGetCandidates(query: PathwayQueryDto) {
    const qb = this.buildCandidatesQuery(query);

    if (hasPaginationParams(query)) {
      const { page, limit, skip } = normalizePagination(query, 20);
      const [profiles, total] = await qb.skip(skip).take(limit).getManyAndCount();
      const summaries = this.mapProfilesToSummaries(
        profiles as Array<SpiritualProfile & { userRef?: User }>,
      );
      return buildPaginatedResult(summaries, total, page, limit);
    }

    const profiles = await qb.getMany();
    return this.mapProfilesToSummaries(
      profiles as Array<SpiritualProfile & { userRef?: User }>,
    );
  }

  async exportCandidatesExcel(query: PathwayQueryDto): Promise<Buffer> {
    if (!this.excelService) {
      throw new BadRequestException('Excel service chưa được khởi tạo.');
    }

    const profiles = await this.buildCandidatesQuery(query)
      .take(MAX_PATHWAY_EXPORT_ROWS)
      .getMany();
    const summaries = this.mapProfilesToSummaries(
      profiles as Array<SpiritualProfile & { userRef?: User }>,
    );

    return this.excelService.buildWorkbookBuffer({
      sheetName: 'Lo Trinh Mon Do Hoa',
      title: 'DANH SÁCH HÀNH TRÌNH MÔN ĐỒ HÓA & BÁP-TÊM (SAM)',
      subtitle: `Tổng số: ${summaries.length} hồ sơ`,
      columns: [
        { header: 'Họ và Tên', key: 'fullName', width: 26 },
        { header: 'Email', key: 'email', width: 28 },
        { header: 'SĐT', key: 'phone', width: 16 },
        { header: 'Cơ Sở', key: 'campusId', width: 20 },
        { header: 'Giai Đoạn Hiện Tại', key: 'stageLabel', width: 28 },
        { header: 'Trạng Thái Báp-têm', key: 'baptismStatus', width: 18, alignment: 'center' },
        { header: 'Ngày Báp-têm', key: 'baptismDate', width: 14, alignment: 'center' },
        { header: 'Dự Tiệc Thánh', key: 'communionLabel', width: 16, alignment: 'center' },
        { header: 'Người Hướng Dẫn', key: 'mentorName', width: 22 },
      ],
      rows: summaries.map((s) => ({
        fullName: s.user.fullName,
        email: s.user.email,
        phone: s.user.phone ?? '',
        campusId: s.profile.campusId ?? s.user.campusId ?? '',
        stageLabel: s.stageMeta.titleVi,
        baptismStatus: s.profile.baptismStatus,
        baptismDate: s.profile.baptismDate ?? '',
        communionLabel: s.profile.communionEligible ? 'Đủ điều kiện' : 'Chưa',
        mentorName: s.profile.mentorName ?? '',
      })),
    });
  }

  async adminVerifyMilestone(
    targetUserId: string,
    dto: VerifyMilestoneDto,
    verifiedByName: string,
  ): Promise<SpiritualProfile> {
    const profile = await this.profileRepo.findOne({
      where: { userId: targetUserId },
    });
    if (!profile) {
      throw new NotFoundException('Không tìm thấy hồ sơ thuộc linh của tín hữu này.');
    }

    profile.currentStage = dto.stage;

    if (dto.baptismStatus !== undefined) {
      profile.baptismStatus = dto.baptismStatus;
    }
    if (dto.baptismClassCompletedAt !== undefined) {
      profile.baptismClassCompletedAt = dto.baptismClassCompletedAt;
    }
    if (dto.baptismDate !== undefined) {
      profile.baptismDate = dto.baptismDate;
    }
    if (dto.baptizedBy !== undefined) {
      profile.baptizedBy = dto.baptizedBy;
    }
    if (dto.communionEligible !== undefined) {
      profile.communionEligible = dto.communionEligible;
    } else if (
      dto.stage === SpiritualStage.BAPTIZED ||
      dto.stage === SpiritualStage.DISCIPLE ||
      dto.stage === SpiritualStage.MINISTRY_LEADER
    ) {
      profile.communionEligible = true;
    }

    if (dto.mentorName !== undefined) {
      profile.mentorName = dto.mentorName;
    }
    if (dto.pastoralNotes !== undefined) {
      profile.pastoralNotes = dto.pastoralNotes;
    }

    const history = profile.milestoneHistory || [];
    history.push({
      stage: dto.stage,
      title: STAGE_DETAILS[dto.stage].titleVi,
      achievedAt: new Date().toISOString(),
      notes: dto.pastoralNotes || `Xác nhận đạt cột mốc ${STAGE_DETAILS[dto.stage].titleVi}`,
      verifiedBy: verifiedByName,
    });
    profile.milestoneHistory = history;

    return this.profileRepo.save(profile);
  }
}
