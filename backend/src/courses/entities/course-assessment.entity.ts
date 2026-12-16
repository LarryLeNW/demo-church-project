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
import { CourseAssessmentScope } from '../enums/course.enums.js';
import { Course } from './course.entity.js';
import { Lesson } from './lesson.entity.js';

export interface CourseAssessmentQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctOptionIndex: number;
  explanation: string | null;
}

export interface PublicCourseAssessmentQuestion {
  id: string;
  prompt: string;
  options: string[];
}

@Entity({ name: 'course_assessments' })
@Index(['courseId', 'scopeKey'], { unique: true })
export class CourseAssessment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'course_id', type: 'varchar', length: 36 })
  courseId: string;

  @ManyToOne(() => Course, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'course_id' })
  course: Relation<Course>;

  @Column({ name: 'lesson_id', type: 'varchar', length: 36, nullable: true })
  lessonId: string | null;

  @ManyToOne(() => Lesson, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'lesson_id' })
  lesson: Relation<Lesson> | null;

  @Column({ type: 'enum', enum: CourseAssessmentScope })
  scope: CourseAssessmentScope;

  @Column({ name: 'scope_key', type: 'varchar', length: 50 })
  scopeKey: string;

  @Column({ type: 'varchar', length: 200 })
  title: string;

  @Column({ name: 'passing_score', type: 'tinyint', unsigned: true, default: 70 })
  passingScore: number;

  @Column({ name: 'max_attempts', type: 'smallint', unsigned: true, nullable: true })
  maxAttempts: number | null;

  @Column({ name: 'is_published', type: 'boolean', default: true })
  isPublished: boolean;

  @Column({ type: 'int', unsigned: true, default: 1 })
  version: number;

  @Column({ type: 'json' })
  questions: CourseAssessmentQuestion[];

  @Column({ name: 'created_by', type: 'varchar', length: 36 })
  createdBy: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'created_by' })
  creator: Relation<User>;

  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime' })
  updatedAt: Date;
}
