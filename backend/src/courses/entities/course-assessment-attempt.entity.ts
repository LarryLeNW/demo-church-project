import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { User } from '../../users/entities/user.entity.js';
import { CourseAssessment } from './course-assessment.entity.js';

@Entity({ name: 'course_assessment_attempts' })
@Index(['userId', 'assessmentId', 'attemptNumber'], { unique: true })
@Index(['userId', 'assessmentId'])
export class CourseAssessmentAttempt {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'varchar', length: 36 })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: Relation<User>;

  @Column({ name: 'assessment_id', type: 'varchar', length: 36 })
  assessmentId: string;

  @ManyToOne(() => CourseAssessment, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'assessment_id' })
  assessment: Relation<CourseAssessment>;

  @Column({ name: 'attempt_number', type: 'smallint', unsigned: true })
  attemptNumber: number;

  @Column({ name: 'assessment_version', type: 'int', unsigned: true })
  assessmentVersion: number;

  @Column({ name: 'score_percent', type: 'tinyint', unsigned: true })
  scorePercent: number;

  @Column({ type: 'boolean' })
  passed: boolean;

  @Column({ type: 'json' })
  answers: Array<{ questionId: string; selectedOptionIndex: number }>;

  @Column({ name: 'submitted_at', type: 'datetime' })
  submittedAt: Date;

  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;
}
