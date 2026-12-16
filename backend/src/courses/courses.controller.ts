import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { Role } from '../common/enums/role.enum.js';
import { EXCEL_UPLOAD_OPTIONS, type UploadedExcelFile } from '../common/excel/excel-upload.util.js';
import { ExcelService } from '../common/excel/excel.service.js';
import { UploadMedia } from '../common/media/media-upload.interceptor.js';
import { CoursesService } from './courses.service.js';
import { CourseQueryDto } from './dto/course-query.dto.js';
import { CreateCourseDto } from './dto/create-course.dto.js';
import { CreateLessonDto } from './dto/create-lesson.dto.js';
import { SaveLessonProgressDto } from './dto/lesson-progress.dto.js';
import { UpdateCourseDto } from './dto/update-course.dto.js';
import { UpdateLessonDto } from './dto/update-lesson.dto.js';
import { SubmitAssessmentDto } from './dto/submit-assessment.dto.js';
import { UpsertCourseAssessmentDto } from './dto/upsert-course-assessment.dto.js';
import { CourseLearningService } from './course-learning.service.js';

const COURSE_MEDIA = { thumbnailUrl: 'image' } as const;
const LESSON_MEDIA = { videoUrl: 'video', studyGuidePdfUrl: 'pdf' } as const;

@ApiTags('Discipleship Courses & Sermon Vault (Khóa Học & Kho Bài Giảng)')
@ApiBearerAuth()
@Controller('courses')
export class CoursesController {
  constructor(
    private readonly coursesService: CoursesService,
    private readonly courseLearningService: CourseLearningService,
    private readonly excelService: ExcelService,
  ) {}

  private publicCourse<T extends { lessons?: Array<{
    id: string;
    courseId: string;
    title: string;
    slug: string;
    duration: number;
    orderIndex: number;
    createdAt: Date;
  }> }>(course: T) {
    return {
      ...course,
      lessons: (course.lessons ?? []).map((lesson) => ({
        id: lesson.id,
        courseId: lesson.courseId,
        title: lesson.title,
        slug: lesson.slug,
        duration: lesson.duration,
        orderIndex: lesson.orderIndex,
        createdAt: lesson.createdAt,
        videoUrl: null,
        scriptureReference: null,
        studyGuidePdfUrl: null,
        discussionQuestions: null,
      })),
    };
  }

  @Public()
  @Get()
  @ApiOperation({ summary: 'Xem danh sách khóa học đã xuất bản (lọc chuyên mục, ngôn ngữ)' })
  @ApiResponse({ status: 200, description: 'Danh sách khóa học' })
  findAll(@Query() query: CourseQueryDto) {
    return this.coursesService.findAll(query, { publishedOnly: true }).then((result) => ({
      ...result,
      items: result.items.map((course) => this.publicCourse(course)),
    }));
  }

  @Roles(Role.Admin)
  @Get('admin/list')
  @ApiOperation({ summary: 'Danh sách khóa học, gồm cả bản nháp (Admin)' })
  @ApiResponse({ status: 200, description: 'Danh sách khóa học quản trị' })
  findAllForAdmin(@Query() query: CourseQueryDto) {
    return this.coursesService.findAll(query, { publishedOnly: false });
  }

  @Roles(Role.Admin)
  @Get('admin/by-slug/:slug')
  @ApiOperation({ summary: 'Xem chi tiết khóa học theo slug, gồm cả bản nháp (Admin)' })
  @ApiResponse({ status: 200, description: 'Chi tiết khóa học quản trị' })
  findForAdmin(@Param('slug') slug: string) {
    return this.coursesService.findBySlug(slug, { publishedOnly: false });
  }

  @Get('my-learning')
  @ApiOperation({ summary: 'KhÃ³a há»c Ä‘Ã£ ghi danh vÃ  tiáº¿n Ä‘á»™ há»c cá»§a tÃ´i' })
  getMyLearning(@CurrentUser('id') userId: string) {
    return this.courseLearningService.getMyLearning(userId);
  }

