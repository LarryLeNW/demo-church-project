import { Exclude } from 'class-transformer';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Role } from '../../common/enums/role.enum.js';

@Entity({ name: 'users' })
@Index('uq_users_username', ['username'], { unique: true })
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 190, nullable: true })
  email: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  username: string | null;

  /** bcrypt hash; nullable đối với tài khoản chỉ đăng nhập bằng Google OAuth. */
  @Exclude()
  @Column({
    name: 'password_hash',
    type: 'varchar',
    length: 255,
    nullable: true,
    select: false,
  })
  passwordHash: string | null;

  /** Google Subject ID (`sub`) duy nhất dùng để liên kết đăng nhập Google OAuth. */
  @Index({ unique: true })
  @Column({ name: 'google_id', type: 'varchar', length: 190, nullable: true })
  googleId: string | null;

  /** Nhà cung cấp xác thực: 'local' | 'google' | 'hybrid'. */
  @Column({ name: 'auth_provider', type: 'varchar', length: 30, default: 'local' })
  authProvider: string;

  @Column({ name: 'full_name', type: 'varchar', length: 120 })
  fullName: string;

  @Index()
  @Column({ type: 'varchar', length: 20, nullable: true })
  phone: string | null;

  @Index()
  @Column({ type: 'varchar', length: 50, default: Role.User })
  role: Role;

  @Column({ name: 'avatar_url', type: 'varchar', length: 500, nullable: true })
  avatarUrl: string | null;

  @Index()
  @Column({ name: 'campus_id', type: 'varchar', length: 100, nullable: true })
  campusId: string | null;

  @Index()
  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  /** SHA-256 digest của refresh token mới nhất hỗ trợ xoay vòng (rotating refresh token). */
  @Exclude()
  @Column({
    name: 'refresh_token_hash',
    type: 'varchar',
    length: 255,
    nullable: true,
    select: false,
  })
  refreshTokenHash: string | null;

  @Column({ name: 'last_login_at', type: 'datetime', nullable: true })
  lastLoginAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime' })
  updatedAt: Date;
}
