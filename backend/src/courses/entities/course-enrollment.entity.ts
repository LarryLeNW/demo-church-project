import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  type Relation,
} from 'typeorm';
import { User } from '../../users/entities/user.entity.js';
import { CourseEnrollmentStatus } from '../enums/course.enums.js';
import { Course } from './course.entity.js';

@Entity({ name: 'course_enrollments' })
@Index(['userId', 'courseId'], { unique: true })
export class CourseEnrollment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'varchar', length: 36 })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: Relation<User>;

  @Column({ name: 'course_id', type: 'varchar', length: 36 })
  courseId: string;

  @ManyToOne(() => Course, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'course_id' })
  course: Relation<Course>;

  @Column({ type: 'enum', enum: CourseEnrollmentStatus, default: CourseEnrollmentStatus.InProgress })
  status: CourseEnrollmentStatus;

  @Column({ name: 'last_lesson_id', type: 'varchar', length: 36, nullable: true })
  lastLessonId: string | null;

  @Column({ name: 'started_at', type: 'datetime' })
  startedAt: Date;

  @Column({ name: 'last_accessed_at', type: 'datetime' })
  lastAccessedAt: Date;

  @Column({ name: 'completed_at', type: 'datetime', nullable: true })
  completedAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime' })
  updatedAt: Date;
}
