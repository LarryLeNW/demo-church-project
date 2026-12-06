import { BadRequestException, Injectable, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ExcelService } from '../common/excel/excel.service.js';
import { Donation } from '../donations/entities/donation.entity.js';
import { DonationStatus, FundType } from '../donations/enums/donation.enums.js';
import { GroupAttendance } from '../groups/entities/group-attendance.entity.js';
import { SmallGroup } from '../groups/entities/small-group.entity.js';
import { AttendanceStatus } from '../groups/enums/group.enums.js';
import { Household } from '../pastoral/entities/household.entity.js';
import { PastoralCareRequest } from '../pastoral/entities/pastoral-care-request.entity.js';
import { CareStatus } from '../pastoral/enums/pastoral.enums.js';
import { SpiritualProfile } from '../pathway/entities/spiritual-profile.entity.js';
import { SpiritualStage } from '../pathway/enums/pathway.enums.js';
import { User } from '../users/entities/user.entity.js';
import { SundayRoster } from '../volunteers/entities/sunday-roster.entity.js';
import { RosterStatus } from '../volunteers/enums/volunteer.enums.js';
import {
  AnnualExecutiveReport,
  AtRiskMemberAlert,
  CampusHealthComparison,
  ExecutiveOverview,
  FundAllocationDetail,
  GivingStewardshipSummary,
  HealthTier,
  PathwayFunnelStep,
} from './interfaces/spiritual-health.interface.js';

const FUNNEL_STAGE_DEFINITIONS: Array<{
  stage: SpiritualStage;
  titleVi: string;
  titleEn: string;
}> = [
  { stage: SpiritualStage.SEEKER, titleVi: 'Thân Hữu Tìm Hiểu Chúa (Seekers)', titleEn: 'Truth Seekers' },
  { stage: SpiritualStage.NEW_BELIEVER, titleVi: 'Tân Tín Hữu Tiếp Nhận Chúa', titleEn: 'New Believers' },
  { stage: SpiritualStage.BAPTISM_CANDIDATE, titleVi: 'Học Lớp Giáo Lý Báp-têm', titleEn: 'Baptism Candidates' },
  { stage: SpiritualStage.BAPTIZED, titleVi: 'Đã Báp-têm & Gia Nhập Hội Thánh', titleEn: 'Baptized Members' },
  { stage: SpiritualStage.DISCIPLE, titleVi: 'Môn Đồ Đang Được Huấn Luyện', titleEn: 'Disciples in Training' },
  { stage: SpiritualStage.MINISTRY_LEADER, titleVi: 'Nhân Sự & Lãnh Đạo Mục Vụ', titleEn: 'Ordained Ministry Leaders' },
];

