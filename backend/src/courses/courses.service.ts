import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository, type SelectQueryBuilder } from 'typeorm';
import { ExcelService } from '../common/excel/excel.service.js';
import type { ExcelImportError, ExcelImportSummary } from '../common/excel/excel.types.js';
import { paginateQueryBuilder } from '../common/utils/pagination.util.js';
import { CourseQueryDto } from './dto/course-query.dto.js';
import { CreateCourseDto } from './dto/create-course.dto.js';
import { CreateLessonDto } from './dto/create-lesson.dto.js';
import { SaveLessonProgressDto } from './dto/lesson-progress.dto.js';
import { UpdateCourseDto } from './dto/update-course.dto.js';
import { UpdateLessonDto } from './dto/update-lesson.dto.js';
import { Course } from './entities/course.entity.js';
import { LessonProgress } from './entities/lesson-progress.entity.js';
import { Lesson } from './entities/lesson.entity.js';
import { CourseCategory, CourseLanguage } from './enums/course.enums.js';

export function slugify(text: string): string {
  return text
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9 -]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

const MAX_COURSE_EXPORT_ROWS = 2000;

@Injectable()
export class CoursesService {
  constructor(
    @InjectRepository(Course)
    private readonly courseRepo: Repository<Course>,
    @InjectRepository(Lesson)
    private readonly lessonRepo: Repository<Lesson>,
    @InjectRepository(LessonProgress)
    private readonly progressRepo: Repository<LessonProgress>,
    @Optional()
    private readonly excelService?: ExcelService,
  ) {}

  private buildFilterQuery(query: CourseQueryDto): SelectQueryBuilder<Course> {
    const qb = this.courseRepo
      .createQueryBuilder('course')
      .leftJoinAndSelect('course.lessons', 'lesson')
      .orderBy('course.orderIndex', 'ASC')
      .addOrderBy('course.createdAt', 'DESC')
      .addOrderBy('course.id', 'ASC');

    if (query.category) {
      qb.andWhere('course.category = :category', { category: query.category });
    }

    if (query.language) {
      qb.andWhere('course.language = :language', { language: query.language });
    }

    if (query.search?.trim()) {
      qb.andWhere(
        '(course.title LIKE :search OR course.description LIKE :search OR course.instructorName LIKE :search)',
        { search: `%${query.search.trim()}%` },
      );
    }

    return qb;
  }

  async findAll(query: CourseQueryDto, { publishedOnly = true } = {}) {
    const qb = this.buildFilterQuery(query);
    if (publishedOnly) qb.andWhere('course.isPublished = :published', { published: true });
    const paginated = await paginateQueryBuilder(qb, query, 20);

    const enrichedItems = paginated.items.map((course) => {
      const lessons = [...(course.lessons ?? [])].sort((a, b) => a.orderIndex - b.orderIndex);
      const totalDuration = lessons.reduce((sum, l) => sum + (l.duration || 0), 0);
      return {
        ...course,
        lessons,
        lessonsCount: lessons.length,
        totalDuration,
      };
    });

    return {
      ...paginated,
      items: enrichedItems,
    };
  }

  async findBySlug(slug: string, { publishedOnly = true } = {}): Promise<Course> {
    const course = await this.courseRepo.findOne({
      where: publishedOnly ? { slug, isPublished: true } : { slug },
      relations: { lessons: true },
      order: {
        lessons: {
          orderIndex: 'ASC',
        },
      },
    });

    if (!course) {
      throw new NotFoundException(`Không tìm thấy khóa học với đường dẫn '${slug}'`);
    }

    return course;
  }

  async findById(id: string): Promise<Course> {
    const course = await this.courseRepo.findOne({
      where: { id },
      relations: { lessons: true },
      order: {
        lessons: {
          orderIndex: 'ASC',
        },
      },
    });

    if (!course) {
      throw new NotFoundException(`Không tìm thấy khóa học với ID '${id}'`);
    }

    return course;
  }

  async create(dto: CreateCourseDto): Promise<Course> {
    let slug = dto.slug?.trim() ? slugify(dto.slug) : slugify(dto.title);
    if (!slug) {
      slug = `khoa-hoc-${Date.now()}`;
    }

    const existing = await this.courseRepo.findOne({ where: { slug } });
    if (existing) {
      slug = `${slug}-${Math.floor(1000 + Math.random() * 9000)}`;
    }

    const course = this.courseRepo.create({
      ...dto,
      slug,
    });

    return this.courseRepo.save(course);
  }

