import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryColumn, type Relation } from 'typeorm';
import { User } from '../../users/entities/user.entity.js';

@Entity('analytics_daily_user_activity')
export class DailyUserActivity {
  // The date leads the primary index so reports can scan a bounded date range.
  @PrimaryColumn('date')
  day: string;

  @PrimaryColumn('varchar', { name: 'user_id', length: 36 })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: Relation<User>;

  @Column('int', { name: 'active_seconds', unsigned: true })
  activeSeconds: number;

  @Column('int', { name: 'last_bucket', unsigned: true })
  lastBucket: number;

  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;

  @Column('datetime', { name: 'last_seen_at' })
  lastSeenAt: Date;
}