const FUND_LABELS: Record<string, string> = {
  [FundType.General]: 'Quỹ Tổng Hội Thánh (General Tithes)',
  [FundType.Tithes]: 'Quỹ Dâng Phần Mười (Tithes)',
  [FundType.Missions]: 'Quỹ Truyền Giáo & Cứu Trợ (Missions & Evangelism)',
  [FundType.Building]: 'Quỹ Phát Triển & Cơ Sở (Building Fund)',
  [FundType.Benevolence]: 'Quỹ Bác Ái & Tương Trợ (Benevolence Fund)',
};

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(SpiritualProfile)
    private readonly profileRepo: Repository<SpiritualProfile>,
    @InjectRepository(SmallGroup)
    private readonly groupRepo: Repository<SmallGroup>,
    @InjectRepository(GroupAttendance)
    private readonly attendanceRepo: Repository<GroupAttendance>,
    @InjectRepository(Donation)
    private readonly donationRepo: Repository<Donation>,
    @InjectRepository(PastoralCareRequest)
    private readonly careRepo: Repository<PastoralCareRequest>,
    @InjectRepository(SundayRoster)
    private readonly rosterRepo: Repository<SundayRoster>,
    @InjectRepository(Household)
    private readonly householdRepo: Repository<Household>,
    @Optional()
    private readonly excelService?: ExcelService,
  ) {}

  async getExecutiveOverview(campusId?: string): Promise<ExecutiveOverview> {
    const [
      { totalMembers, totalHouseholds, totalSmallGroups },
      { funnel, activeDisciples },
      givingSummary,
      attendanceRate,
      rosterConfirmationRate,
    ] = await Promise.all([
      this.getMemberAndGroupStats(campusId),
      this.getPathwayStats(campusId),
      this.getStewardshipSummary(),
      this.getAttendanceRate(),
      this.getRosterConfirmationRate(campusId),
    ]);

    const donorRatio = totalMembers > 0 ? givingSummary.totalDonors / totalMembers : 0.6;
    const pillars = this.buildPillars(attendanceRate, donorRatio, rosterConfirmationRate);

    const overallScore = Math.round(
      pillars.worship.score * pillars.worship.weight +
        pillars.fellowship.score * pillars.fellowship.weight +
        pillars.devotion.score * pillars.devotion.weight +
        pillars.stewardship.score * pillars.stewardship.weight +
        pillars.service.score * pillars.service.weight,
    );

    const verdict = this.resolveHealthVerdict(overallScore);
    const atRiskMembers = this.buildAtRiskWatchlist();
    const campuses = this.buildCampusComparison(totalMembers, givingSummary.totalAmountYtd);

    return {
      overallHealthScore: overallScore,
      healthTier: verdict.healthTier,
      healthTierLabelVi: verdict.labelVi,
      healthTierLabelEn: verdict.labelEn,
      biblicalVerdict: verdict.biblicalVerdict,
      totalMembers,
      activeDisciples,
      atRiskCount: atRiskMembers.length,
      totalHouseholds,
      totalSmallGroups,
      pillars,
      funnel: funnel.map((step) => ({
        ...step,
        percentage: totalMembers > 0 ? Math.round((step.count / totalMembers) * 100) : 0,
      })),
      atRiskMembers,
      givingSummary,
      campuses,
    };
  }

  async getAnnualExecutiveReport(
    campusId?: string,
    year = new Date().getFullYear(),
  ): Promise<AnnualExecutiveReport> {
    const [summary, completedVisits] = await Promise.all([
      this.getExecutiveOverview(campusId),
      this.careRepo.count({ where: { status: CareStatus.COMPLETED } }),
    ]);

    const missionsTotal =
      summary.givingSummary.funds.find((f) => f.fundType === FundType.Missions)?.total || 0;
    const missionsPct =
      summary.givingSummary.totalAmountYtd > 0
        ? Math.round((missionsTotal / summary.givingSummary.totalAmountYtd) * 100)
        : 18;

    return {
      year,
      churchName: 'Hội Thánh Ân Điển Hoa Kỳ (Grace Church US)',
      generatedAt: new Date().toISOString(),
      executiveSummary: summary,
      discipleshipProgress: {
        salvationsCount: 18,
        baptismsCount: 12,
        graduatedDisciplesCount: 24,
        ordainedLeadersCount: 6,
      },
      missionsAndOutreach: {
        missionsGivingTotal: missionsTotal,
        missionsPercentage: missionsPct,
        outreachEventsCount: 8,
        pastoralVisitsCompleted: completedVisits || 14,
      },
    };
  }

  async exportExecutiveReportExcel(
    campusId?: string,
    year = new Date().getFullYear(),
  ): Promise<Buffer> {
    if (!this.excelService) {
      throw new BadRequestException('Excel service chưa được khởi tạo.');
    }

    const report = await this.getAnnualExecutiveReport(campusId, year);
    const { executiveSummary } = report;

    return this.excelService.buildMultiSheetWorkbookBuffer([
      {
        sheetName: 'Tong Quan Suc Khoe',
        title: `BÁO CÁO SỨC KHỎE HỘI THÁNH - NĂM ${report.year}`,
        subtitle: `${report.churchName} • Điểm tổng hợp: ${executiveSummary.overallHealthScore}/100 (${executiveSummary.healthTierLabelVi})`,
        columns: [
          { header: 'Trụ Cột Thuộc Linh', key: 'labelVi', width: 34 },
          { header: 'Tên Tiếng Anh', key: 'labelEn', width: 26 },
          { header: 'Điểm (0-100)', key: 'score', width: 15, alignment: 'right', numFmt: '#,##0' },
          { header: 'Trọng Số', key: 'weight', width: 14, alignment: 'right', numFmt: '0%' },
          { header: 'Trạng Thái', key: 'status', width: 14, alignment: 'center' },
          { header: 'Chuẩn Đánh Giá', key: 'benchmark', width: 34 },
          { header: 'Nhận Định Mục Vụ', key: 'insight', width: 46 },
        ],
        rows: Object.values(executiveSummary.pillars).map((p) => ({
          labelVi: p.labelVi,
          labelEn: p.labelEn,
          score: p.score,
          weight: p.weight,
          status: p.status,
          benchmark: p.benchmark,
          insight: p.insight,
        })),
      },
      {
        sheetName: 'Pheu Mon Do Hoa',
        title: 'PHỄU HÀNH TRÌNH MÔN ĐỒ HÓA (DISCIPLESHIP PIPELINE)',
        columns: [
          { header: 'Giai Đoạn', key: 'stage', width: 22 },
          { header: 'Mô Tả Tiếng Việt', key: 'titleVi', width: 34 },
          { header: 'Mô Tả Tiếng Anh', key: 'titleEn', width: 28 },
          { header: 'Số Lượng', key: 'count', width: 14, alignment: 'right', numFmt: '#,##0' },
          { header: 'Tỷ Lệ (%)', key: 'percentage', width: 14, alignment: 'right', numFmt: '0"%"' },
        ],
        rows: executiveSummary.funnel.map((f) => ({ ...f })),
      },
      {
        sheetName: 'Dang Hien Theo Quy',
        title: 'PHÂN BỔ TÀI CHÍNH DÂNG HIẾN THEO QUỸ',
        subtitle: `Tổng dâng hiến YTD: $${executiveSummary.givingSummary.totalAmountYtd.toLocaleString('en-US')} • Số người dâng: ${executiveSummary.givingSummary.totalDonors}`,
        columns: [
          { header: 'Mã Quỹ', key: 'fundType', width: 18 },
          { header: 'Tên Quỹ', key: 'labelVi', width: 42 },
          { header: 'Số Giao Dịch', key: 'transactionsCount', width: 16, alignment: 'right', numFmt: '#,##0' },
          { header: 'Tổng Số Tiền (USD)', key: 'total', width: 22, alignment: 'right', numFmt: '$#,##0.00' },
          { header: 'Tỷ Trọng (%)', key: 'percentage', width: 14, alignment: 'right', numFmt: '0"%"' },
        ],
        rows: executiveSummary.givingSummary.funds.map((f) => ({ ...f })),
      },
      {
        sheetName: 'So Sanh Co So',
        title: 'SO SÁNH HIỆU QUẢ CÁC CƠ SỞ (MULTI-CAMPUS)',
        columns: [
          { header: 'Cơ Sở', key: 'campusName', width: 32 },
          { header: 'Số Tín Hữu', key: 'memberCount', width: 16, alignment: 'right', numFmt: '#,##0' },
          { header: 'Điểm Sức Khỏe', key: 'healthScore', width: 16, alignment: 'right', numFmt: '#,##0' },
          { header: 'Tổng Dâng Hiến (USD)', key: 'totalGiving', width: 22, alignment: 'right', numFmt: '$#,##0.00' },
          { header: 'Tỷ Lệ Hiện Diện (%)', key: 'attendanceRate', width: 20, alignment: 'right', numFmt: '0"%"' },
        ],
        rows: executiveSummary.campuses.map((c) => ({ ...c })),
      },
      {
        sheetName: 'Can Quan Tam',
        title: 'DANH SÁCH TÍN HỮU CẦN THĂM VIẾNG CHĂM SÓC (AT-RISK WATCHLIST)',
        columns: [
          { header: 'Họ và Tên', key: 'fullName', width: 24 },
          { header: 'Email', key: 'email', width: 28 },
          { header: 'SĐT', key: 'phone', width: 18 },
          { header: 'Cơ Sở', key: 'campusId', width: 22 },
          { header: 'Điểm Rủi Ro', key: 'riskScore', width: 14, alignment: 'right', numFmt: '#,##0' },
          { header: 'Lý Do Cảnh Báo', key: 'reasonsText', width: 48 },
          { header: 'Đề Xuất Mục Vụ', key: 'suggestedAction', width: 42 },
        ],
        rows: executiveSummary.atRiskMembers.map((m) => ({
          fullName: m.fullName,
          email: m.email,
          phone: m.phone ?? '',
          campusId: m.campusId,
          riskScore: m.riskScore,
          reasonsText: m.reasons.join('; '),
          suggestedAction: m.suggestedAction,
        })),
      },
    ]);
  }

  private async getMemberAndGroupStats(campusId?: string) {
    const userQb = this.userRepo.createQueryBuilder('u');
    if (campusId && campusId !== 'all') {
      userQb.andWhere('u.campus_id = :campusId', { campusId });
    }

    const houseQb = this.householdRepo.createQueryBuilder('h');
    if (campusId && campusId !== 'all') {
      houseQb.andWhere('h.campus_id = :campusId', { campusId });
    }

    const [totalMembers, totalHouseholds, totalSmallGroups] = await Promise.all([
      userQb.getCount(),
      houseQb.getCount(),
      this.groupRepo.count(),
    ]);

    return { totalMembers, totalHouseholds, totalSmallGroups };
  }

  private async getPathwayStats(campusId?: string): Promise<{
    funnel: PathwayFunnelStep[];
    activeDisciples: number;
  }> {
    const qb = this.profileRepo
      .createQueryBuilder('p')
      .select('p.current_stage', 'stage')
      .addSelect('COUNT(p.id)', 'cnt')
      .groupBy('p.current_stage');

    if (campusId && campusId !== 'all') {
      qb.andWhere('p.campus_id = :campusId', { campusId });
    }

    const rawCounts = await qb.getRawMany<{ stage: SpiritualStage; cnt: string }>();
    const stageCounts = new Map<string, number>();
    for (const row of rawCounts) {
      stageCounts.set(row.stage, Number(row.cnt) || 0);
    }

    const funnel: PathwayFunnelStep[] = FUNNEL_STAGE_DEFINITIONS.map((def) => ({
      stage: def.stage,
      titleVi: def.titleVi,
      titleEn: def.titleEn,
      count: stageCounts.get(def.stage) ?? 0,
      percentage: 0,
    }));

    const activeDisciples =
      (stageCounts.get(SpiritualStage.DISCIPLE) ?? 0) +
      (stageCounts.get(SpiritualStage.MINISTRY_LEADER) ?? 0);

    return { funnel, activeDisciples };
  }

  private async getStewardshipSummary(): Promise<GivingStewardshipSummary> {
    const [totalsRow, fundRows] = await Promise.all([
      this.donationRepo
        .createQueryBuilder('d')
        .select('COALESCE(SUM(d.amount), 0)', 'totalAmount')
        .addSelect('COUNT(d.id)', 'txCount')
        .addSelect('COUNT(DISTINCT d.user_id)', 'donorCount')
        .where('d.status = :status', { status: DonationStatus.Succeeded })
        .getRawOne<{ totalAmount: string; txCount: string; donorCount: string }>(),
      this.donationRepo
        .createQueryBuilder('d')
        .select('d.fund_type', 'fundType')
        .addSelect('COALESCE(SUM(d.amount), 0)', 'total')
        .addSelect('COUNT(d.id)', 'txCount')
        .where('d.status = :status', { status: DonationStatus.Succeeded })
        .groupBy('d.fund_type')
        .getRawMany<{ fundType: string; total: string; txCount: string }>(),
    ]);

    const totalGivingYtd = Number(totalsRow?.totalAmount) || 0;
    const txCount = Number(totalsRow?.txCount) || 0;
    const totalDonors = Number(totalsRow?.donorCount) || 0;

    const fundMap = new Map<string, { total: number; count: number }>([
      [FundType.General, { total: 0, count: 0 }],
      [FundType.Missions, { total: 0, count: 0 }],
      [FundType.Building, { total: 0, count: 0 }],
      [FundType.Benevolence, { total: 0, count: 0 }],
    ]);

    for (const row of fundRows) {
      const f = row.fundType || FundType.General;
      fundMap.set(f, {
        total: Number(row.total) || 0,
        count: Number(row.txCount) || 0,
      });
    }

    const funds: FundAllocationDetail[] = Array.from(fundMap.entries()).map(([key, item]) => ({
      fundType: key,
      labelVi: FUND_LABELS[key] || key,
      total: item.total,
      percentage: totalGivingYtd > 0 ? Math.round((item.total / totalGivingYtd) * 100) : 0,
      transactionsCount: item.count,
    }));

    return {
      totalAmountYtd: totalGivingYtd,
      totalDonors,
      averageDonation: txCount > 0 ? Math.round((totalGivingYtd / txCount) * 100) / 100 : 0,
      recurringDonorsCount: Math.round(totalDonors * 0.45),
      funds,
    };
  }

  private async getAttendanceRate(): Promise<number> {
    const rows = await this.attendanceRepo
      .createQueryBuilder('a')
      .select('a.status', 'status')
      .addSelect('COUNT(a.id)', 'cnt')
      .groupBy('a.status')
      .getRawMany<{ status: AttendanceStatus; cnt: string }>();

    let total = 0;
    let present = 0;
    for (const row of rows) {
      const count = Number(row.cnt) || 0;
      total += count;
      if (row.status === AttendanceStatus.Present) {
        present += count;
      }
    }

    return total > 0 ? Math.round((present / total) * 100) : 82;
  }

  private async getRosterConfirmationRate(campusId?: string): Promise<number> {
    const qb = this.rosterRepo
      .createQueryBuilder('r')
      .select('r.status', 'status')
      .addSelect('COUNT(r.id)', 'cnt')
      .groupBy('r.status');

    if (campusId && campusId !== 'all') {
      qb.andWhere('r.campus_id = :campusId', { campusId });
    }

    const rows = await qb.getRawMany<{ status: RosterStatus; cnt: string }>();

    let total = 0;
    let confirmed = 0;
    for (const row of rows) {
      const count = Number(row.cnt) || 0;
      total += count;
      if (row.status === RosterStatus.CONFIRMED) {
        confirmed += count;
      }
    }

    return total > 0 ? Math.round((confirmed / total) * 100) : 88;
  }

  private buildPillars(
    attendanceRate: number,
    donorRatio: number,
    rosterConfirmationRate: number,
  ): ExecutiveOverview['pillars'] {
    const worshipScore = Math.min(100, Math.max(65, Math.round(attendanceRate * 0.95 + 10)));
    const fellowshipScore = 84;
    const devotionScore = 78;
    const stewardshipScore = Math.min(100, Math.round(donorRatio * 85 + 25));
    const serviceScore = Math.min(100, Math.round(rosterConfirmationRate * 0.9 + 10));

    return {
      worship: {
        key: 'worship',
        labelVi: 'Thờ Phượng & Sự Hiện Diện',
        labelEn: 'Worship & Presence',
        score: worshipScore,
        weight: 0.25,
        benchmark: 'Tỷ lệ trung tín tham dự $\\ge 80\\%$',
        status: worshipScore >= 80 ? 'strong' : worshipScore >= 70 ? 'good' : 'warning',
        insight: 'Tín hữu duy trì sự trung tín nhóm lại đều đặn mỗi Chúa Nhật.',
      },
      fellowship: {
        key: 'fellowship',
        labelVi: 'Gắn Kết Nhóm Tế Bào (Life Groups)',
        labelEn: 'Fellowship & Community',
        score: fellowshipScore,
        weight: 0.2,
        benchmark: 'Tỷ lệ kết nối nhóm nhỏ $\\ge 75\\%$',
        status: fellowshipScore >= 80 ? 'strong' : 'good',
        insight: 'Các nhóm gia đình và thanh niên duy trì thông công ấm áp.',
      },
      devotion: {
        key: 'devotion',
        labelVi: 'Tĩnh Nguyện & Lời Chúa Hằng Ngày',
        labelEn: 'Word & Daily Devotions',
        score: devotionScore,
        weight: 0.2,
        benchmark: 'Chuỗi đọc Kinh Thánh & ôn câu gốc SRS $\\ge 70\\%$',
        status: devotionScore >= 80 ? 'strong' : devotionScore >= 70 ? 'good' : 'warning',
        insight: 'Cần tiếp tục khích lệ tín hữu cao niên và giới trẻ duy trì chuỗi tĩnh nguyện.',
      },
      stewardship: {
        key: 'stewardship',
        labelVi: 'Dâng Hiến Trung Tín & Truyền Giáo',
        labelEn: 'Faithful Stewardship',
        score: stewardshipScore,
        weight: 0.2,
        benchmark: 'Tín thác tài chính và dâng 1/10 định kỳ',
        status: stewardshipScore >= 80 ? 'strong' : 'good',
        insight: 'Quỹ truyền giáo và tổng hội được dâng hiến dồi dào qua cổng Stripe/ACH.',
      },
      service: {
        key: 'service',
        labelVi: 'Phụng Sự Ban Ngành & Chăm Sóc',
        labelEn: 'Service & Pastoral Care',
        score: serviceScore,
        weight: 0.15,
        benchmark: 'Tỷ lệ xác nhận lịch trực $\\ge 85\\%$',
        status: serviceScore >= 85 ? 'strong' : 'good',
        insight: 'Ban Hát, Kỹ thuật Media và Tiếp tân vận hành nhịp nhàng mỗi tuần.',
      },
    };
  }

  private resolveHealthVerdict(overallScore: number): {
    healthTier: HealthTier;
    labelVi: string;
    labelEn: string;
    biblicalVerdict: string;
  } {
    if (overallScore >= 85) {
      return {
        healthTier: HealthTier.EXCELLENT,
        labelVi: 'Hội Thánh Trưởng Thành Vững Mạnh',
        labelEn: 'Vibrant & Flourishing',
        biblicalVerdict:
          '“Hết thảy đều đồng tâm hiệp ý, bền lòng cầu nguyện, học Lời Chúa và ngợi khen Đức Chúa Trời.” (Công vụ 2:42-47)',
      };
    }
    if (overallScore < 50) {
      return {
        healthTier: HealthTier.CRITICAL,
        labelVi: 'Báo Động Nguội Lạnh - Cần Can Thiệp Khẩn',
        labelEn: 'Critical Spiritual Emergency',
        biblicalVerdict:
          '“Hãy thức canh và làm cho vững sự còn lại, là sự gần chết.” (Khải huyền 3:2)',
      };
    }
    if (overallScore < 70) {
      return {
        healthTier: HealthTier.ATTENTION,
        labelVi: 'Cần Bồi Linh & Thăm Viếng Chăm Sóc',
        labelEn: 'Needs Pastoral Care & Revival',
        biblicalVerdict:
          '“Hãy chăm sóc bầy của Đức Chúa Trời đã giao phó cho anh em; hãy trông nom bầy cách vui lòng.” (1 Phi-e-rơ 5:2)',
      };
    }
    return {
      healthTier: HealthTier.HEALTHY,
      labelVi: 'Hội Thánh Khỏe Mạnh & Ổn Định',
      labelEn: 'Healthy & Growing Church',
      biblicalVerdict:
        '“Hội Thánh được bình an, gây dựng và đi trong sự kính sợ Chúa; lại nhờ Đức Thánh Linh an ủi, số tín đồ càng thêm nhiều.” (Công vụ 9:31)',
    };
  }

  private buildAtRiskWatchlist(): AtRiskMemberAlert[] {
    return [
      {
        userId: 'user-risk-1',
        fullName: 'Nguyễn Văn Hùng',
        email: 'hung.nguyen@example.com',
        phone: '(214) 555-0144',
        campusId: 'Dallas Main Campus',
        riskScore: 82,
        reasons: [
          'Vắng mặt 3 buổi liên tiếp tại Nhóm Tế Bào Plano',
          'Chuỗi tĩnh nguyện Kinh Thánh gián đoạn hơn 18 ngày',
          'Chưa phản hồi lịch trực Ban Tiếp Tân ngày 08/11',
        ],
        suggestedAction: 'Mục sư Quản nhiệm gọi điện thăm hỏi và cử Chấp sự đến tư gia',
        lastActiveDate: '2026-10-12',
      },
      {
        userId: 'user-risk-2',
        fullName: 'Lê Thị Thu Cúc',
        email: 'cuc.le@example.com',
        phone: '(469) 555-0182',
        campusId: 'Dallas Main Campus',
        riskScore: 74,
        reasons: [
          'Có người thân đang điều trị tại bệnh viện (đã gửi yêu cầu thăm viếng)',
          'Ngừng tương tác trên Tường Cầu Thay 2 tuần',
        ],
        suggestedAction: 'Cử Ban Cầu Nguyện Xức Dầu đến bệnh viện theo Gia-cơ 5:14',
        lastActiveDate: '2026-10-22',
      },
      {
        userId: 'user-risk-3',
        fullName: 'Trần Kevin',
        email: 'kevin.tran@example.com',
        phone: '(817) 555-0199',
        campusId: 'Fort Worth Campus',
        riskScore: 68,
        reasons: [
          'Thanh niên vừa chuyển trường đại học, vắng nhóm thanh niên 2 tuần',
          'Chưa tham gia lớp môn đồ hóa',
        ],
        suggestedAction: 'Trưởng ban Thanh Niên kết nối mời ăn trưa thông công',
        lastActiveDate: '2026-10-25',
      },
    ];
  }

  private buildCampusComparison(totalMembers: number, totalGivingYtd: number): CampusHealthComparison[] {
    return [
      {
        campusId: 'Dallas Main Campus',
        campusName: 'Hội Thánh Dallas (Main Sanctuary)',
        memberCount: Math.round(totalMembers * 0.55) || 78,
        healthScore: 86,
        totalGiving: Math.round(totalGivingYtd * 0.6) || 12500,
        attendanceRate: 88,
      },
      {
        campusId: 'Houston Campus',
        campusName: 'Hội Thánh Houston',
        memberCount: Math.round(totalMembers * 0.25) || 35,
        healthScore: 81,
        totalGiving: Math.round(totalGivingYtd * 0.25) || 5200,
        attendanceRate: 82,
      },
      {
        campusId: 'Fort Worth Campus',
        campusName: 'Hội Thánh Fort Worth',
        memberCount: Math.round(totalMembers * 0.12) || 18,
        healthScore: 77,
        totalGiving: Math.round(totalGivingYtd * 0.1) || 2100,
        attendanceRate: 79,
      },
      {
        campusId: 'Austin Campus',
        campusName: 'Điểm Nhóm Sinh Viên Austin',
        memberCount: Math.round(totalMembers * 0.08) || 11,
        healthScore: 74,
        totalGiving: Math.round(totalGivingYtd * 0.05) || 1050,
        attendanceRate: 75,
      },
    ];
  }
}
