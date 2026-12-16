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
import { Course } from './course.entity.js';

@Entity({ name: 'course_certificates' })
@Index(['userId', 'courseId'], { unique: true })
export class CourseCertificate {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'verification_code', type: 'varchar', length: 36, unique: true })
  verificationCode: string;

  @Column({ name: 'certificate_number', type: 'varchar', length: 32, unique: true })
  certificateNumber: string;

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

  @Column({ name: 'student_name', type: 'varchar', length: 120 })
  studentName: string;

  @Column({ name: 'course_title', type: 'varchar', length: 200 })
  courseTitle: string;

  @Column({ name: 'instructor_name', type: 'varchar', length: 150 })
  instructorName: string;

  @Column({ name: 'issued_at', type: 'datetime' })
  issuedAt: Date;

  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;
}
