import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Role } from '../common/enums/role.enum.js';
import { ExcelService } from '../common/excel/excel.service.js';
import { User } from './entities/user.entity.js';
import { UsersService } from './users.service.js';

describe('UsersService', () => {
  let usersService: UsersService;
  let repo: {
    create: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
    findOne: ReturnType<typeof vi.fn>;
    find: ReturnType<typeof vi.fn>;
    count: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    createQueryBuilder: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    repo = {
      create: vi.fn((dto) => dto),
      save: vi.fn((user) =>
        Array.isArray(user)
          ? Promise.resolve(user.map((u, idx) => ({ id: `uuid-${idx + 1}`, ...u })))
          : Promise.resolve({ id: 'uuid-123', ...user }),
      ),
      findOne: vi.fn(),
      find: vi.fn().mockResolvedValue([]),
      count: vi.fn(),
      update: vi.fn(),
      createQueryBuilder: vi.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        ExcelService,
        { provide: getRepositoryToken(User), useValue: repo },
      ],
    }).compile();

    usersService = module.get<UsersService>(UsersService);
  });

  describe('create', () => {
    it('creates and saves a student user with trimmed lowercase email', async () => {
      const user = await usersService.create({
        email: ' Student@Example.COM ',
        passwordHash: 'hashed_password',
        fullName: '  Nguyen Van A  ',
      });

      expect(user.email).toBe('student@example.com');
      expect(user.fullName).toBe('Nguyen Van A');
      expect(user.role).toBe(Role.Member);
      expect(repo.save).toHaveBeenCalled();
    });
  });

  describe('existsByEmail', () => {
    it('returns true when user exists', async () => {
      repo.count.mockResolvedValue(1);
      const exists = await usersService.existsByEmail('student@example.com');
      expect(exists).toBe(true);
      expect(repo.count).toHaveBeenCalledWith({
        where: { email: 'student@example.com' },
      });
    });

    it('returns false when user does not exist', async () => {
      repo.count.mockResolvedValue(0);
      const exists = await usersService.existsByEmail('none@example.com');
      expect(exists).toBe(false);
    });
  });

  describe('Excel Export & Import', () => {
    it('generates template and imports valid users while skipping duplicates and invalid emails', async () => {
      const templateBuffer = await usersService.getImportTemplate();
      expect(Buffer.isBuffer(templateBuffer)).toBe(true);

      repo.find.mockResolvedValueOnce([{ email: 'an.nguyen@example.com' }]);

      const summary = await usersService.importUsersFromExcel(templateBuffer);
      expect(summary.totalRows).toBe(2);
      expect(summary.importedCount).toBe(1);
      expect(summary.skippedCount).toBe(1);
      expect(summary.errors).toHaveLength(1);
      expect(summary.errors[0].message).toContain('an.nguyen@example.com');
    });
  });
});
