import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BibleService } from '../bible/bible.service.js';
import { ExcelService } from '../common/excel/excel.service.js';
import type { ExcelImportError, ExcelImportSummary } from '../common/excel/excel.types.js';
import {
  hasPaginationParams,
  paginateQueryBuilder,
} from '../common/utils/pagination.util.js';
import { AddMemoryVerseDto } from './dto/add-memory-verse.dto.js';
import { ScriptureLibraryQueryDto } from './dto/library-query.dto.js';
import { ReviewVerseDto } from './dto/review-verse.dto.js';
import { ScriptureQueryDto } from './dto/scripture-query.dto.js';
import { ScriptureMemory } from './entities/scripture-memory.entity.js';
import { ScriptureVerse } from './entities/scripture-verse.entity.js';
import {
  BibleTranslation,
  MemoryStatus,
  ScriptureTopic,
} from './enums/scripture.enums.js';
import { calculateSM2 } from './utils/sm2.util.js';

@Injectable()
export class ScriptureService {
  private readonly logger = new Logger(ScriptureService.name);

  constructor(
    @InjectRepository(ScriptureVerse)
    private readonly verseRepo: Repository<ScriptureVerse>,
    @InjectRepository(ScriptureMemory)
    private readonly memoryRepo: Repository<ScriptureMemory>,
    @Optional()
    private readonly bibleService?: BibleService,
    @Optional()
    private readonly excelService?: ExcelService,
  ) {}

  async getVerseLibrary(queryOrTopic?: ScriptureLibraryQueryDto | ScriptureTopic) {
    const query: ScriptureLibraryQueryDto =
      typeof queryOrTopic === 'string'
        ? { topic: queryOrTopic }
        : queryOrTopic ?? {};

    const qb = this.verseRepo.createQueryBuilder('verse');
    if (query.topic) {
      qb.where('verse.topic = :topic', { topic: query.topic });
    }
    if (query.search?.trim()) {
      qb.andWhere(
        '(verse.reference LIKE :s OR verse.textVi LIKE :s OR verse.textEn LIKE :s)',
        { s: `%${query.search.trim()}%` },
      );
    }
    qb.orderBy('verse.orderIndex', 'ASC').addOrderBy('verse.reference', 'ASC');

    if (hasPaginationParams(query)) {
      return paginateQueryBuilder(qb, query, 20);
    }

    return qb.getMany();
  }

  async exportLibraryExcel(query: ScriptureLibraryQueryDto): Promise<Buffer> {
    if (!this.excelService) {
      throw new BadRequestException('Excel service chưa được khởi tạo.');
    }

    const qb = this.verseRepo.createQueryBuilder('verse');
    if (query.topic) {
      qb.where('verse.topic = :topic', { topic: query.topic });
    }
    if (query.search?.trim()) {
      qb.andWhere(
        '(verse.reference LIKE :s OR verse.textVi LIKE :s OR verse.textEn LIKE :s)',
        { s: `%${query.search.trim()}%` },
      );
    }
    const verses = await qb
      .orderBy('verse.orderIndex', 'ASC')
      .addOrderBy('verse.reference', 'ASC')
      .take(5000)
      .getMany();

    return this.excelService.buildWorkbookBuffer({
      sheetName: 'Thu Vien Cau Goc',
      title: 'THƯ VIỆN CÂU GỐC LỜI CHÚA (SCRIPTURE MEMORY LIBRARY)',
      subtitle: `Tổng số: ${verses.length} câu gốc`,
      columns: [
        { header: 'Thứ Tự', key: 'orderIndex', width: 10, alignment: 'center', numFmt: '#,##0' },
        { header: 'Địa Chỉ Kinh Thánh', key: 'reference', width: 22 },
        { header: 'Chủ Đề', key: 'topic', width: 18, alignment: 'center' },
        { header: 'Tiếng Việt (RVV11)', key: 'textVi', width: 48 },
        { header: 'Tiếng Anh (ESV)', key: 'textEn', width: 48 },
      ],
      rows: verses.map((v) => ({
        orderIndex: v.orderIndex,
        reference: v.reference,
        topic: v.topic,
        textVi: v.textVi,
        textEn: v.textEn,
      })),
    });
  }

