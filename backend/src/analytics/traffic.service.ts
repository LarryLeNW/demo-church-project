import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { type RecordPageViewDto, type TrafficQueryDto } from './dto/traffic.dto.js';
import { DailyUserActivity } from './entities/daily-user-activity.entity.js';
import { PageView } from './entities/page-view.entity.js';

const ACTIVITY_BUCKET_SECONDS = 15;
const USER_PAGE_SIZE = 10;

@Injectable()
export class TrafficService {
  constructor(
    @InjectRepository(PageView) private readonly pageViews: Repository<PageView>,
    @InjectRepository(DailyUserActivity) private readonly activity: Repository<DailyUserActivity>,
  ) {}

  async recordPageView(view: RecordPageViewDto) {
    await this.pageViews.createQueryBuilder()
      .insert()
      .values({ ...view, createdAt: new Date() })
      .orIgnore()
      .execute();
  }

  async recordActivity(userId: string) {
    const now = new Date();
    const bucket = Math.floor(now.getTime() / (ACTIVITY_BUCKET_SECONDS * 1_000));

    // Count a server time window once per account, even across tabs or devices.
    // MySQL evaluates update assignments in order, so update last_bucket last.
    await this.activity.query(
      `INSERT INTO analytics_daily_user_activity
         (day, user_id, active_seconds, last_seen_at, last_bucket)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         active_seconds = active_seconds + IF(? > last_bucket, ?, 0),
         last_seen_at = GREATEST(last_seen_at, ?),
         last_bucket = GREATEST(last_bucket, ?)`,
      [
        now.toISOString().slice(0, 10), userId, ACTIVITY_BUCKET_SECONDS, now, bucket,
        bucket, ACTIVITY_BUCKET_SECONDS, now, bucket,
      ],
    );
  }

  async report({ days, page }: TrafficQueryDto) {
    const start = new Date();
    start.setUTCHours(0, 0, 0, 0);
    start.setUTCDate(start.getUTCDate() - days + 1);
    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + days);
    const startDay = start.toISOString().slice(0, 10);
    const endDay = end.toISOString().slice(0, 10);

    const views = this.pageViews.createQueryBuilder('view')
      .where('view.createdAt >= :start AND view.createdAt < :end', { start, end });
    const activity = this.activity.createQueryBuilder('activity')
      .where('activity.day >= :startDay AND activity.day < :endDay', { startDay, endDay });

    const [trafficTotals, activityTotals, viewsByDay, activityByDay, topPages, users] = await Promise.all([
      views.clone()
        .select('COUNT(*)', 'pageViews')
        .addSelect('COUNT(DISTINCT view.sessionId)', 'sessions')
        .getRawOne<{ pageViews: string; sessions: string }>(),
      activity.clone()
        .select('COUNT(DISTINCT activity.userId)', 'activeUsers')
        .addSelect('SUM(activity.activeSeconds)', 'activeSeconds')
        .getRawOne<{ activeUsers: string; activeSeconds: string | null }>(),
      views.clone()
        .select("DATE_FORMAT(view.createdAt, '%Y-%m-%d')", 'day')
        .addSelect('COUNT(*)', 'count')
        .groupBy('day')
        .getRawMany<{ day: string; count: string }>(),
      activity.clone()
        .select("DATE_FORMAT(activity.day, '%Y-%m-%d')", 'day')
        .addSelect('SUM(activity.activeSeconds)', 'seconds')
        .groupBy('activity.day')
        .getRawMany<{ day: string; seconds: string }>(),
      views.clone()
        .select('view.path', 'path')
        .addSelect('COUNT(*)', 'count')
        .groupBy('view.path')
        .orderBy('COUNT(*)', 'DESC')
        .addOrderBy('view.path', 'ASC')
        .getRawMany<{ path: string; count: string }>(),
      activity.clone()
        .innerJoin('activity.user', 'account')
        .select('activity.userId', 'userId')
        .addSelect('account.fullName', 'fullName')
        .addSelect('SUM(activity.activeSeconds)', 'activeSeconds')
        .addSelect('MAX(activity.lastSeenAt)', 'lastSeenAt')
        .groupBy('activity.userId')
        .addGroupBy('account.fullName')
        .orderBy('MAX(activity.lastSeenAt)', 'DESC')
        .addOrderBy('activity.userId', 'ASC')
        .limit(USER_PAGE_SIZE)
        .offset((page - 1) * USER_PAGE_SIZE)
        .getRawMany<{ userId: string; fullName: string; activeSeconds: string; lastSeenAt: Date }>(),
    ]);

    const viewCounts = new Map(viewsByDay.map(({ day, count }) => [day, Number(count)]));
    const activeTime = new Map(activityByDay.map(({ day, seconds }) => [day, Number(seconds)]));
    const daily = Array.from({ length: days }, (_, index) => {
      const date = new Date(start);
      date.setUTCDate(start.getUTCDate() + index);
      const day = date.toISOString().slice(0, 10);
      return { day, pageViews: viewCounts.get(day) ?? 0, activeSeconds: activeTime.get(day) ?? 0 };
    });
    const activeUsers = Number(activityTotals?.activeUsers ?? 0);

    return {
      pageViews: Number(trafficTotals?.pageViews ?? 0),
      sessions: Number(trafficTotals?.sessions ?? 0),
      activeUsers,
      activeSeconds: Number(activityTotals?.activeSeconds ?? 0),
      daily,
      topPages: topPages.map(({ path, count }) => ({ path, pageViews: Number(count) })),
      users: {
        items: users.map((user) => ({ ...user, activeSeconds: Number(user.activeSeconds) })),
        total: activeUsers,
        page,
        limit: USER_PAGE_SIZE,
        totalPages: Math.max(1, Math.ceil(activeUsers / USER_PAGE_SIZE)),
      },
    };
  }
}
