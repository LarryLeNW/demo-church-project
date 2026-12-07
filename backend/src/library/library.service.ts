import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { paginateQueryBuilder, type PaginatedResult } from '../common/utils/pagination.util.js';
import { CreateLibraryResourceDto } from './dto/create-library-resource.dto.js';
import { LibraryQueryDto } from './dto/library-query.dto.js';
import { UpdateLibraryResourceDto } from './dto/update-library-resource.dto.js';
import { LibraryResource } from './entities/library-resource.entity.js';

@Injectable()
export class LibraryService {
  constructor(
    @InjectRepository(LibraryResource)
    private readonly resourceRepo: Repository<LibraryResource>,
  ) {}

  /**
   * Danh sách tài liệu thư viện.
   * `publishedOnly` = true cho trang công khai: luôn ẩn bản nháp, bỏ qua filter isPublished từ client.
   */
  findAll(
    query: LibraryQueryDto,
    options: { publishedOnly: boolean },
  ): Promise<PaginatedResult<LibraryResource>> {
    const qb = this.resourceRepo
      .createQueryBuilder('resource')
      .orderBy('resource.orderIndex', 'ASC')
      .addOrderBy('resource.createdAt', 'DESC')
      .addOrderBy('resource.id', 'ASC');

    if (options.publishedOnly) {
      qb.andWhere('resource.isPublished = :published', { published: true });
    } else if (query.isPublished !== undefined) {
      qb.andWhere('resource.isPublished = :published', { published: query.isPublished });
    }

    if (query.type) {
      qb.andWhere('resource.type = :type', { type: query.type });
    }

    if (query.category) {
      qb.andWhere('resource.category = :category', { category: query.category });
    }

    if (query.search?.trim()) {
      qb.andWhere(
        '(resource.titleVi LIKE :search OR resource.titleEn LIKE :search OR resource.author LIKE :search OR resource.descriptionVi LIKE :search OR resource.descriptionEn LIKE :search)',
        { search: `%${query.search.trim()}%` },
      );
    }

    return paginateQueryBuilder(qb, query, 20);
  }

  async findById(id: string): Promise<LibraryResource> {
    const resource = await this.resourceRepo.findOne({ where: { id } });
    if (!resource) {
      throw new NotFoundException(`Không tìm thấy tài liệu thư viện với ID '${id}'`);
    }
    return resource;
  }

  create(dto: CreateLibraryResourceDto): Promise<LibraryResource> {
    return this.resourceRepo.save(this.resourceRepo.create(dto));
  }

  async update(id: string, dto: UpdateLibraryResourceDto): Promise<LibraryResource> {
    const resource = await this.findById(id);
    Object.assign(resource, dto);
    return this.resourceRepo.save(resource);
  }

  async delete(id: string): Promise<{ success: boolean }> {
    const resource = await this.findById(id);
    await this.resourceRepo.remove(resource);
    return { success: true };
  }
}