  async getLibraryImportTemplate(): Promise<Buffer> {
    if (!this.excelService) {
      throw new BadRequestException('Excel service chưa được khởi tạo.');
    }

    return this.excelService.buildMultiSheetWorkbookBuffer([
      {
        sheetName: 'Scripture_Template',
        title: 'MẪU IMPORT THƯ VIỆN CÂU GỐC LỜI CHÚA',
        columns: [
          { header: 'Địa Chỉ Kinh Thánh (*)', key: 'reference', width: 24 },
          { header: 'Chủ Đề (*)', key: 'topic', width: 18, alignment: 'center' },
          { header: 'Nội Dung Tiếng Việt (*)', key: 'textVi', width: 46 },
          { header: 'Nội Dung Tiếng Anh (*)', key: 'textEn', width: 46 },
          { header: 'Thứ Tự', key: 'orderIndex', width: 12, alignment: 'right', numFmt: '#,##0' },
        ],
        rows: [
          {
            reference: 'Giăng 3:16',
            topic: ScriptureTopic.Salvation,
            textVi: 'Vì Đức Chúa Trời yêu thương thế gian, đến nỗi đã ban Con Một của Ngài...',
            textEn: 'For God so loved the world, that he gave his only Son...',
            orderIndex: 1,
          },
        ],
      },
      {
        sheetName: 'Chu_De_Hop_Le',
        title: 'DANH SÁCH CHỦ ĐỀ HỢP LỆ',
        columns: [{ header: 'Topic', key: 'value', width: 24 }],
        rows: Object.values(ScriptureTopic).map((v) => ({ value: v })),
      },
    ]);
  }

  async importLibraryFromExcel(fileBuffer: Buffer): Promise<ExcelImportSummary> {
    if (!this.excelService) {
      throw new BadRequestException('Excel service chưa được khởi tạo.');
    }

    const parsedRows = await this.excelService.parseExcelBuffer(fileBuffer, {
      headerMap: {
        'Dia Chi Kinh Thanh': 'reference',
        'Reference': 'reference',
        'Chu De': 'topic',
        'Topic': 'topic',
        'Noi Dung Tieng Viet': 'textVi',
        'Text Vi': 'textVi',
        'Noi Dung Tieng Anh': 'textEn',
        'Text En': 'textEn',
        'Thu Tu': 'orderIndex',
        'Order': 'orderIndex',
      },
      requiredKeys: ['reference', 'textVi', 'textEn'],
    });

    const validTopics = new Set<string>(Object.values(ScriptureTopic));
    const errors: ExcelImportError[] = [];
    const entities: ScriptureVerse[] = [];

    for (const row of parsedRows) {
      const reference = row.values.reference?.trim() ?? '';
      const textVi = row.values.textVi?.trim() ?? '';
      const textEn = row.values.textEn?.trim() ?? '';
      const topic = (row.values.topic ?? ScriptureTopic.Salvation).trim().toLowerCase();

      if (!reference || !textVi || !textEn) {
        errors.push({ row: row.rowNumber, message: 'Thiếu Địa chỉ Kinh Thánh hoặc nội dung Việt/Anh.' });
        continue;
      }
      if (!validTopics.has(topic)) {
        errors.push({ row: row.rowNumber, message: `Chủ đề không hợp lệ: "${topic}"` });
        continue;
      }

      const orderIndex = Number(row.values.orderIndex || '0');
      entities.push(
        this.verseRepo.create({
          reference,
          topic: topic as ScriptureTopic,
          textVi,
          textEn,
          orderIndex: Number.isFinite(orderIndex) ? orderIndex : 0,
        }),
      );
    }

    const saved = entities.length > 0 ? await this.verseRepo.save(entities) : [];

    return {
      totalRows: parsedRows.length,
      importedCount: saved.length,
      skippedCount: parsedRows.length - saved.length,
      errors,
    };
  }

