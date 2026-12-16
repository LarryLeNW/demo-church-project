import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CoursesController } from './courses.controller.js';
import { CoursesSeedService } from './courses-seed.service.js';
import { CoursesService } from './courses.service.js';
import { CourseLearningService } from './course-learning.service.js';
import { CourseAssessment } from './entities/course-assessment.entity.js';
import { CourseAssessmentAttempt } from './entities/course-assessment-attempt.entity.js';
import { CourseCertificate } from './entities/course-certificate.entity.js';
import { CourseEnrollment } from './entities/course-enrollment.entity.js';
import { Course } from './entities/course.entity.js';
import { LessonProgress } from './entities/lesson-progress.entity.js';
import { Lesson } from './entities/lesson.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([
    Course,
    Lesson,
    LessonProgress,
    CourseEnrollment,
    CourseAssessment,
    CourseAssessmentAttempt,
    CourseCertificate,
  ])],
  controllers: [CoursesController],
  providers: [CoursesService, CoursesSeedService, CourseLearningService],
  exports: [CoursesService, CourseLearningService],
})
export class CoursesModule {}