  @Roles(Role.Admin, Role.SeniorPastor, Role.MinistryLeader)
  @Get('admin/:courseId/enrollments')
  getAdminEnrollments(@Param('courseId') courseId: string) {
    return this.courseLearningService.getAdminEnrollments(courseId);
  }

  @Roles(Role.Admin, Role.SeniorPastor, Role.MinistryLeader)
  @Get('admin/:courseId/assessments')
  getAdminAssessments(@Param('courseId') courseId: string) {
    return this.courseLearningService.getAdminAssessments(courseId);
  }

  @Roles(Role.Admin, Role.SeniorPastor, Role.MinistryLeader)
  @Put('admin/:courseId/assessments')
  upsertAssessment(
    @Param('courseId') courseId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: UpsertCourseAssessmentDto,
  ) {
    return this.courseLearningService.upsertAssessment(courseId, userId, dto);
  }

  @Roles(Role.Admin, Role.SeniorPastor, Role.MinistryLeader)
  @Get('export/excel')
  @ApiOperation({ summary: 'Xuất danh mục khóa học & bài học ra file Excel (.xlsx)' })
  @ApiResponse({ status: 200, description: 'File Excel khóa học' })
  async exportExcel(@Query() query: CourseQueryDto, @Res() res: Response) {
    const buffer = await this.coursesService.exportCoursesExcel(query);
    this.excelService.sendWorkbookResponse(res, buffer, 'sam-courses-catalog.xlsx');
  }

  @Roles(Role.Admin, Role.SeniorPastor, Role.MinistryLeader)
  @Get('import/template')
  @ApiOperation({ summary: 'Tải file Excel mẫu để import khóa học' })
  @ApiResponse({ status: 200, description: 'File mẫu Excel (.xlsx)' })
  async downloadImportTemplate(@Res() res: Response) {
    const buffer = await this.coursesService.getImportTemplate();
    this.excelService.sendWorkbookResponse(res, buffer, 'sam-courses-import-template.xlsx');
  }