  async getMyMemories(userId: string, query: ScriptureQueryDto) {
    const now = new Date();
    const qb = this.memoryRepo
      .createQueryBuilder('memory')
      .where('memory.userId = :userId', { userId })
      .orderBy('memory.nextReviewDate', 'ASC');

    if (query.dueOnly) {
      qb.andWhere('memory.nextReviewDate <= :now', { now });
    }
    if (query.topic) {
      qb.andWhere('memory.topic = :topic', { topic: query.topic });
    }
    if (query.status) {
      qb.andWhere('memory.status = :status', { status: query.status });
    }
    if (query.translation) {
      qb.andWhere('memory.translation = :translation', { translation: query.translation });
    }

    const [paginated, statsRow] = await Promise.all([
      paginateQueryBuilder(qb, query, 30),
      this.memoryRepo
        .createQueryBuilder('m')
        .select('COUNT(m.id)', 'totalVerses')
        .addSelect(`SUM(CASE WHEN m.next_review_date <= :now THEN 1 ELSE 0 END)`, 'dueTodayCount')
        .addSelect(`SUM(CASE WHEN m.status = :mastered THEN 1 ELSE 0 END)`, 'masteredCount')
        .addSelect(`SUM(CASE WHEN m.status = :learning THEN 1 ELSE 0 END)`, 'learningCount')
        .where('m.user_id = :userId', { userId })
        .setParameters({
          now,
          mastered: MemoryStatus.Mastered,
          learning: MemoryStatus.Learning,
        })
        .getRawOne<{
          totalVerses: string;
          dueTodayCount: string;
          masteredCount: string;
          learningCount: string;
        }>(),
    ]);

    return {
      ...paginated,
      stats: {
        totalVerses: Number(statsRow?.totalVerses) || 0,
        dueTodayCount: Number(statsRow?.dueTodayCount) || 0,
        masteredCount: Number(statsRow?.masteredCount) || 0,
        learningCount: Number(statsRow?.learningCount) || 0,
      },
    };
  }

  async addVerseToMemory(userId: string, dto: AddMemoryVerseDto) {
    const existing = await this.memoryRepo.findOne({
      where: { userId, reference: dto.reference.trim() },
    });

    if (existing) {
      return existing;
    }

    const today = new Date();

    const memory = this.memoryRepo.create({
      userId,
      verseId: dto.verseId || null,
      reference: dto.reference.trim(),
      text: dto.text.trim(),
      translation: dto.translation || BibleTranslation.RVV11,
      topic: dto.topic || ScriptureTopic.Salvation,
      intervalDays: 1,
      easeFactor: 2.5,
      repetitionCount: 0,
      nextReviewDate: today,
      status: MemoryStatus.Learning,
    });

    return this.memoryRepo.save(memory);
  }

  async reviewVerse(userId: string, memoryId: string, dto: ReviewVerseDto) {
    const memory = await this.memoryRepo.findOne({
      where: { id: memoryId, userId },
    });

    if (!memory) {
      throw new NotFoundException('Không tìm thấy câu gốc cần ôn tập.');
    }

    const sm2Result = calculateSM2({
      rating: dto.rating,
      repetitionCount: memory.repetitionCount,
      easeFactor: memory.easeFactor,
      intervalDays: memory.intervalDays,
    });

    memory.repetitionCount = sm2Result.repetitionCount;
    memory.easeFactor = sm2Result.easeFactor;
    memory.intervalDays = sm2Result.intervalDays;
    memory.nextReviewDate = sm2Result.nextReviewDate;
    memory.lastReviewedAt = new Date();

    if (memory.repetitionCount >= 4 && memory.intervalDays >= 14) {
      memory.status = MemoryStatus.Mastered;
    } else {
      memory.status = MemoryStatus.Learning;
    }

    const savedMemory = await this.memoryRepo.save(memory);

    if (this.bibleService) {
      try {
        await this.bibleService.recordDevotionalActivity(userId);
      } catch (err) {
        this.logger.warn(`Không thể cập nhật streak cho user ${userId}: ${(err as Error).message}`);
      }
    }

    return savedMemory;
  }

  async removeVerse(userId: string, memoryId: string) {
    const memory = await this.memoryRepo.findOne({
      where: { id: memoryId, userId },
    });

    if (!memory) {
      throw new NotFoundException('Không tìm thấy câu gốc.');
    }

    await this.memoryRepo.remove(memory);
    return { success: true };
  }
}
