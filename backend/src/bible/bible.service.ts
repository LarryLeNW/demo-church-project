import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { OptionalPaginationQueryDto } from '../common/dto/pagination-query.dto.js';
import { ExcelService } from '../common/excel/excel.service.js';
import {
  buildPaginatedResult,
  hasPaginationParams,
  normalizePagination,
  paginateArray,
  paginateQueryBuilder,
} from '../common/utils/pagination.util.js';
import { BiblePlanQueryDto } from './dto/bible-plan-query.dto.js';
import { CreateJournalDto } from './dto/create-journal.dto.js';
import { BiblePlan } from './entities/bible-plan.entity.js';
import { DevotionalJournal } from './entities/devotional-journal.entity.js';
import { DevotionalStreak } from './entities/devotional-streak.entity.js';
import { PlanDayReading } from './entities/plan-day-reading.entity.js';
import { UserPlanSubscription } from './entities/user-plan-subscription.entity.js';
import { SPIRITUAL_MILESTONES } from './enums/milestone.constants.js';

@Injectable()
export class BibleService {
  private readonly logger = new Logger(BibleService.name);

  constructor(
    @InjectRepository(BiblePlan)
    private readonly planRepo: Repository<BiblePlan>,
    @InjectRepository(PlanDayReading)
    private readonly readingRepo: Repository<PlanDayReading>,
    @InjectRepository(UserPlanSubscription)
    private readonly subRepo: Repository<UserPlanSubscription>,
    @InjectRepository(DevotionalJournal)
    private readonly journalRepo: Repository<DevotionalJournal>,
    @InjectRepository(DevotionalStreak)
    private readonly streakRepo: Repository<DevotionalStreak>,
    @Optional()
    private readonly excelService?: ExcelService,
  ) {}

  async getPlans(query: BiblePlanQueryDto) {
    const { category, search } = query;
    const qb = this.planRepo
      .createQueryBuilder('plan')
      .leftJoinAndSelect('plan.readings', 'reading')
      .where('plan.isPublished = true')
      .orderBy('plan.createdAt', 'ASC');

    if (category) {
      qb.andWhere('plan.category = :category', { category });
    }

    if (search?.trim()) {
      qb.andWhere(
        '(plan.title LIKE :search OR plan.description LIKE :search)',
        { search: `%${search.trim()}%` },
      );
    }

    if (hasPaginationParams(query)) {
      const { page, limit, skip } = normalizePagination(query, 20);
      const [items, total] = await qb.skip(skip).take(limit).getManyAndCount();
      return buildPaginatedResult(
        items.map((plan) => ({ ...plan, readingsCount: plan.readings?.length || 0 })),
        total,
        page,
        limit,
      );
    }

    const items = await qb.getMany();
    return items.map((plan) => ({
      ...plan,
      readingsCount: plan.readings?.length || 0,
    }));
  }

  async getPlanBySlug(slug: string) {
    const plan = await this.planRepo.findOne({
      where: { slug },
      relations: { readings: true },
      order: { readings: { dayNumber: 'ASC' } },
    });

    if (!plan) {
      throw new NotFoundException(`Không tìm thấy kế hoạch đọc với mã '${slug}'`);
    }

    return plan;
  }

  async subscribePlan(userId: string, planId: string) {
    const plan = await this.planRepo.findOne({ where: { id: planId } });
    if (!plan) {
      throw new NotFoundException('Không tìm thấy kế hoạch đọc Kinh Thánh.');
    }

    let sub = await this.subRepo.findOne({
      where: { userId, planId },
      relations: { plan: true },
    });

    if (sub) {
      return sub;
    }

    sub = this.subRepo.create({
      userId,
      planId,
      startDate: new Date(),
      completedDays: [],
      isCompleted: false,
      lastReadAt: null,
    });

    return this.subRepo.save(sub);
  }