  async update(id: string, dto: UpdateCourseDto): Promise<Course> {
    const course = await this.findById(id);

    if (dto.slug && dto.slug !== course.slug) {
      const formattedSlug = slugify(dto.slug);
      const existing = await this.courseRepo.findOne({ where: { slug: formattedSlug } });
      if (existing && existing.id !== id) {
        throw new BadRequestException(`Slug '${formattedSlug}' đã tồn tại.`);
      }
      dto.slug = formattedSlug;
    }

    Object.assign(course, dto);
    return this.courseRepo.save(course);
  }

  async delete(id: string): Promise<{ success: boolean }> {
    const course = await this.findById(id);
    await this.courseRepo.remove(course);
    return { success: true };
  }

  async addLesson(courseId: string, dto: CreateLessonDto): Promise<Lesson> {
    const course = await this.findById(courseId);

    let slug = dto.slug?.trim() ? slugify(dto.slug) : slugify(dto.title);
    if (!slug) {
      slug = `bai-hoc-${Date.now()}`;
    }

    const lesson = this.lessonRepo.create({
      ...dto,
      courseId: course.id,
      slug,
    });

    return this.lessonRepo.save(lesson);
  }

  async updateLesson(lessonId: string, dto: UpdateLessonDto): Promise<Lesson> {
    const lesson = await this.lessonRepo.findOne({ where: { id: lessonId } });
    if (!lesson) {
      throw new NotFoundException(`Không tìm thấy bài học với ID '${lessonId}'`);
    }

    if (dto.slug && dto.slug !== lesson.slug) {
      dto.slug = slugify(dto.slug);
    }

    Object.assign(lesson, dto);
    return this.lessonRepo.save(lesson);
  }

  async deleteLesson(lessonId: string): Promise<{ success: boolean }> {
    const lesson = await this.lessonRepo.findOne({ where: { id: lessonId } });
    if (!lesson) {
      throw new NotFoundException(`Không tìm thấy bài học với ID '${lessonId}'`);
    }

    await this.lessonRepo.remove(lesson);
    return { success: true };
  }

  async saveLessonProgress(
    userId: string,
    lessonId: string,
    dto: SaveLessonProgressDto,
  ): Promise<LessonProgress> {
    const lesson = await this.lessonRepo.findOne({ where: { id: lessonId } });
    if (!lesson) {
      throw new NotFoundException(`Không tìm thấy bài học với ID '${lessonId}'`);
    }

    const fields: Partial<LessonProgress> = { userId, lessonId };
    if (typeof dto.isCompleted === 'boolean') {
      fields.isCompleted = dto.isCompleted;
      fields.completedAt = dto.isCompleted ? new Date() : null;
    }
    if (dto.notes !== undefined) fields.notes = dto.notes;

    await this.progressRepo.upsert(fields, ['userId', 'lessonId']);
    return this.progressRepo.findOneByOrFail({ userId, lessonId });
  }

  async getCompletedLessons(userId: string) {
    const rows = await this.progressRepo.find({
      select: { lessonId: true },
      where: { userId, isCompleted: true, lesson: { course: { isPublished: true } } },
    });
    return { completedLessonIds: rows.map(({ lessonId }) => lessonId) };
  }

  async getUserCourseProgress(userId: string, courseId: string) {
    const course = await this.courseRepo.findOne({
      where: { id: courseId },
      relations: { lessons: true },
    });

    if (!course) {
      throw new NotFoundException(`Không tìm thấy khóa học với ID '${courseId}'`);
    }

    const lessons = course.lessons || [];
    if (lessons.length === 0) {
      return {
        completedLessonsCount: 0,
        totalLessonsCount: 0,
        percentComplete: 0,
        progressMap: {},
      };
    }

    const lessonIds = lessons.map((l) => l.id);
    const progressRecords = await this.progressRepo.find({
      where: {
        userId,
        lessonId: In(lessonIds),
      },
    });

    const progressMap: Record<string, { isCompleted: boolean; notes: string | null; completedAt: Date | null }> = {};
    let completedCount = 0;

    for (const record of progressRecords) {
      progressMap[record.lessonId] = {
        isCompleted: record.isCompleted,
        notes: record.notes,
        completedAt: record.completedAt,
      };
      if (record.isCompleted) {
        completedCount++;
      }
    }

    const percentComplete = Math.round((completedCount / lessons.length) * 100);

    return {
      completedLessonsCount: completedCount,
      totalLessonsCount: lessons.length,
      percentComplete,
      progressMap,
    };
  }

