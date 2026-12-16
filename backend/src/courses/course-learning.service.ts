import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { randomBytes, randomUUID } from 'node:crypto';
import { DataSource, In, Repository } from 'typeorm';
import type { SaveLessonProgressDto } from './dto/lesson-progress.dto.js';
import type { SubmitAssessmentDto } from './dto/submit-assessment.dto.js';
import type { UpsertCourseAssessmentDto } from './dto/upsert-course-assessment.dto.js';
import { Course } from './entities/course.entity.js';
import { CourseAssessment, type PublicCourseAssessmentQuestion } from './entities/course-assessment.entity.js';
import { CourseAssessmentAttempt } from './entities/course-assessment-attempt.entity.js';
import { CourseCertificate } from './entities/course-certificate.entity.js';
import { CourseEnrollment } from './entities/course-enrollment.entity.js';
import { LessonProgress } from './entities/lesson-progress.entity.js';
import { Lesson } from './entities/lesson.entity.js';
import { CourseAssessmentScope, CourseEnrollmentStatus } from './enums/course.enums.js';

type LearnerAssessment = {
  id: string;
  scope: CourseAssessmentScope;
  lessonId: string | null;
  title: string;
  passingScore: number;
  maxAttempts: number | null;
  version: number;
  questions: PublicCourseAssessmentQuestion[];
  attemptCount: number;
  attemptsRemaining: number | null;
  passed: boolean;
  attempts: Array<{ attemptNumber: number; scorePercent: number; passed: boolean; submittedAt: Date }>;
};