  async getMySubscriptions(userId: string, pagination?: OptionalPaginationQueryDto) {
    const subs = await this.subRepo.find({
      where: { userId },
      relations: { plan: { readings: true } },
      order: { createdAt: 'DESC' },
    });

    const mapped = subs.map((sub) => {
      const completedCount = sub.completedDays?.length || 0;
      const totalDays = sub.plan?.durationDays || 1;
      const percentComplete = Math.min(
        100,
        Math.round((completedCount / totalDays) * 100),
      );

      return {
        ...sub,
        completedCount,
        percentComplete,
      };
    });

    return hasPaginationParams(pagination) ? paginateArray(mapped, pagination, 20) : mapped;
  }

  async toggleDayCompletion(
    userId: string,
    planId: string,
    dayNumber: number,
    isCompleted: boolean,
  ) {
    let sub = await this.subRepo.findOne({
      where: { userId, planId },
      relations: { plan: true },
    });

    if (!sub) {
      sub = await this.subscribePlan(userId, planId);
    }

    const completedSet = new Set<number>(sub.completedDays || []);
    if (isCompleted) {
      completedSet.add(dayNumber);
    } else {
      completedSet.delete(dayNumber);
    }

    sub.completedDays = Array.from(completedSet).sort((a, b) => a - b);
    sub.lastReadAt = new Date();
    sub.isCompleted = Boolean(sub.plan && sub.completedDays.length >= sub.plan.durationDays);

    const savedSub = await this.subRepo.save(sub);

    if (isCompleted) {
      try {
        await this.recordDevotionalActivity(userId);
      } catch (err) {
        this.logger.warn(`Không thể cập nhật streak cho user ${userId}: ${(err as Error).message}`);
      }
    }

    return savedSub;
  }

  async getMyJournals(userId: string, pagination?: OptionalPaginationQueryDto) {
    if (hasPaginationParams(pagination)) {
      const qb = this.journalRepo
        .createQueryBuilder('journal')
        .where('journal.userId = :userId', { userId })
        .orderBy('journal.createdAt', 'DESC');
      return paginateQueryBuilder(qb, pagination, 20);
    }

    return this.journalRepo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }

  async exportMyJournalsExcel(userId: string): Promise<Buffer> {
    if (!this.excelService) {
      throw new BadRequestException('Excel service chưa được khởi tạo.');
    }

    const journals = await this.journalRepo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      take: 2000,
    });

    return this.excelService.buildWorkbookBuffer({
      sheetName: 'Nhat Ky Tinh Nguyen',
      title: 'NHẬT KÝ TĨNH NGUYỆN CÁ NHÂN (SOAP DEVOTIONAL JOURNAL)',
      subtitle: `Tổng số bài ghi chép: ${journals.length}`,
      columns: [
        { header: 'Ngày Ghi', key: 'createdAt', width: 14, alignment: 'center' },
        { header: 'Phân Đoạn Kinh Thánh', key: 'passage', width: 24 },
        { header: 'Tiêu Đề', key: 'title', width: 28 },
        { header: 'Lời Chúa Cảm Động (Rhema)', key: 'rhemaWord', width: 34 },
        { header: 'Quan Sát (Observation)', key: 'observation', width: 34 },
        { header: 'Áp Dụng (Application)', key: 'application', width: 34 },
        { header: 'Cầu Nguyện (Prayer)', key: 'prayer', width: 34 },
      ],
      rows: journals.map((j) => ({
        createdAt: j.createdAt ? j.createdAt.toISOString().slice(0, 10) : '',
        passage: j.passage,
        title: j.title,
        rhemaWord: j.rhemaWord,
        observation: j.observation,
        application: j.application,
        prayer: j.prayer,
      })),
    });
  }

  async getJournalById(userId: string, id: string) {
    const journal = await this.journalRepo.findOne({ where: { id, userId } });
    if (!journal) {
      throw new NotFoundException('Không tìm thấy nhật ký tĩnh nguyện.');
    }
    return journal;
  }

  async createJournal(userId: string, dto: CreateJournalDto) {
    const journal = this.journalRepo.create({
      userId,
      planId: dto.planId || null,
      dayNumber: dto.dayNumber || null,
      passage: dto.passage.trim(),
      title: dto.title.trim(),
      rhemaWord: dto.rhemaWord.trim(),
      observation: dto.observation.trim(),
      application: dto.application.trim(),
      prayer: dto.prayer.trim(),
      isPrivate: dto.isPrivate ?? true,
    });

    const savedJournal = await this.journalRepo.save(journal);

    try {
      await this.recordDevotionalActivity(userId);
    } catch (err) {
      this.logger.warn(`Không thể cập nhật streak khi viết journal cho user ${userId}: ${(err as Error).message}`);
    }

    return savedJournal;
  }

  async deleteJournal(userId: string, id: string) {
    const journal = await this.getJournalById(userId, id);
    await this.journalRepo.remove(journal);
    return { success: true };
  }

  async recordDevotionalActivity(userId: string, inputDateStr?: string) {
    const todayStr = inputDateStr || new Date().toISOString().slice(0, 10);

    let streak = await this.streakRepo.findOne({ where: { userId } });

    if (!streak) {
      const unlocked: string[] = [];
      for (const m of SPIRITUAL_MILESTONES) {
        if (1 >= m.requiredDays) {
          unlocked.push(m.id);
        }
      }

      streak = this.streakRepo.create({
        userId,
        currentStreak: 1,
        longestStreak: 1,
        lastActiveDate: todayStr,
        unlockedMilestones: unlocked,
      });

      return this.streakRepo.save(streak);
    }

    if (streak.lastActiveDate === todayStr) {
      this.evaluateMilestones(streak);
      return this.streakRepo.save(streak);
    }

    const lastDate = new Date(`${streak.lastActiveDate}T00:00:00Z`);
    const currentDate = new Date(`${todayStr}T00:00:00Z`);
    const diffTime = currentDate.getTime() - lastDate.getTime();
    const diffDays = Math.round(diffTime / (1000 * 3600 * 24));

    if (diffDays === 1) {
      streak.currentStreak += 1;
      streak.longestStreak = Math.max(streak.longestStreak, streak.currentStreak);
    } else if (diffDays > 1) {
      streak.currentStreak = 1;
    }

    streak.lastActiveDate = todayStr;
    this.evaluateMilestones(streak);

    return this.streakRepo.save(streak);
  }

  private evaluateMilestones(streak: DevotionalStreak) {
    const unlockedSet = new Set<string>(streak.unlockedMilestones || []);
    for (const milestone of SPIRITUAL_MILESTONES) {
      if (streak.currentStreak >= milestone.requiredDays || streak.longestStreak >= milestone.requiredDays) {
        unlockedSet.add(milestone.id);
      }
    }
    streak.unlockedMilestones = Array.from(unlockedSet);
  }

  async getMyStreak(userId: string) {
    const todayStr = new Date().toISOString().slice(0, 10);
    const streak = await this.streakRepo.findOne({ where: { userId } });

    if (!streak) {
      return {
        currentStreak: 0,
        longestStreak: 0,
        lastActiveDate: null,
        isActiveToday: false,
        unlockedMilestones: [],
        allMilestones: SPIRITUAL_MILESTONES.map((m) => ({
          ...m,
          isUnlocked: false,
        })),
      };
    }

    const lastDate = new Date(`${streak.lastActiveDate}T00:00:00Z`);
    const currentDate = new Date(`${todayStr}T00:00:00Z`);
    const diffTime = currentDate.getTime() - lastDate.getTime();
    const diffDays = Math.round(diffTime / (1000 * 3600 * 24));

    const isActiveToday = streak.lastActiveDate === todayStr;
    const effectiveStreak = diffDays > 1 && !isActiveToday ? 0 : streak.currentStreak;

    return {
      id: streak.id,
      userId: streak.userId,
      currentStreak: effectiveStreak,
      longestStreak: streak.longestStreak,
      lastActiveDate: streak.lastActiveDate,
      isActiveToday,
      unlockedMilestones: streak.unlockedMilestones || [],
      allMilestones: SPIRITUAL_MILESTONES.map((m) => ({
        ...m,
        isUnlocked: streak.unlockedMilestones?.includes(m.id) || false,
      })),
    };
  }
}