  async exportCoursesExcel(query: CourseQueryDto): Promise<Buffer> {
    if (!this.excelService) {
      throw new BadRequestException('Excel service chưa được khởi tạo.');
    }

    const courses = await this.buildFilterQuery(query).take(MAX_COURSE_EXPORT_ROWS).getMany();
    const lessonRows: Array<Record<string, unknown>> = [];

    for (const course of courses) {
      const lessons = [...(course.lessons ?? [])].sort((a, b) => a.orderIndex - b.orderIndex);
      for (const lesson of lessons) {
        lessonRows.push({
          courseTitle: course.title,
          lessonOrder: lesson.orderIndex,
          title: lesson.title,
          scriptureReference: lesson.scriptureReference ?? '',
          durationMinutes: Math.round((lesson.duration || 0) / 60),
          videoUrl: lesson.videoUrl ?? '',
        });
      }
    }

    return this.excelService.buildMultiSheetWorkbookBuffer([
      {
        sheetName: 'Khoa Hoc',
        title: 'DANH MỤC KHÓA HỌC & MÔN ĐỒ HÓA (SAM)',
        subtitle: `Tổng số: ${courses.length} khóa học`,
        columns: [
          { header: 'Thứ Tự', key: 'orderIndex', width: 10, alignment: 'center', numFmt: '#,##0' },
          { header: 'Tên Khóa Học', key: 'title', width: 34 },
          { header: 'Slug', key: 'slug', width: 28 },
          { header: 'Chuyên Mục', key: 'category', width: 18, alignment: 'center' },
          { header: 'Ngôn Ngữ', key: 'language', width: 12, alignment: 'center' },
          { header: 'Giảng Viên / Mục Sư', key: 'instructorName', width: 24 },
          { header: 'Số Bài Học', key: 'lessonsCount', width: 14, alignment: 'right', numFmt: '#,##0' },
          { header: 'Trạng Thái', key: 'publishedLabel', width: 14, alignment: 'center' },
          { header: 'Mô Tả', key: 'description', width: 42 },
        ],
        rows: courses.map((c) => ({
          orderIndex: c.orderIndex ?? 0,
          title: c.title,
          slug: c.slug,
          category: c.category,
          language: c.language,
          instructorName: c.instructorName ?? '',
          lessonsCount: c.lessons?.length ?? 0,
          publishedLabel: c.isPublished ? 'Đã xuất bản' : 'Bản nháp',
          description: c.description ?? '',
        })),
      },
      {
        sheetName: 'Bai Hoc Chi Tiet',
        title: 'DANH SÁCH BÀI HỌC CHI TIẾT',
        columns: [
          { header: 'Khóa Học', key: 'courseTitle', width: 32 },
          { header: 'STT', key: 'lessonOrder', width: 10, alignment: 'center', numFmt: '#,##0' },
          { header: 'Tên Bài Học', key: 'title', width: 36 },
          { header: 'Phân Đoạn Kinh Thánh', key: 'scriptureReference', width: 24 },
          { header: 'Thời Lượng (Phút)', key: 'durationMinutes', width: 16, alignment: 'right', numFmt: '#,##0' },
          { header: 'Video URL', key: 'videoUrl', width: 38 },
        ],
        rows: lessonRows,
      },
    ]);
  }

  async getImportTemplate(): Promise<Buffer> {
    if (!this.excelService) {
      throw new BadRequestException('Excel service chưa được khởi tạo.');
    }

    return this.excelService.buildMultiSheetWorkbookBuffer([
      {
        sheetName: 'Courses_Template',
        title: 'MẪU IMPORT KHÓA HỌC & GIÁO TRÌNH TRƯỜNG CHÚA NHẬT',
        columns: [
          { header: 'Tên Khóa Học (*)', key: 'title', width: 34 },
          { header: 'Slug (Tùy chọn)', key: 'slug', width: 24 },
          { header: 'Chuyên Mục (*)', key: 'category', width: 18, alignment: 'center' },
          { header: 'Ngôn Ngữ (*)', key: 'language', width: 14, alignment: 'center' },
          { header: 'Giảng Viên', key: 'instructorName', width: 24 },
          { header: 'Thứ Tự', key: 'orderIndex', width: 12, alignment: 'right', numFmt: '#,##0' },
          { header: 'Xuất Bản (true|false)', key: 'isPublished', width: 18, alignment: 'center' },
          { header: 'Mô Tả', key: 'description', width: 42 },
        ],
        rows: [
          {
            title: 'Khám Phá Thư Tín Rô-ma',
            slug: 'kham-pha-thu-tin-ro-ma',
            category: CourseCategory.Theology,
            language: CourseLanguage.Vietnamese,
            instructorName: 'Mục Sư David Nguyen',
            orderIndex: 10,
            isPublished: 'true',
            description: 'Loạt bài giải kinh chuyên sâu về ân điển và sự công bình bởi đức tin.',
          },
        ],
      },
      {
        sheetName: 'Gia_Tri_Hop_Le',
        title: 'DANH SÁCH MÃ HỢP LỆ',
        columns: [
          { header: 'Cột', key: 'column', width: 22 },
          { header: 'Giá Trị Cho Phép', key: 'values', width: 60 },
        ],
        rows: [
          { column: 'Chuyên Mục (*)', values: Object.values(CourseCategory).join(', ') },
          { column: 'Ngôn Ngữ (*)', values: Object.values(CourseLanguage).join(', ') },
        ],
      },
    ]);
  }

