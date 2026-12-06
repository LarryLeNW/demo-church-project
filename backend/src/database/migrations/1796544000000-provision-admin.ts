import bcrypt from 'bcrypt';
import { isEmail } from 'class-validator';
import { randomUUID } from 'node:crypto';
import type { MigrationInterface, QueryRunner } from 'typeorm';
import { Role } from '../../common/enums/role.enum.js';

export class ProvisionAdmin1796544000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;
    const fullName = process.env.ADMIN_NAME?.trim() || 'Admin SAM';

    if (!email || !isEmail(email) || email.length > 190 || !password || Buffer.byteLength(password) > 72) {
      throw new Error('Cần cấu hình ADMIN_EMAIL hợp lệ và ADMIN_PASSWORD có tối đa 72 byte.');
    }
    if (fullName.length > 120) {
      throw new Error('ADMIN_NAME có tối đa 120 ký tự.');
    }

    const [existing]: Array<{ role: string; is_active: number }> = await queryRunner.query(
      'SELECT role, is_active FROM users WHERE email = ?',
      [email],
    );
    if (existing) {
      if (existing.role !== Role.Admin || !existing.is_active) {
        throw new Error('ADMIN_EMAIL đã thuộc về một tài khoản không có quyền Admin đang hoạt động.');
      }
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    await queryRunner.query(
      'INSERT INTO users (id, email, password_hash, full_name, role) VALUES (?, ?, ?, ?, ?)',
      [randomUUID(), email, passwordHash, fullName, Role.Admin],
    );
  }

  async down(): Promise<void> {
    throw new Error('Hãy quản lý tài khoản đã cấp qua trang Người dùng để giữ lịch sử hoạt động.');
  }
}