  @Roles(Role.Admin, Role.SeniorPastor, Role.MinistryLeader)
  @Post('import/excel')
  @UseInterceptors(FileInterceptor('file', EXCEL_UPLOAD_OPTIONS))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
      required: ['file'],
    },
  })
  @ApiOperation({ summary: 'Import danh sách khóa học hàng loạt từ file Excel (.xlsx)' })
  @ApiResponse({ status: 201, description: 'Kết quả import khóa học' })
  importExcel(@UploadedFile() file?: UploadedExcelFile) {
    if (!file) {
      throw new BadRequestException('Vui lòng chọn file Excel (.xlsx) để tải lên.');
    }
    return this.coursesService.importCoursesFromExcel(file.buffer);
  }

  @Public()
  @Get(':slug')
  @ApiOperation({ summary: 'Xem chi tiết khóa học đã xuất bản và danh sách bài học theo slug' })
  @ApiResponse({ status: 200, description: 'Chi tiết khóa học' })
  findBySlug(@Param('slug') slug: string) {
    return this.coursesService.findBySlug(slug).then((course) => this.publicCourse(course));
  }

  @Public()
  @Get('certificates/:code')
  verifyCertificate(@Param('code') code: string) {
    return this.courseLearningService.verifyCertificate(code);
  }

  @Post(':id/enroll')
  enroll(@Param('id') courseId: string, @CurrentUser('id') userId: string) {
    return this.courseLearningService.enroll(userId, courseId);
  }

  @Get(':id/classroom')
  getClassroom(
    @Param('id') courseId: string,
    @CurrentUser('id') userId: string,
    @Query('lessonId') lessonId?: string,
  ) {
    return this.courseLearningService.getClassroom(userId, courseId, lessonId);
  }

  @Post('assessments/:assessmentId/attempts')
  submitAssessment(
    @Param('assessmentId') assessmentId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: SubmitAssessmentDto,
  ) {
    return this.courseLearningService.submitAssessment(userId, assessmentId, dto);
  }

  @Post()
  @Roles(Role.Admin, Role.SeniorPastor, Role.MinistryLeader)
  @UploadMedia(COURSE_MEDIA)
  @ApiOperation({ summary: 'Tạo khóa học / chuỗi bài giảng mới' })
  @ApiResponse({ status: 201, description: 'Khóa học đã tạo' })
  create(@Body() dto: CreateCourseDto) {
    return this.coursesService.create(dto);
  }

  @Patch(':id')
  @Roles(Role.Admin, Role.SeniorPastor, Role.MinistryLeader)
  @UploadMedia(COURSE_MEDIA)
  @ApiOperation({ summary: 'Cập nhật thông tin khóa học' })
  @ApiResponse({ status: 200, description: 'Khóa học đã cập nhật' })
  update(@Param('id') id: string, @Body() dto: UpdateCourseDto) {
    return this.coursesService.update(id, dto);
  }

  @Delete(':id')
  @Roles(Role.Admin, Role.SeniorPastor)
  @ApiOperation({ summary: 'Xóa khóa học' })
  @ApiResponse({ status: 200, description: 'Đã xóa khóa học' })
  delete(@Param('id') id: string) {
    return this.coursesService.delete(id);
  }

  @Post(':id/lessons')
  @Roles(Role.Admin, Role.SeniorPastor, Role.MinistryLeader)
  @UploadMedia(LESSON_MEDIA)
  @ApiOperation({ summary: 'Thêm bài học mới vào khóa học' })
  @ApiResponse({ status: 201, description: 'Bài học đã tạo' })
  addLesson(@Param('id') id: string, @Body() dto: CreateLessonDto) {
    return this.coursesService.addLesson(id, dto);
  }

  @Patch('lessons/:lessonId')
  @Roles(Role.Admin, Role.SeniorPastor, Role.MinistryLeader)
  @UploadMedia(LESSON_MEDIA)
  @ApiOperation({ summary: 'Cập nhật thông tin bài học' })
  @ApiResponse({ status: 200, description: 'Bài học đã cập nhật' })
  updateLesson(@Param('lessonId') lessonId: string, @Body() dto: UpdateLessonDto) {
    return this.coursesService.updateLesson(lessonId, dto);
  }

  @Delete('lessons/:lessonId')
  @Roles(Role.Admin, Role.SeniorPastor)
  @ApiOperation({ summary: 'Xóa bài học' })
  @ApiResponse({ status: 200, description: 'Đã xóa bài học' })
  deleteLesson(@Param('lessonId') lessonId: string) {
    return this.coursesService.deleteLesson(lessonId);
  }

  @Get('progress/completed')
  @ApiOperation({ summary: 'Lấy danh sách bài học đã hoàn thành của người dùng hiện tại' })
  @ApiResponse({ status: 200, description: 'ID các bài học đã hoàn thành thuộc khóa học đã xuất bản' })
  getCompletedLessons(@CurrentUser('id') userId: string) {
    return this.courseLearningService.getCompletedLessons(userId);
  }

  @Get(':id/my-progress')
  @ApiOperation({ summary: 'Lấy tiến độ học tập của tín hữu cho khóa học này' })
  @ApiResponse({ status: 200, description: 'Tiến độ học tập và ghi chú' })
  getMyProgress(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.courseLearningService.getCourseProgress(userId, id);
  }

  @Post('lessons/:lessonId/progress')
  @ApiOperation({ summary: 'Lưu tiến độ hoàn thành và ghi chú bài giảng của tín hữu' })
  @ApiResponse({ status: 200, description: 'Đã cập nhật tiến độ' })
  saveProgress(
    @Param('lessonId') lessonId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: SaveLessonProgressDto,
  ) {
    return this.courseLearningService.saveLessonProgress(userId, lessonId, dto);
  }
}
