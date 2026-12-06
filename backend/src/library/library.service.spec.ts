import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LibraryResource } from './entities/library-resource.entity.js';
import { LibraryCategory, LibraryResourceType } from './enums/library.enums.js';
import { LibraryService } from './library.service.js';

describe('LibraryService', () => {
  let service: LibraryService;
  let qb: {
    orderBy: ReturnType<typeof vi.fn>;
    addOrderBy: ReturnType<typeof vi.fn>;
    andWhere: ReturnType<typeof vi.fn>;
    skip: ReturnType<typeof vi.fn>;
    take: ReturnType<typeof vi.fn>;
    getManyAndCount: ReturnType<typeof vi.fn>;
  };
  let resourceRepo: {
    create: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
    findOne: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
    createQueryBuilder: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    qb = {
      orderBy: vi.fn().mockReturnThis(),
      addOrderBy: vi.fn().mockReturnThis(),
      andWhere: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      take: vi.fn().mockReturnThis(),
      getManyAndCount: vi.fn().mockResolvedValue([[], 0]),
    };

    resourceRepo = {
      create: vi.fn((dto) => dto),
      save: vi.fn((r) => Promise.resolve({ id: 'resource-uuid-1', ...r })),
      findOne: vi.fn(),
      remove: vi.fn(),
      createQueryBuilder: vi.fn(() => qb),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LibraryService,
        { provide: getRepositoryToken(LibraryResource), useValue: resourceRepo },
      ],
    }).compile();

    service = module.get(LibraryService);
  });

  it('trang công khai luôn chỉ lấy tài liệu đã xuất bản, kể cả khi client gửi isPublished=false', async () => {
    await service.findAll({ page: 1, limit: 20, isPublished: false }, { publishedOnly: true });

    expect(qb.andWhere).toHaveBeenCalledWith('resource.isPublished = :published', { published: true });
    expect(qb.andWhere).not.toHaveBeenCalledWith('resource.isPublished = :published', { published: false });
  });

  it('admin xem được bản nháp khi lọc isPublished=false', async () => {
    await service.findAll({ page: 1, limit: 20, isPublished: false }, { publishedOnly: false });

    expect(qb.andWhere).toHaveBeenCalledWith('resource.isPublished = :published', { published: false });
  });

  it('admin không lọc trạng thái thì lấy tất cả', async () => {
    await service.findAll({ page: 1, limit: 20 }, { publishedOnly: false });

    expect(qb.andWhere).not.toHaveBeenCalled();
  });

  it('áp dụng filter loại, chuyên mục và từ khóa', async () => {
    await service.findAll(
      {
        page: 2,
        limit: 10,
        type: LibraryResourceType.Video,
        category: LibraryCategory.Theology,
        search: '  Ma-thi-ơ ',
      },
      { publishedOnly: true },
    );

    expect(qb.andWhere).toHaveBeenCalledWith('resource.type = :type', { type: LibraryResourceType.Video });
    expect(qb.andWhere).toHaveBeenCalledWith('resource.category = :category', {
      category: LibraryCategory.Theology,
    });
    expect(qb.andWhere).toHaveBeenCalledWith(expect.stringContaining('resource.titleVi LIKE :search'), {
      search: '%Ma-thi-ơ%',
    });
    expect(qb.skip).toHaveBeenCalledWith(10);
    expect(qb.take).toHaveBeenCalledWith(10);
  });

  it('cập nhật cho phép xóa trắng trường tùy chọn', async () => {
    resourceRepo.findOne.mockResolvedValue({
      id: 'resource-uuid-1',
      titleVi: 'Sách cũ',
      fileUrl: 'https://example.com/a.pdf',
    });

    const result = await service.update('resource-uuid-1', { titleVi: 'Sách mới', fileUrl: null });

    expect(result).toMatchObject({ titleVi: 'Sách mới', fileUrl: null });
  });

  it('báo NotFound khi xóa tài liệu không tồn tại', async () => {
    resourceRepo.findOne.mockResolvedValue(null);

    await expect(service.delete('missing-id')).rejects.toBeInstanceOf(NotFoundException);
    expect(resourceRepo.remove).not.toHaveBeenCalled();
  });
});
