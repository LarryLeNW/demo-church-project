import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { EmailChallengePurpose } from '../enums/email-challenge-purpose.enum.js';

@Entity({ name: 'auth_email_challenges' })
@Index(['email', 'purpose'], { unique: true })
@Index(['expiresAt'])
export class AuthEmailChallenge {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 190 })
  email: string;

  @Column({ type: 'enum', enum: EmailChallengePurpose })
  purpose: EmailChallengePurpose;

  @Column({ name: 'code_hash', type: 'char', length: 64 })
  codeHash: string;

  @Column({ name: 'full_name', type: 'varchar', length: 120, nullable: true })
  fullName: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  phone: string | null;

  @Column({ name: 'expires_at', type: 'datetime' })
  expiresAt: Date;

  @Column({ name: 'sent_at', type: 'datetime' })
  sentAt: Date;

  @Column({ type: 'tinyint', unsigned: true, default: 0 })
  attempts: number;

  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime' })
  updatedAt: Date;
}
