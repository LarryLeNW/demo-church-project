import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import bcrypt from 'bcrypt';
import { In, Repository, type SelectQueryBuilder } from 'typeorm';
import { Role } from '../common/enums/role.enum.js';
import { ExcelService } from '../common/excel/excel.service.js';
import type { ExcelImportError, ExcelImportSummary } from '../common/excel/excel.types.js';
import { paginateQueryBuilder } from '../common/utils/pagination.util.js';
import { UpdateProfileDto } from './dto/update-user.dto.js';
import { UserQueryDto } from './dto/user-query.dto.js';
import { User } from './entities/user.entity.js';

const USER_IMPORT_PASSWORD_ROUNDS = 10;
const MAX_USER_EXPORT_ROWS = 10000;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @Optional()
    private readonly excelService?: ExcelService,
  ) {}

  async create(data: {
    email: string | null;
    username?: string | null;
    passwordHash: string | null;
    fullName: string;
    phone?: string | null;
    role?: Role;
    googleId?: string | null;
    authProvider?: string;
    avatarUrl?: string | null;
    campusId?: string | null;
  }): Promise<User> {
    const user = this.userRepository.create({
      email: data.email?.toLowerCase().trim() || null,
      username: data.username?.toLowerCase().trim() || null,
      passwordHash: data.passwordHash,
      fullName: data.fullName.trim(),
      phone: data.phone?.trim() ?? null,
      role: data.role ?? Role.Member,
      googleId: data.googleId ?? null,
      authProvider: data.authProvider ?? 'local',
      avatarUrl: data.avatarUrl ?? null,
      campusId: data.campusId ?? null,
    });
    return this.userRepository.save(user);
  }

  async existsByEmail(email: string): Promise<boolean> {
    const count = await this.userRepository.count({
      where: { email: email.toLowerCase().trim() },
    });
    return count > 0;
  }

  async existsByUsername(username: string): Promise<boolean> {
    const count = await this.userRepository.count({
      where: { username: username.toLowerCase().trim() },
    });
    return count > 0;
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { email: email.toLowerCase().trim() },
    });
  }

  async findByGoogleIdOrEmail(googleId: string, email: string): Promise<User | null> {
    return this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.googleId = :googleId OR LOWER(user.email) = :email', {
        googleId,
        email: email.toLowerCase().trim(),
      })
      .getOne();
  }

  async linkGoogleAccount(
    id: string,
    data: { googleId: string; avatarUrl?: string | null; hasLocalPassword: boolean; currentAvatarUrl: string | null },
  ): Promise<void> {
    await this.userRepository.update(id, {
      googleId: data.googleId,
      authProvider: data.hasLocalPassword ? 'hybrid' : 'google',
      ...(data.avatarUrl && !data.currentAvatarUrl ? { avatarUrl: data.avatarUrl } : {}),
    });
  }

  async findByEmailWithSecrets(email: string): Promise<User | null> {
    return this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .addSelect('user.refreshTokenHash')
      .where('LOWER(user.email) = :email', { email: email.toLowerCase().trim() })
      .getOne();
  }

  async findByUsernameWithSecrets(username: string): Promise<User | null> {
    return this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .addSelect('user.refreshTokenHash')
      .where('LOWER(user.username) = :username', { username: username.toLowerCase().trim() })
      .getOne();
  }

  async findById(id: string): Promise<User> {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException('Không tìm thấy người dùng');
    }
    return user;
  }

  async findByIdWithSecrets(id: string): Promise<User | null> {
    return this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .addSelect('user.refreshTokenHash')
      .where('user.id = :id', { id })
      .getOne();
  }

  async updateRefreshTokenHash(id: string, hash: string | null): Promise<void> {
    await this.userRepository.update(id, { refreshTokenHash: hash });
  }

  async updatePassword(id: string, passwordHash: string): Promise<void> {
    await this.userRepository.update(id, {
      passwordHash,
      refreshTokenHash: null, // Đổi mật khẩu hủy toàn bộ phiên refresh token cũ
    });
  }

  async updateRole(id: string, role: Role): Promise<User> {
    const user = await this.findById(id);
    user.role = role;
    return this.userRepository.save(user);
  }

  async updateStatus(id: string, isActive: boolean): Promise<User> {
    const user = await this.findById(id);
    user.isActive = isActive;
    return this.userRepository.save(user);
  }

  async updateProfile(id: string, dto: UpdateProfileDto): Promise<User> {
    const user = await this.findById(id);
    if (dto.fullName) user.fullName = dto.fullName.trim();
    if (dto.phone !== undefined) user.phone = dto.phone?.trim() ?? null;
    if (dto.avatarUrl !== undefined) user.avatarUrl = dto.avatarUrl;
    return this.userRepository.save(user);
  }

  async markLogin(id: string): Promise<void> {
    await this.userRepository.update(id, { lastLoginAt: new Date() });
  }

  private buildFilterQuery(query: UserQueryDto): SelectQueryBuilder<User> {
    const qb = this.userRepository.createQueryBuilder('user');

    if (query.role) {
      qb.andWhere('user.role = :role', { role: query.role });
    }

    if (query.campusId && query.campusId !== 'all') {
      qb.andWhere('user.campusId = :campusId', { campusId: query.campusId });
    }

    if (query.isActive !== undefined) {
      qb.andWhere('user.isActive = :isActive', { isActive: query.isActive });
    }

    if (query.search?.trim()) {
      const term = `%${query.search.trim()}%`;
      qb.andWhere(
        '(user.fullName LIKE :search OR user.email LIKE :search OR user.phone LIKE :search)',
        { search: term },
      );
    }

    return qb.orderBy('user.createdAt', 'DESC');
  }

  async findAll(query: UserQueryDto) {
    return paginateQueryBuilder(this.buildFilterQuery(query), query, 20);
  }

  async exportUsersExcel(query: UserQueryDto): Promise<Buffer> {
    if (!this.excelService) {
      throw new BadRequestException('Excel service chưa được khởi tạo.');
    }

    const users = await this.buildFilterQuery(query).take(MAX_USER_EXPORT_ROWS).getMany();

    return this.excelService.buildWorkbookBuffer({
      sheetName: 'Tin Huu & Nhan Su',
      title: 'DANH SÁCH TÍN HỮU & NHÂN SỰ HỘI THÁNH (SAM)',
      subtitle: `Xuất ngày ${new Date().toLocaleDateString('vi-VN')} • Tổng số: ${users.length} tài khoản`,
      columns: [
        { header: 'Họ và Tên', key: 'fullName', width: 28 },
        { header: 'Email', key: 'email', width: 30 },
        { header: 'Số Điện Thoại', key: 'phone', width: 18 },
        { header: 'Vai Trò', key: 'role', width: 14, alignment: 'center' },
        { header: 'Cơ Sở (Campus)', key: 'campusId', width: 22 },
        { header: 'Nhà Cung Cấp', key: 'authProvider', width: 14, alignment: 'center' },
        { header: 'Trạng Thái', key: 'statusLabel', width: 16, alignment: 'center' },
        { header: 'Đăng Nhập Cuối', key: 'lastLoginAt', width: 18, alignment: 'center' },
        { header: 'Ngày Tạo', key: 'createdAt', width: 18, alignment: 'center' },
      ],
      rows: users.map((u) => ({
        fullName: u.fullName,
        email: u.email,
        phone: u.phone ?? '',
        role: u.role,
        campusId: u.campusId ?? 'Dallas Main Campus',
        authProvider: u.authProvider,
        statusLabel: u.isActive ? 'Đang hoạt động' : 'Đã khóa',
        lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString().slice(0, 10) : '',
        createdAt: u.createdAt ? u.createdAt.toISOString().slice(0, 10) : '',
      })),
    });
  }

  async getImportTemplate(): Promise<Buffer> {
    if (!this.excelService) {
      throw new BadRequestException('Excel service chưa được khởi tạo.');
    }

    return this.excelService.buildMultiSheetWorkbookBuffer([
      {
        sheetName: 'Users_Template',
        title: 'MẪU IMPORT DANH SÁCH TÍN HỮU & NHÂN SỰ',
        subtitle: 'Các cột (*) là bắt buộc. Nếu để trống Mật Khẩu, hệ thống dùng mật khẩu mặc định WelcomeSAM@2026.',
        columns: [
          { header: 'Họ và Tên (*)', key: 'fullName', width: 28 },
          { header: 'Email (*)', key: 'email', width: 30 },
          { header: 'Số Điện Thoại', key: 'phone', width: 18 },
          { header: 'Vai Trò (user|admin)', key: 'role', width: 20, alignment: 'center' },
          { header: 'Cơ Sở (Campus)', key: 'campusId', width: 24 },
          { header: 'Mật Khẩu Tạm', key: 'password', width: 20 },
        ],
        rows: [
          {
            fullName: 'Nguyễn Văn Ân',
            email: 'an.nguyen@example.com',
            phone: '(214) 555-0188',
            role: 'user',
            campusId: 'Dallas Main Campus',
            password: '',
          },
          {
            fullName: 'Mục Sư Trần Bình',
            email: 'binh.tran@example.com',
            phone: '(469) 555-0199',
            role: 'admin',
            campusId: 'Houston Campus',
            password: 'ChangeMe@2026',
          },
        ],
      },
      {
        sheetName: 'Huong_Dan',
        title: 'HƯỚNG DẪN CỘT DỮ LIỆU',
        columns: [
          { header: 'Tên Cột', key: 'field', width: 24 },
          { header: 'Bắt Buộc', key: 'required', width: 14, alignment: 'center' },
          { header: 'Giá Trị Hợp Lệ / Ghi Chú', key: 'note', width: 55 },
        ],
        rows: [
          { field: 'Họ và Tên (*)', required: 'Có', note: 'Tối thiểu 2 ký tự' },
          { field: 'Email (*)', required: 'Có', note: 'Email duy nhất, tự động chuyển chữ thường' },
          { field: 'Vai Trò', required: 'Không', note: 'admin hoặc user (mặc định: user)' },
          { field: 'Mật Khẩu Tạm', required: 'Không', note: 'Mặc định: WelcomeSAM@2026 nếu để trống' },
        ],
      },
    ]);
  }

  async importUsersFromExcel(fileBuffer: Buffer): Promise<ExcelImportSummary> {
    if (!this.excelService) {
      throw new BadRequestException('Excel service chưa được khởi tạo.');
    }

    const parsedRows = await this.excelService.parseExcelBuffer(fileBuffer, {
      headerMap: {
        'Ho va Ten': 'fullName',
        'Full Name': 'fullName',
        'Email': 'email',
        'So Dien Thoai': 'phone',
        'Phone': 'phone',
        'Vai Tro': 'role',
        'Role': 'role',
        'Co So': 'campusId',
        'Campus': 'campusId',
        'Mat Khau Tam': 'password',
        'Password': 'password',
      },
      requiredKeys: ['fullName', 'email'],
    });

    const errors: ExcelImportError[] = [];
    const seenEmails = new Set<string>();
    const candidateRows: Array<{
      rowNumber: number;
      fullName: string;
      email: string;
      phone: string | null;
      role: Role;
      campusId: string | null;
      password: string;
    }> = [];

    for (const row of parsedRows) {
      const fullName = row.values.fullName?.trim() ?? '';
      const email = (row.values.email ?? '').trim().toLowerCase();
      const rawRole = (row.values.role ?? '').trim().toLowerCase();

      if (fullName.length < 2) {
        errors.push({ row: row.rowNumber, message: 'Họ và tên phải có ít nhất 2 ký tự.' });
        continue;
      }
      if (!EMAIL_REGEX.test(email)) {
        errors.push({ row: row.rowNumber, message: `Email không hợp lệ: "${row.values.email ?? ''}"` });
        continue;
      }
      if (seenEmails.has(email)) {
        errors.push({ row: row.rowNumber, message: `Email bị trùng lặp ngay trong file Excel: ${email}` });
        continue;
      }

      const role = rawRole === Role.Admin ? Role.Admin : Role.User;
      seenEmails.add(email);
      candidateRows.push({
        rowNumber: row.rowNumber,
        fullName,
        email,
        phone: row.values.phone?.trim() || null,
        role,
        campusId: row.values.campusId?.trim() || null,
        password: row.values.password?.trim() || 'WelcomeSAM@2026',
      });
    }

    if (candidateRows.length === 0) {
      return {
        totalRows: parsedRows.length,
        importedCount: 0,
        skippedCount: parsedRows.length,
        errors,
      };
    }

    const existingUsers = await this.userRepository.find({
      where: { email: In(candidateRows.map((r) => r.email)) },
      select: { email: true },
    });
    const existingEmailSet = new Set(existingUsers.map((u) => u.email?.toLowerCase()).filter((email): email is string => Boolean(email)));

    const defaultPasswordHash = await bcrypt.hash('WelcomeSAM@2026', USER_IMPORT_PASSWORD_ROUNDS);
    const entitiesToInsert: User[] = [];

    for (const row of candidateRows) {
      if (existingEmailSet.has(row.email)) {
        errors.push({ row: row.rowNumber, message: `Email đã tồn tại trong hệ thống: ${row.email}` });
        continue;
      }

      const passwordHash =
        row.password === 'WelcomeSAM@2026'
          ? defaultPasswordHash
          : await bcrypt.hash(row.password, USER_IMPORT_PASSWORD_ROUNDS);

      entitiesToInsert.push(
        this.userRepository.create({
          email: row.email,
          fullName: row.fullName,
          phone: row.phone,
          role: row.role,
          campusId: row.campusId,
          passwordHash,
          authProvider: 'local',
          isActive: true,
        }),
      );
    }

    const saved = entitiesToInsert.length > 0 ? await this.userRepository.save(entitiesToInsert) : [];

    return {
      totalRows: parsedRows.length,
      importedCount: saved.length,
      skippedCount: parsedRows.length - saved.length,
      errors,
    };
  }
}