@Injectable()
export class CourseLearningService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    @InjectRepository(Course) private readonly courseRepo: Repository<Course>,
    @InjectRepository(Lesson) private readonly lessonRepo: Repository<Lesson>,
    @InjectRepository(LessonProgress) private readonly progressRepo: Repository<LessonProgress>,
    @InjectRepository(CourseEnrollment) private readonly enrollmentRepo: Repository<CourseEnrollment>,
    @InjectRepository(CourseAssessment) private readonly assessmentRepo: Repository<CourseAssessment>,
    @InjectRepository(CourseAssessmentAttempt) private readonly attemptRepo: Repository<CourseAssessmentAttempt>,
    @InjectRepository(CourseCertificate) private readonly certificateRepo: Repository<CourseCertificate>,
  ) {}

  private orderedLessons(lessons: Lesson[]) {
    return [...lessons].sort((first, second) => first.orderIndex - second.orderIndex || first.id.localeCompare(second.id));
  }

  private assessmentKey(scope: CourseAssessmentScope, lessonId?: string | null) {
    if (scope === CourseAssessmentScope.Final) return 'final';
    if (!lessonId) throw new BadRequestException('A lesson quiz must be attached to a lesson.');
    return `lesson:${lessonId}`;
  }

  async enroll(userId: string, courseId: string) {
    const course = await this.courseRepo.findOneBy({ id: courseId, isPublished: true });
    if (!course) throw new NotFoundException('Course not found.');

    const existing = await this.enrollmentRepo.findOneBy({ userId, courseId });
    if (existing) return existing;

    const now = new Date();
    try {
      return await this.enrollmentRepo.save(this.enrollmentRepo.create({
        userId,
        courseId,
        status: CourseEnrollmentStatus.InProgress,
        lastLessonId: null,
        startedAt: now,
        lastAccessedAt: now,
        completedAt: null,
      }));
    } catch (error) {
      const raced = await this.enrollmentRepo.findOneBy({ userId, courseId });
      if (raced) return raced;
      throw error;
    }
  }

  private async getCourse(courseId: string) {
    const course = await this.courseRepo.findOne({
      where: { id: courseId, isPublished: true },
      relations: { lessons: true },
      order: { lessons: { orderIndex: 'ASC', id: 'ASC' } },
    });
    if (!course) throw new NotFoundException('Course not found.');
    return { ...course, lessons: this.orderedLessons(course.lessons ?? []) };
  }

  private async getAssessmentState(userId: string, courseId: string) {
    const assessments = await this.assessmentRepo.find({ where: { courseId, isPublished: true } });
    const assessmentIds = assessments.map(({ id }) => id);
    const attempts = assessmentIds.length
      ? await this.attemptRepo.find({
        where: { userId, assessmentId: In(assessmentIds) },
        order: { attemptNumber: 'ASC' },
      })
      : [];
    const currentAttempts = new Map<string, CourseAssessmentAttempt[]>();
    for (const assessment of assessments) {
      currentAttempts.set(assessment.id, attempts.filter((attempt) =>
        attempt.assessmentId === assessment.id && attempt.assessmentVersion === assessment.version,
      ));
    }
    const assessmentByLesson = new Map<string, CourseAssessment>();
    let finalAssessment: CourseAssessment | undefined;
    for (const assessment of assessments) {
      if (assessment.scope === CourseAssessmentScope.Final) finalAssessment = assessment;
      else if (assessment.lessonId) assessmentByLesson.set(assessment.lessonId, assessment);
    }
    return { assessments, assessmentByLesson, finalAssessment, currentAttempts };
  }

  private isAssessmentPassed(
    assessment: CourseAssessment | undefined,
    attempts: Map<string, CourseAssessmentAttempt[]>,
  ) {
    if (!assessment) return true;
    return (attempts.get(assessment.id) ?? []).some((attempt) => attempt.passed);
  }

  private presentAssessment(
    assessment: CourseAssessment,
    attempts: Map<string, CourseAssessmentAttempt[]>,
  ): LearnerAssessment {
    const current = attempts.get(assessment.id) ?? [];
    return {
      id: assessment.id,
      scope: assessment.scope,
      lessonId: assessment.lessonId,
      title: assessment.title,
      passingScore: assessment.passingScore,
      maxAttempts: assessment.maxAttempts,
      version: assessment.version,
      questions: assessment.questions.map(({ id, prompt, options }) => ({ id, prompt, options })),
      attemptCount: current.length,
      attemptsRemaining: assessment.maxAttempts === null ? null : Math.max(0, assessment.maxAttempts - current.length),
      passed: current.some((attempt) => attempt.passed),
      attempts: current.map(({ attemptNumber, scorePercent, passed, submittedAt }) => ({
        attemptNumber,
        scorePercent,
        passed,
        submittedAt,
      })),
    };
  }

  async getClassroom(userId: string, courseId: string, requestedLessonId?: string) {
    const [course, enrollment] = await Promise.all([
      this.getCourse(courseId),
      this.enrollmentRepo.findOneBy({ userId, courseId }),
    ]);
    if (!enrollment) throw new ForbiddenException('Enroll in the course before opening its lessons.');

    const lessons = course.lessons;
    const lessonIds = lessons.map(({ id }) => id);
    const [progressRows, assessmentState, certificate] = await Promise.all([
      lessonIds.length ? this.progressRepo.find({ where: { userId, lessonId: In(lessonIds) } }) : Promise.resolve([]),
      this.getAssessmentState(userId, courseId),
      this.certificateRepo.findOneBy({ userId, courseId }),
    ]);
    const progressByLesson = new Map(progressRows.map((record) => [record.lessonId, record]));

    let prerequisitesPassed = true;
    const classroomLessons = lessons.map((lesson) => {
      const progress = progressByLesson.get(lesson.id);
      const assessment = assessmentState.assessmentByLesson.get(lesson.id);
      const quizPassed = this.isAssessmentPassed(assessment, assessmentState.currentAttempts);
      const isCompleted = progress?.isCompleted === true;
      const isLocked = !prerequisitesPassed;
      const usable = !isLocked;

      prerequisitesPassed = prerequisitesPassed && isCompleted && quizPassed;

      return {
        ...lesson,
        videoUrl: usable ? lesson.videoUrl : null,
        studyGuidePdfUrl: usable ? lesson.studyGuidePdfUrl : null,
        scriptureReference: usable ? lesson.scriptureReference : null,
        discussionQuestions: usable ? lesson.discussionQuestions : null,
        isLocked,
        isCompleted,
        completedAt: progress?.completedAt ?? null,
        quizSummary: assessment ? {
          id: assessment.id,
          scope: assessment.scope,
          lessonId: assessment.lessonId,
          title: assessment.title,
          passed: quizPassed,
        } : null,
        quiz: usable && assessment ? this.presentAssessment(assessment, assessmentState.currentAttempts) : null,
      };
    });

    const allLessonsPassed = prerequisitesPassed;
    const finalExamSummary = assessmentState.finalAssessment ? {
      id: assessmentState.finalAssessment.id,
      scope: assessmentState.finalAssessment.scope,
      lessonId: assessmentState.finalAssessment.lessonId,
      title: assessmentState.finalAssessment.title,
      passed: this.isAssessmentPassed(assessmentState.finalAssessment, assessmentState.currentAttempts),
    } : null;
    const finalExam = allLessonsPassed && assessmentState.finalAssessment
      ? this.presentAssessment(assessmentState.finalAssessment, assessmentState.currentAttempts)
      : null;
    const selectedLesson = requestedLessonId
      ? classroomLessons.find((lesson) => lesson.id === requestedLessonId && !lesson.isLocked)
      : undefined;
    const nextLesson = classroomLessons.find((lesson) => !lesson.isCompleted || (lesson.quiz && !lesson.quiz.passed));

    enrollment.lastAccessedAt = new Date();
    if (selectedLesson) enrollment.lastLessonId = selectedLesson.id;
    await this.enrollmentRepo.save(enrollment);

    return {
      course: { ...course, lessons: classroomLessons },
      enrollment,
      progress: {
        completedLessons: progressRows.filter(({ isCompleted }) => isCompleted).length,
        totalLessons: lessons.length,
        nextLessonId: nextLesson?.id ?? null,
        allLessonsPassed,
      },
      finalExam,
      finalExamSummary,
      certificate,
    };
  }

  private async lessonPrerequisitesPassed(userId: string, lesson: Lesson) {
    const course = await this.courseRepo.findOne({
      where: { id: lesson.courseId },
      relations: { lessons: true },
    });
    if (!course?.isPublished) throw new NotFoundException('Course not found.');

    const ordered = this.orderedLessons(course.lessons ?? []);
    const currentIndex = ordered.findIndex(({ id }) => id === lesson.id);
    if (currentIndex < 0) throw new NotFoundException('Lesson not found.');
    const previousLessons = ordered.slice(0, currentIndex);
    if (previousLessons.length === 0) return true;

    const previousIds = previousLessons.map(({ id }) => id);
    const [progress, assessments] = await Promise.all([
      this.progressRepo.find({ where: { userId, lessonId: In(previousIds), isCompleted: true } }),
      this.assessmentRepo.find({
        where: { courseId: lesson.courseId, lessonId: In(previousIds), scope: CourseAssessmentScope.Lesson, isPublished: true },
      }),
    ]);
    const completedIds = new Set(progress.map(({ lessonId }) => lessonId));
    if (previousLessons.some(({ id }) => !completedIds.has(id))) return false;
    if (assessments.length === 0) return true;

    const passed = await this.attemptRepo.find({
      where: { userId, assessmentId: In(assessments.map(({ id }) => id)), passed: true },
    });
    const latestVersionByAssessment = new Map(assessments.map(({ id, version }) => [id, version]));
    const passedIds = new Set(passed
      .filter((attempt) => latestVersionByAssessment.get(attempt.assessmentId) === attempt.assessmentVersion)
      .map(({ assessmentId }) => assessmentId));
    return previousLessons.every((previous) => {
      const assessment = assessments.find(({ lessonId }) => lessonId === previous.id);
      return !assessment || passedIds.has(assessment.id);
    });
  }

  async saveLessonProgress(userId: string, lessonId: string, dto: SaveLessonProgressDto) {
    const lesson = await this.lessonRepo.findOne({ where: { id: lessonId } });
    if (!lesson) throw new NotFoundException('Lesson not found.');
    const course = await this.courseRepo.findOneBy({ id: lesson.courseId, isPublished: true });
    if (!course) throw new NotFoundException('Course not found.');
    if (!await this.enrollmentRepo.exists({ where: { userId, courseId: lesson.courseId } })) {
      throw new ForbiddenException('Enroll in the course before saving progress.');
    }

    const existing = await this.progressRepo.findOneBy({ userId, lessonId });
    if (dto.isCompleted === false && existing?.isCompleted) {
      throw new BadRequestException('Completed lessons cannot be unmarked.');
    }
    if (dto.isCompleted === true && !await this.lessonPrerequisitesPassed(userId, lesson)) {
      throw new ForbiddenException('Complete the earlier lessons and pass their quizzes first.');
    }

    const fields: Partial<LessonProgress> = { userId, lessonId };
    if (dto.isCompleted === true) {
      fields.isCompleted = true;
      fields.completedAt = existing?.completedAt ?? new Date();
    }
    if (dto.notes !== undefined) fields.notes = dto.notes;
    await this.progressRepo.upsert(fields, ['userId', 'lessonId']);

    const enrollment = await this.enrollmentRepo.findOneByOrFail({ userId, courseId: lesson.courseId });
    enrollment.lastLessonId = lessonId;
    enrollment.lastAccessedAt = new Date();
    await this.enrollmentRepo.save(enrollment);

    return this.progressRepo.findOneByOrFail({ userId, lessonId });
  }

  async getCompletedLessons(userId: string) {
    const rows = await this.progressRepo.find({
      select: { lessonId: true },
      where: { userId, isCompleted: true, lesson: { course: { isPublished: true } } },
    });
    return { completedLessonIds: rows.map(({ lessonId }) => lessonId) };
  }

  async getCourseProgress(userId: string, courseId: string) {
    const course = await this.getCourse(courseId);
    const [progressRecords, assessments, certificate] = await Promise.all([
      course.lessons.length
        ? this.progressRepo.find({ where: { userId, lessonId: In(course.lessons.map(({ id }) => id)) } })
        : Promise.resolve([]),
      this.assessmentRepo.find({ where: { courseId, isPublished: true } }),
      this.certificateRepo.findOneBy({ userId, courseId }),
    ]);
    const progressMap = Object.fromEntries(progressRecords.map((record) => [record.lessonId, {
      isCompleted: record.isCompleted,
      completedAt: record.completedAt,
      notes: record.notes,
    }]));
    const assessmentIds = assessments.map(({ id }) => id);
    const attempts = assessmentIds.length
      ? await this.attemptRepo.find({ where: { userId, assessmentId: In(assessmentIds) } })
      : [];
    const passedAssessmentIds = new Set(attempts
      .filter((attempt) => assessments.some(({ id, version }) => id === attempt.assessmentId && version === attempt.assessmentVersion && attempt.passed))
      .map(({ assessmentId }) => assessmentId));
    return {
      completedLessonsCount: progressRecords.filter(({ isCompleted }) => isCompleted).length,
      totalLessonsCount: course.lessons.length,
      percentComplete: course.lessons.length ? Math.round((progressRecords.filter(({ isCompleted }) => isCompleted).length / course.lessons.length) * 100) : 0,
      progressMap,
      passedAssessmentIds: [...passedAssessmentIds],
      certificate,
    };
  }

  async getAdminAssessments(courseId: string) {
    const course = await this.courseRepo.findOneBy({ id: courseId });
    if (!course) throw new NotFoundException('Course not found.');
    return this.assessmentRepo.find({
      where: { courseId },
      order: { scope: 'ASC', createdAt: 'ASC' },
    });
  }

  async upsertAssessment(courseId: string, userId: string, dto: UpsertCourseAssessmentDto) {
    const course = await this.courseRepo.findOneBy({ id: courseId });
    if (!course) throw new NotFoundException('Course not found.');
    const title = dto.title.trim();
    if (!title) throw new BadRequestException('Assessment title cannot be blank.');

    let lessonId: string | null = null;
    if (dto.scope === CourseAssessmentScope.Lesson) {
      if (!dto.lessonId) throw new BadRequestException('Choose a lesson for this quiz.');
      const lesson = await this.lessonRepo.findOneBy({ id: dto.lessonId, courseId });
      if (!lesson) throw new BadRequestException('The lesson does not belong to this course.');
      lessonId = lesson.id;
    } else if (dto.lessonId) {
      throw new BadRequestException('The final exam belongs to the course, not an individual lesson.');
    }

    const questions = dto.questions.map((question) => {
      const options = question.options.map((option) => option.trim());
      if (options.some((option) => !option) || question.correctOptionIndex >= options.length) {
        throw new BadRequestException('Each question needs at least two options and a valid correct answer.');
      }
      return {
        id: randomUUID(),
        prompt: question.prompt.trim(),
        options,
        correctOptionIndex: question.correctOptionIndex,
        explanation: question.explanation?.trim() || null,
      };
    });
    if (questions.some(({ prompt }) => !prompt)) throw new BadRequestException('Question text cannot be blank.');

    const scopeKey = this.assessmentKey(dto.scope, lessonId);
    let assessment = await this.assessmentRepo.findOneBy({ courseId, scopeKey });
    if (assessment) {
      assessment.title = title;
      assessment.passingScore = dto.passingScore ?? 70;
      assessment.maxAttempts = dto.maxAttempts ?? null;
      assessment.questions = questions;
      assessment.version += 1;
    } else {
      assessment = this.assessmentRepo.create({
        courseId,
        lessonId,
        scope: dto.scope,
        scopeKey,
        title,
        passingScore: dto.passingScore ?? 70,
        maxAttempts: dto.maxAttempts ?? null,
        isPublished: true,
        questions,
        createdBy: userId,
        version: 1,
      });
    }
    return this.assessmentRepo.save(assessment);
  }

  async submitAssessment(userId: string, assessmentId: string, dto: SubmitAssessmentDto) {
    const result = await this.dataSource.transaction(async (manager) => {
      const assessmentRepo = manager.getRepository(CourseAssessment);
      const attemptRepo = manager.getRepository(CourseAssessmentAttempt);
      const enrollmentRepo = manager.getRepository(CourseEnrollment);
      const progressRepo = manager.getRepository(LessonProgress);
      const assessment = await assessmentRepo.findOne({
        where: { id: assessmentId, isPublished: true },
        relations: { course: { lessons: true } },
        lock: { mode: 'pessimistic_write' },
      });
      if (!assessment) throw new NotFoundException('Assessment not found.');
      if (!assessment.course.isPublished) throw new NotFoundException('Course not found.');
      if (!await enrollmentRepo.exists({ where: { userId, courseId: assessment.courseId } })) {
        throw new ForbiddenException('Enroll in the course before taking this test.');
      }

      if (assessment.scope === CourseAssessmentScope.Lesson) {
        if (!assessment.lessonId) throw new BadRequestException('This lesson quiz is not configured correctly.');
        const lesson = assessment.course.lessons.find(({ id }) => id === assessment.lessonId);
        if (!lesson) throw new NotFoundException('Lesson not found.');
        const progress = await progressRepo.findOneBy({ userId, lessonId: lesson.id });
        if (!progress?.isCompleted) throw new ForbiddenException('Mark the lesson complete before taking its quiz.');
        if (!await this.lessonPrerequisitesPassed(userId, lesson)) {
          throw new ForbiddenException('Complete the earlier lessons and pass their quizzes first.');
        }
      } else {
        const lessons = this.orderedLessons(assessment.course.lessons ?? []);
        const lessonIds = lessons.map(({ id }) => id);
        const [progress, quizzes] = await Promise.all([
          lessonIds.length ? progressRepo.find({ where: { userId, lessonId: In(lessonIds), isCompleted: true } }) : Promise.resolve([]),
          assessmentRepo.find({ where: { courseId: assessment.courseId, scope: CourseAssessmentScope.Lesson, isPublished: true } }),
        ]);
        const completedIds = new Set(progress.map(({ lessonId }) => lessonId));
        if (lessons.some(({ id }) => !completedIds.has(id))) {
          throw new ForbiddenException('Complete every lesson before taking the final exam.');
        }
        const quizIds = quizzes.map(({ id }) => id);
        if (quizIds.length) {
          const passedAttempts = await attemptRepo.find({ where: { userId, assessmentId: In(quizIds), passed: true } });
          const currentPasses = new Set(passedAttempts.filter((attempt) =>
            quizzes.some(({ id, version }) => id === attempt.assessmentId && version === attempt.assessmentVersion),
          ).map(({ assessmentId: id }) => id));
          if (quizzes.some(({ id }) => !currentPasses.has(id))) {
            throw new ForbiddenException('Pass every required lesson quiz before taking the final exam.');
          }
        }
      }

      const allAttempts = await attemptRepo.find({
        where: { userId, assessmentId },
        order: { attemptNumber: 'ASC' },
      });
      const currentAttempts = allAttempts.filter((attempt) => attempt.assessmentVersion === assessment.version);
      if (currentAttempts.some(({ passed }) => passed)) {
        throw new ConflictException('You have already passed this test.');
      }
      if (assessment.maxAttempts !== null && currentAttempts.length >= assessment.maxAttempts) {
        throw new ForbiddenException('You have used all allowed attempts for this test.');
      }

      const byQuestion = new Map(dto.answers.map((answer) => [answer.questionId, answer.selectedOptionIndex]));
      if (byQuestion.size !== assessment.questions.length || assessment.questions.some(({ id }) => !byQuestion.has(id))) {
        throw new BadRequestException('Submit exactly one answer for every question.');
      }
      for (const question of assessment.questions) {
        const selected = byQuestion.get(question.id);
        if (selected === undefined || selected < 0 || selected >= question.options.length) {
          throw new BadRequestException('An answer is outside the available options.');
        }
      }

      const correctCount = assessment.questions.filter(({ id, correctOptionIndex }) => byQuestion.get(id) === correctOptionIndex).length;
      const scorePercent = Math.round((correctCount / assessment.questions.length) * 100);
      const passed = scorePercent >= assessment.passingScore;
      const attempt = attemptRepo.create({
        userId,
        assessmentId,
        attemptNumber: allAttempts.length + 1,
        assessmentVersion: assessment.version,
        scorePercent,
        passed,
        answers: dto.answers,
        submittedAt: new Date(),
      });
      await attemptRepo.save(attempt);

      return {
        courseId: assessment.courseId,
        isFinalExam: assessment.scope === CourseAssessmentScope.Final,
        attemptNumber: attempt.attemptNumber,
        scorePercent,
        passed,
        passingScore: assessment.passingScore,
        submittedAt: attempt.submittedAt,
      };
    });
    if (result.passed && result.isFinalExam) {
      const certificate = await this.issueCertificateIfEligible(userId, result.courseId);
      const { courseId: _courseId, isFinalExam: _isFinalExam, ...publicResult } = result;
      return { ...publicResult, certificate };
    }
    const { courseId: _courseId, isFinalExam: _isFinalExam, ...publicResult } = result;
    return publicResult;
  }

  private async issueCertificateIfEligible(userId: string, courseId: string) {
    const existing = await this.certificateRepo.findOneBy({ userId, courseId });
    if (existing) return existing;
    const course = await this.courseRepo.findOne({
      where: { id: courseId, isPublished: true },
      relations: { lessons: true },
    });
    if (!course) return null;
    const lessons = this.orderedLessons(course.lessons ?? []);
    const lessonIds = lessons.map(({ id }) => id);
    const [progress, assessments] = await Promise.all([
      lessonIds.length ? this.progressRepo.find({ where: { userId, lessonId: In(lessonIds), isCompleted: true } }) : Promise.resolve([]),
      this.assessmentRepo.find({ where: { courseId: course.id, isPublished: true } }),
    ]);
    if (progress.length < lessons.length) return null;

    const assessmentIds = assessments.map(({ id }) => id);
    const attempts = assessmentIds.length
      ? await this.attemptRepo.find({ where: { userId, assessmentId: In(assessmentIds), passed: true } })
      : [];
    const passed = new Set(attempts
      .filter((attempt) => assessments.some(({ id, version }) => id === attempt.assessmentId && version === attempt.assessmentVersion))
      .map(({ assessmentId }) => assessmentId));
    const requiredQuizzes = assessments.filter(({ scope }) => scope === CourseAssessmentScope.Lesson);
    const finalExam = assessments.find(({ scope }) => scope === CourseAssessmentScope.Final);
    if (!finalExam || !passed.has(finalExam.id) || requiredQuizzes.some(({ id }) => !passed.has(id))) return null;

    const enrollment = await this.enrollmentRepo.findOne({
      where: { userId, courseId: course.id },
      relations: { user: true },
    });
    if (!enrollment?.user?.fullName?.trim()) return null;
    const issuedAt = new Date();
    enrollment.status = CourseEnrollmentStatus.Completed;
    enrollment.completedAt = issuedAt;
    await this.enrollmentRepo.save(enrollment);

    const verificationCode = randomUUID();
    const certificateNumber = `SAM-${issuedAt.getUTCFullYear()}-${randomBytes(4).toString('hex').toUpperCase()}`;
    return this.certificateRepo.save(this.certificateRepo.create({
      verificationCode,
      certificateNumber,
      userId,
      courseId: course.id,
      studentName: enrollment.user.fullName.trim(),
      courseTitle: course.title,
      instructorName: course.instructorName,
      issuedAt,
    }));
  }

  async getMyLearning(userId: string) {
    const enrollments = await this.enrollmentRepo.find({
      where: { userId },
      relations: { course: true },
      order: { lastAccessedAt: 'DESC' },
    });
    const results = await Promise.all(enrollments.map(async (enrollment) => {
      const course = await this.courseRepo.findOne({
        where: { id: enrollment.courseId },
        relations: { lessons: true },
        order: { lessons: { orderIndex: 'ASC', id: 'ASC' } },
      });
      if (!course) return null;
      const lessons = this.orderedLessons(course.lessons ?? []);
      const lessonIds = lessons.map(({ id }) => id);
      const [progress, assessments, certificate] = await Promise.all([
        lessonIds.length ? this.progressRepo.find({ where: { userId, lessonId: In(lessonIds) } }) : Promise.resolve([]),
        this.assessmentRepo.find({ where: { courseId: course.id, isPublished: true } }),
        this.certificateRepo.findOneBy({ userId, courseId: course.id }),
      ]);
      const completedIds = new Set(progress.filter(({ isCompleted }) => isCompleted).map(({ lessonId }) => lessonId));
      const assessmentIds = assessments.map(({ id }) => id);
      const attempts = assessmentIds.length
        ? await this.attemptRepo.find({ where: { userId, assessmentId: In(assessmentIds), passed: true } })
        : [];
      const currentPasses = new Set(attempts
        .filter((attempt) => assessments.some(({ id, version }) => id === attempt.assessmentId && version === attempt.assessmentVersion))
        .map(({ assessmentId }) => assessmentId));
      const lessonQuiz = new Map(assessments
        .filter(({ scope, lessonId }) => scope === CourseAssessmentScope.Lesson && lessonId)
        .map((assessment) => [assessment.lessonId as string, assessment]));
      const nextLesson = lessons.find(({ id }) => {
        const assessment = lessonQuiz.get(id);
        return !completedIds.has(id) || (assessment !== undefined && !currentPasses.has(assessment.id));
      });
      return {
        enrollment,
        course: {
          id: course.id,
          title: course.title,
          slug: course.slug,
          description: course.description,
          thumbnailUrl: course.thumbnailUrl,
          category: course.category,
          language: course.language,
          instructorName: course.instructorName,
        },
        totalDuration: lessons.reduce((total, lesson) => total + lesson.duration, 0),
        completedLessons: completedIds.size,
        totalLessons: lessons.length,
        percentComplete: lessons.length ? Math.round((completedIds.size / lessons.length) * 100) : 0,
        nextLesson: nextLesson ? { id: nextLesson.id, title: nextLesson.title } : null,
        testsCount: assessments.length,
        certificate,
      };
    }));
    return results.filter((item): item is NonNullable<typeof item> => item !== null);
  }

  async getAdminEnrollments(courseId: string) {
    const course = await this.courseRepo.findOneBy({ id: courseId });
    if (!course) throw new NotFoundException('Course not found.');
    const enrollments = await this.enrollmentRepo.find({
      where: { courseId },
      relations: { user: true },
      order: { lastAccessedAt: 'DESC' },
    });
    const lessons = await this.lessonRepo.find({ where: { courseId } });
    const lessonIds = lessons.map(({ id }) => id);
    const userIds = enrollments.map(({ userId }) => userId);
    const [progress, certificates] = await Promise.all([
      lessonIds.length && userIds.length ? this.progressRepo.find({ where: { lessonId: In(lessonIds), userId: In(userIds) } }) : Promise.resolve([]),
      userIds.length ? this.certificateRepo.find({ where: { courseId, userId: In(userIds) } }) : Promise.resolve([]),
    ]);
    const result = enrollments.map((enrollment) => {
      const studentProgress = progress.filter((item) => item.userId === enrollment.userId && item.isCompleted);
      return {
        id: enrollment.id,
        userId: enrollment.userId,
        fullName: enrollment.user.fullName,
        email: enrollment.user.email,
        status: enrollment.status,
        startedAt: enrollment.startedAt,
        lastAccessedAt: enrollment.lastAccessedAt,
        completedAt: enrollment.completedAt,
        completedLessons: studentProgress.length,
        totalLessons: lessons.length,
        percentComplete: lessons.length ? Math.round((studentProgress.length / lessons.length) * 100) : 0,
        certificate: certificates.find(({ userId }) => userId === enrollment.userId) ?? null,
      };
    });
    return { courseId, total: result.length, enrollments: result };
  }

  async verifyCertificate(code: string) {
    const certificate = await this.certificateRepo.findOneBy({ verificationCode: code });
    if (!certificate) throw new NotFoundException('Certificate not found.');
    return {
      certificateNumber: certificate.certificateNumber,
      studentName: certificate.studentName,
      courseTitle: certificate.courseTitle,
      instructorName: certificate.instructorName,
      issuedAt: certificate.issuedAt,
      verificationCode: certificate.verificationCode,
    };
  }
}