  async importCoursesFromExcel(fileBuffer: Buffer): Promise<ExcelImportSummary> {
    if (!this.excelService) {
      throw new BadRequestException('Excel service chưa được khởi tạo.');
    }

    const parsedRows = await this.excelService.parseExcelBuffer(fileBuffer, {
      headerMap: {
        'Ten Khoa Hoc': 'title',
        'Title': 'title',
        'Slug': 'slug',
        'Chuyen Muc': 'category',
        'Category': 'category',
        'Ngon Ngu': 'language',
        'Language': 'language',
        'Giang Vien': 'instructorName',
        'Instructor': 'instructorName',
        'Thu Tu': 'orderIndex',
        'Order': 'orderIndex',
        'Xuat Ban': 'isPublished',
        'Published': 'isPublished',
        'Mo Ta': 'description',
        'Description': 'description',
      },
      requiredKeys: ['title'],
    });

    const validCategories = new Set<string>(Object.values(CourseCategory));
    const validLanguages = new Set<string>(Object.values(CourseLanguage));
    const errors: ExcelImportError[] = [];
    const candidates: Array<{
      title: string;
      slug: string;
      category: CourseCategory;
      language: CourseLanguage;
      instructorName: string;
      orderIndex: number;
      isPublished: boolean;
      description: string;
    }> = [];

    const seenSlugs = new Set<string>();

    for (const row of parsedRows) {
      const title = row.values.title?.trim() ?? '';
      if (title.length < 3) {
        errors.push({ row: row.rowNumber, message: 'Tên khóa học phải có ít nhất 3 ký tự.' });
        continue;
      }

      const rawCategory = (row.values.category ?? CourseCategory.Discipleship).trim().toLowerCase();
      if (!validCategories.has(rawCategory)) {
        errors.push({ row: row.rowNumber, message: `Chuyên mục không hợp lệ: "${rawCategory}"` });
        continue;
      }

      const rawLanguage = (row.values.language ?? CourseLanguage.Vietnamese).trim().toLowerCase();
      if (!validLanguages.has(rawLanguage)) {
        errors.push({ row: row.rowNumber, message: `Ngôn ngữ không hợp lệ: "${rawLanguage}"` });
        continue;
      }

      let slug = row.values.slug?.trim() ? slugify(row.values.slug) : slugify(title);
      if (!slug) slug = `khoa-hoc-${Date.now()}-${row.rowNumber}`;
      if (seenSlugs.has(slug)) {
        slug = `${slug}-${row.rowNumber}`;
      }
      seenSlugs.add(slug);

      const parsedOrder = Number(row.values.orderIndex || '0');
      const isPublished = (row.values.isPublished ?? 'true').trim().toLowerCase() !== 'false';

      candidates.push({
        title,
        slug,
        category: rawCategory as CourseCategory,
        language: rawLanguage as CourseLanguage,
        instructorName: row.values.instructorName?.trim() || 'Ban Giảng Huấn SAM',
        orderIndex: Number.isFinite(parsedOrder) ? parsedOrder : 0,
        isPublished,
        description: row.values.description?.trim() || title,
      });
    }

    if (candidates.length === 0) {
      return {
        totalRows: parsedRows.length,
        importedCount: 0,
        skippedCount: parsedRows.length,
        errors,
      };
    }

    const existingCourses = await this.courseRepo.find({
      where: { slug: In(candidates.map((c) => c.slug)) },
      select: { slug: true },
    });
    const existingSlugSet = new Set(existingCourses.map((c) => c.slug));

    const entities = candidates.map((c) =>
      this.courseRepo.create({
        ...c,
        slug: existingSlugSet.has(c.slug)
          ? `${c.slug}-${Math.floor(1000 + Math.random() * 9000)}`
          : c.slug,
      }),
    );

    const saved = await this.courseRepo.save(entities);

    return {
      totalRows: parsedRows.length,
      importedCount: saved.length,
      skippedCount: parsedRows.length - saved.length,
      errors,
    };
  }
}
