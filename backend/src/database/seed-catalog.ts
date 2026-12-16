import 'reflect-metadata';
import { ConfigService } from '@nestjs/config';
import { constants } from 'node:fs';
import { copyFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DataSource, In } from 'typeorm';
import { MEDIA_DIRECTORY, MEDIA_URL } from '../common/media/media-upload.interceptor.js';
import { NodeEnv, validateEnv, type EnvironmentVariables } from '../config/env.validation.js';
import { Course } from '../courses/entities/course.entity.js';
import { CourseAssessment } from '../courses/entities/course-assessment.entity.js';
import { Lesson } from '../courses/entities/lesson.entity.js';
import { CourseCategory, CourseLanguage, CourseAssessmentScope } from '../courses/enums/course.enums.js';
import { LibraryResource } from '../library/entities/library-resource.entity.js';
import { LibraryCategory, LibraryResourceType } from '../library/enums/library.enums.js';
import { Role } from '../common/enums/role.enum.js';
import { User } from '../users/entities/user.entity.js';
import { mysqlConnectionOptions } from './database.options.js';

type Topic = [titleVi: string, titleEn: string, course: CourseCategory, library: LibraryCategory, cover: string, reading: string];
type PreviewLesson = Pick<Lesson, 'title' | 'duration'> & Partial<Lesson>;

const topics: Topic[] = [
  ['Nền tảng đức tin', 'Foundations of Faith', CourseCategory.Discipleship, LibraryCategory.Discipleship, 'biblical-teaching', 'Rô-ma 10:8–17 | Romans 10:8–17'],
  ['Đọc Kinh Thánh theo văn cảnh', 'Reading Scripture in Context', CourseCategory.Theology, LibraryCategory.Theology, 'bible-study-pews', 'Lu-ca 24:25–35 | Luke 24:25–35'],
  ['Thói quen tĩnh nguyện', 'Daily Devotional Habits', CourseCategory.Discipleship, LibraryCategory.Habits, 'devotional-bible', 'Thi Thiên 1:1–3 | Psalm 1:1–3'],
  ['Hướng dẫn nhóm nhỏ', 'Leading a Small Group', CourseCategory.Leadership, LibraryCategory.Leadership, 'small-group-hands', 'Công Vụ 2:42–47 | Acts 2:42–47'],
  ['Giới thiệu Tân Ước', 'Introduction to the New Testament', CourseCategory.Theology, LibraryCategory.Theology, 'biblical-teaching', 'Lu-ca 1:1–4 | Luke 1:1–4'],
  ['Dạy Kinh Thánh cho thiếu nhi', 'Teaching Scripture to Children', CourseCategory.SundaySchool, LibraryCategory.Theology, 'practical-training', 'Phục Truyền 6:4–9 | Deuteronomy 6:4–9'],
  ['Phục vụ với lòng khiêm nhường', 'Serving with Humility', CourseCategory.Leadership, LibraryCategory.Leadership, 'outreach', 'Mác 10:42–45 | Mark 10:42–45'],
  ['Đồng hành qua những ngày khó khăn', 'Walking with Others in Hard Times', CourseCategory.SermonArchive, LibraryCategory.Discipleship, 'coaching', 'Ga-la-ti 6:1–5 | Galatians 6:1–5'],
  ['Nuôi dưỡng đức tin trong gia đình', 'Nurturing Faith at Home', CourseCategory.MarriageFamily, LibraryCategory.Habits, 'church-prayer', 'Cô-lô-se 3:12–17 | Colossians 3:12–17'],
  ['Ghi nhớ Lời Chúa', 'Memorizing Scripture', CourseCategory.Youth, LibraryCategory.Habits, 'devotional-bible', 'Thi Thiên 119:9–16 | Psalm 119:9–16'],
  ['Đồng hành với tân tín hữu', 'Walking with New Believers', CourseCategory.Discipleship, LibraryCategory.Discipleship, 'coaching', 'I Tê-sa-lô-ni-ca 2:7–12 | 1 Thessalonians 2:7–12'],
  ['Chuẩn bị bài chia sẻ Kinh Thánh', 'Preparing a Bible Message', CourseCategory.Leadership, LibraryCategory.Leadership, 'bible-study-pews', 'Nê-hê-mi 8:1–8 | Nehemiah 8:1–8'],
  ['Hướng dẫn thảo luận Kinh Thánh', 'Facilitating Bible Discussions', CourseCategory.SundaySchool, LibraryCategory.Theology, 'small-group-hands', 'Gia-cơ 1:19–25 | James 1:19–25'],
];

const covers: Record<LibraryCategory, string> = {
  [LibraryCategory.Theology]: '/covers/discipleship-101.svg',
  [LibraryCategory.Discipleship]: '/covers/discipleship-101.svg',
  [LibraryCategory.Habits]: '/covers/bible-habit.svg',
  [LibraryCategory.Leadership]: '/covers/leadership-foundations.svg',
};

const languages = [CourseLanguage.Vietnamese, CourseLanguage.English, CourseLanguage.Bilingual];
const instructor = 'S.A.M. Demo';

function demoId(group: 1 | 2 | 3 | 4, index: number): string {
  return `af0da7a0-8609-4d77-800${group}-${String(index).padStart(12, '0')}`;
}

const media = {
  notes: { source: 'study-notes.pdf', name: `${demoId(4, 1)}.pdf` },
  worksheet: { source: 'worksheet.pdf', name: `${demoId(4, 2)}.pdf` },
  video: { source: 'video-preview.webm', name: `${demoId(4, 3)}.webm` },
  readingLesson: { source: 'lesson-reading.webm', name: `${demoId(4, 4)}.webm` },
  faithLesson: { source: 'lesson-faith.webm', name: `${demoId(4, 5)}.webm` },
};

async function copyDemoMedia(): Promise<void> {
  await mkdir(MEDIA_DIRECTORY, { recursive: true });
  await Promise.all(Object.values(media).map(async ({ source, name }) => {
    const fixture = fileURLToPath(new URL(`../../data/catalog-demo/${source}`, import.meta.url));
    try {
      await copyFile(fixture, join(MEDIA_DIRECTORY, name), constants.COPYFILE_EXCL);
    } catch (error) {
      if (!(error instanceof Error && 'code' in error && error.code === 'EEXIST')) throw error;
    }
  }));
}

async function seedCatalog(): Promise<void> {
  const env = validateEnv(process.env);
  if (env.NODE_ENV === NodeEnv.Production) {
    throw new Error('Chỉ chạy seed danh mục mẫu trong môi trường development hoặc test.');
  }

  const courseRows = topics.map(([vi, en, category, , cover], index) => {
    const language = languages[index % languages.length];
    return {
      id: demoId(1, index + 1),
      slug: `demo-catalog-course-${index + 1}`,
      title: `[Demo] ${language === CourseLanguage.English ? en : vi}`,
      description: language === CourseLanguage.English
        ? `A sample course on ${en} with a lesson outline and a study guide.`
        : `Khóa học mẫu về ${vi}, có đề cương bài học và tài liệu thảo luận.`,
      thumbnailUrl: `/ministry/${cover}.jpg`,
      category,
      language,
      instructorName: instructor,
      isPublished: true,
      orderIndex: 101 + index,
    };
  });
  courseRows.push({
    ...courseRows[0],
    id: demoId(1, 99),
    slug: 'demo-catalog-course-draft',
    title: '[Demo] Khóa học bản nháp',
    isPublished: false,
    orderIndex: 199,
  });

  const learningDemoCourse = {
    id: demoId(1, 100),
    slug: 'demo-lo-trinh-mon-do-hoa',
    title: '[Demo] Lộ trình môn đồ hóa',
    description: 'Khóa học mẫu để xem ghi danh, học tuần tự, quiz từng bài, thi cuối khóa và cấp chứng chỉ.',
    thumbnailUrl: '/ministry/biblical-teaching.jpg',
    category: CourseCategory.Discipleship,
    language: CourseLanguage.Bilingual,
    instructorName: instructor,
    isPublished: true,
    orderIndex: 300,
  };

  const originalLessons = courseRows.flatMap((course, index) => {
    const english = course.language === CourseLanguage.English;
    const titles = english ? ['Reading and reflection', 'Discussion and application'] : ['Đọc và suy ngẫm', 'Thảo luận và áp dụng'];
    return titles.map((title, lessonIndex) => ({
      id: demoId(2, index * titles.length + lessonIndex + 1),
      courseId: course.id,
      title,
      slug: `demo-lesson-${lessonIndex + 1}`,
      duration: lessonIndex === 0 ? 720 : 1080,
      scriptureReference: '2 Timothy 3:16–17',
      studyGuidePdfUrl: `${MEDIA_URL}/${media.notes.name}`,
      orderIndex: lessonIndex + 1,
    }));
  });

  const previewLessons = courseRows.flatMap((course, index) => {
    const [topicVi, topicEn, , , , reading] = topics[index % topics.length];
    const english = course.language === CourseLanguage.English;
    const label = (vi: string, en: string) => english ? en : vi;
    const lessons: PreviewLesson[] = [
      {
        title: label('Video: Đọc Kinh Thánh có chủ đích', 'Video: Reading Scripture with purpose'),
        duration: 15,
        videoUrl: `${MEDIA_URL}/${media.readingLesson.name}`,
      },
      {
        title: label('Đọc phân đoạn Kinh Thánh', 'Read the Scripture passage'),
        duration: 300,
        scriptureReference: reading,
      },
      {
        title: label('Thực hành với phiếu bài tập', 'Practice with a worksheet'),
        duration: 600,
        studyGuidePdfUrl: `${MEDIA_URL}/${media.worksheet.name}`,
      },
      {
        title: label('Thảo luận nhóm và áp dụng', 'Discuss and apply in a small group'),
        duration: 900,
        scriptureReference: reading,
        discussionQuestions: [
          label(`Một chi tiết nào trong phân đoạn giúp bạn hiểu rõ hơn chủ đề “${topicVi}”?`,
            `Which detail in the passage helps you understand “${topicEn}” more clearly?`),
          label('Bạn muốn thực hành điều gì trong tuần này? Ai có thể đồng hành cùng bạn?',
            'What will you put into practice this week? Who could walk alongside you?'),
        ],
      },
    ];

    if (index === 0) {
      lessons.push({
        title: 'Suy ngẫm qua video: Đức tin đến từ việc nghe',
        duration: 15,
        videoUrl: `${MEDIA_URL}/${media.faithLesson.name}`,
        scriptureReference: reading,
        studyGuidePdfUrl: `${MEDIA_URL}/${media.notes.name}`,
        discussionQuestions: [
          'Theo Rô-ma 10:14–17, việc nghe và việc tin liên hệ với nhau thế nào?',
          'Bạn có thể chia sẻ niềm hy vọng của mình với ai trong tuần này?',
        ],
      });
    }

    return lessons.map((lesson, lessonIndex) => ({
      ...lesson,
      id: demoId(2, 101 + index * 10 + lessonIndex),
      courseId: course.id,
      slug: `demo-lesson-${lessonIndex + 3}`,
      orderIndex: lessonIndex + 3,
    }));
  });
  const learningDemoLessons = [
    {
      id: demoId(2, 501),
      courseId: learningDemoCourse.id,
      title: 'Bài 1: Bắt đầu đời sống mới',
      slug: 'demo-bat-dau-doi-song-moi',
      videoUrl: `${MEDIA_URL}/${media.faithLesson.name}`,
      duration: 15,
      scriptureReference: 'Giăng 3:1–17 | John 3:1–17',
      studyGuidePdfUrl: `${MEDIA_URL}/${media.notes.name}`,
      discussionQuestions: ['Ân điển thay đổi cách bạn nhìn về đời sống mới như thế nào?'],
      orderIndex: 1,
    },
    {
      id: demoId(2, 502),
      courseId: learningDemoCourse.id,
      title: 'Bài 2: Lời Chúa và đời sống cầu nguyện',
      slug: 'demo-loi-chua-va-cau-nguyen',
      videoUrl: `${MEDIA_URL}/${media.readingLesson.name}`,
      duration: 15,
      scriptureReference: 'Thi Thiên 119:105 | Psalm 119:105',
      studyGuidePdfUrl: `${MEDIA_URL}/${media.worksheet.name}`,
      discussionQuestions: ['Bạn có thể dành thời gian nào trong tuần để đọc Kinh Thánh và cầu nguyện?'],
      orderIndex: 2,
    },
    {
      id: demoId(2, 503),
      courseId: learningDemoCourse.id,
      title: 'Bài 3: Phục vụ với tinh thần khiêm nhường',
      slug: 'demo-phuc-vu-khiem-nhuong',
      videoUrl: `${MEDIA_URL}/${media.video.name}`,
      duration: 4,
      scriptureReference: 'Mác 10:42–45 | Mark 10:42–45',
      studyGuidePdfUrl: `${MEDIA_URL}/${media.notes.name}`,
      discussionQuestions: ['Một cách cụ thể bạn có thể phục vụ người khác trong tuần này là gì?'],
      orderIndex: 3,
    },
  ];
  const lessonRows = [...originalLessons, ...previewLessons, ...learningDemoLessons];

  const demoAssessmentSeeds = [
    {
      lessonId: demoId(2, 501),
      scope: CourseAssessmentScope.Lesson,
      scopeKey: `lesson:${demoId(2, 501)}`,
      title: 'Quiz bài 1: Đời sống mới',
      questions: [
        { id: demoId(4, 501), prompt: 'Theo Ê-phê-sô 2:8–9, sự cứu rỗi đến bởi điều gì?', options: ['Việc làm của con người', 'Ân điển bởi đức tin', 'Kiến thức thế gian', 'Dòng dõi gia đình'], correctOptionIndex: 1, explanation: 'Sự cứu rỗi là món quà bởi ân điển, nhận lãnh qua đức tin.' },
        { id: demoId(4, 502), prompt: 'Trong Đấng Christ, người tin nhận được điều gì?', options: ['Một đời sống mới', 'Sự miễn trừ mọi khó khăn', 'Quyền phán xét người khác'], correctOptionIndex: 0, explanation: '2 Cô-rinh-tô 5:17 nói người ở trong Đấng Christ là tạo vật mới.' },
      ],
    },
    {
      lessonId: demoId(2, 502),
      scope: CourseAssessmentScope.Lesson,
      scopeKey: `lesson:${demoId(2, 502)}`,
      title: 'Quiz bài 2: Lời Chúa và cầu nguyện',
      questions: [
        { id: demoId(4, 503), prompt: 'Thi Thiên 119:105 ví Lời Chúa như điều gì?', options: ['Ngọn đèn cho chân và ánh sáng cho đường lối', 'Một bản đồ địa lý', 'Một lời hứa về sự giàu có'], correctOptionIndex: 0, explanation: 'Lời Chúa soi dẫn các bước đi và đường lối của người tin.' },
        { id: demoId(4, 504), prompt: 'Cầu nguyện giúp người tin làm gì?', options: ['Thay đổi ý muốn Chúa', 'Tương giao với Chúa và trình dâng điều lo lắng', 'Tránh mọi trách nhiệm'], correctOptionIndex: 1, explanation: 'Cầu nguyện là tương giao và phó thác, không phải cách điều khiển Chúa.' },
      ],
    },
    {
      lessonId: demoId(2, 503),
      scope: CourseAssessmentScope.Lesson,
      scopeKey: `lesson:${demoId(2, 503)}`,
      title: 'Quiz bài 3: Phục vụ khiêm nhường',
      questions: [
        { id: demoId(4, 505), prompt: 'Chúa Jesus dạy người lớn nhất phải là người như thế nào?', options: ['Người được phục vụ nhiều nhất', 'Người làm tôi tớ phục vụ mọi người', 'Người có địa vị cao nhất'], correctOptionIndex: 1, explanation: 'Mác 10:43–45 đặt sự phục vụ làm khuôn mẫu lãnh đạo.' },
        { id: demoId(4, 506), prompt: 'Động cơ phục vụ theo gương Đấng Christ là gì?', options: ['Tình yêu và sự khiêm nhường', 'Danh tiếng cá nhân', 'Sự ganh đua'], correctOptionIndex: 0, explanation: 'Người tin phục vụ vì yêu thương, noi theo sự hy sinh của Chúa.' },
      ],
    },
    {
      lessonId: null,
      scope: CourseAssessmentScope.Final,
      scopeKey: 'final',
      title: 'Thi cuối khóa: Nền tảng môn đồ hóa',
      questions: [
        { id: demoId(4, 507), prompt: 'Điều gì là nền tảng của sự cứu rỗi?', options: ['Ân điển Đức Chúa Trời nhận lãnh bởi đức tin', 'Thành tích phục vụ', 'Sự hiểu biết hoàn hảo'], correctOptionIndex: 0, explanation: 'Ê-phê-sô 2:8–9.' },
        { id: demoId(4, 508), prompt: 'Lời Chúa có vai trò nào trong đời sống người tin?', options: ['Soi dẫn và dạy dỗ', 'Chỉ dùng trong ngày nhóm', 'Thay thế sự cầu nguyện'], correctOptionIndex: 0, explanation: 'Kinh Thánh hướng dẫn đời sống và sự thực hành đức tin.' },
        { id: demoId(4, 509), prompt: 'Theo gương Chúa Jesus, người lãnh đạo phục vụ bằng tinh thần nào?', options: ['Khiêm nhường và yêu thương', 'Ép buộc và tự tôn', 'Tìm phần thưởng trước hết'], correctOptionIndex: 0, explanation: 'Mác 10:45 cho thấy Chúa đến để phục vụ.' },
      ],
    },
  ];

  const bookRows = topics.map(([vi, en, , category], index) => ({
    id: demoId(3, index + 1),
    type: LibraryResourceType.Book,
    titleVi: `[Demo] Sổ tay ${vi}`,
    titleEn: `[Demo] Study Notes: ${en}`,
    descriptionVi: `Tài liệu mẫu về ${vi}. Dùng để thử tìm kiếm, lọc chủ đề và mở tệp.`,
    descriptionEn: `Sample study notes on ${en}. Use this entry to test search, category filters, and document links.`,
    author: instructor,
    category,
    coverUrl: covers[category],
    fileUrl: `${MEDIA_URL}/${(index % 2 === 0 ? media.notes : media.worksheet).name}`,
    pages: 1,
    format: 'PDF',
    isPublished: true,
    orderIndex: 101 + index,
  }));
  bookRows.push({
    ...bookRows[0],
    id: demoId(3, 99),
    titleVi: '[Demo] Tài liệu bản nháp',
    titleEn: '[Demo] Draft library resource',
    isPublished: false,
    orderIndex: 199,
  });

  const videoRows = topics.slice(0, 3).map(([vi, en, , category, cover], index) => ({
    id: demoId(3, 50 + index),
    type: LibraryResourceType.Video,
    titleVi: `[Demo] Video thử nghiệm: ${vi}`,
    titleEn: `[Demo] Playback Test: ${en}`,
    descriptionVi: 'Đoạn video ngắn dùng để thử trình phát của thư viện.',
    descriptionEn: 'A short sample clip for testing the library video player.',
    author: instructor,
    category,
    coverUrl: `/ministry/${cover}.jpg`,
    videoUrl: `${MEDIA_URL}/${media.video.name}`,
    duration: 4,
    isPublished: true,
    orderIndex: 101 + index,
  }));

  const dataSource = new DataSource({
    ...mysqlConnectionOptions(new ConfigService<EnvironmentVariables, true>(env)),
    entities: [Course, Lesson, CourseAssessment, LibraryResource, User],
  });

  await dataSource.initialize();
  try {
    await copyDemoMedia();
    const counts = await dataSource.transaction(async (manager) => {
      const courses = manager.getRepository(Course);
      const lessons = manager.getRepository(Lesson);
      const assessments = manager.getRepository(CourseAssessment);
      const resources = manager.getRepository(LibraryResource);
      const resourceRows = [...bookRows, ...videoRows];
      const allCourseRows = [...courseRows, learningDemoCourse];

      const existingCourses = await courses.findBy({ id: In(allCourseRows.map(({ id }) => id)) });
      const existingLessons = await lessons.findBy({ id: In(lessonRows.map(({ id }) => id)) });
      const existingResources = await resources.findBy({ id: In(resourceRows.map(({ id }) => id)) });

      const courseIds = new Set(existingCourses.map(({ id }) => id));
      const lessonIds = new Set(existingLessons.map(({ id }) => id));
      const resourceIds = new Set(existingResources.map(({ id }) => id));
      const newCourses = allCourseRows.filter(({ id }) => !courseIds.has(id));
      const newLessons = lessonRows.filter(({ id }) => !lessonIds.has(id));
      const newResources = resourceRows.filter(({ id }) => !resourceIds.has(id));

      if (newCourses.length) await courses.insert(newCourses);
      if (newLessons.length) await lessons.insert(newLessons);
      if (newResources.length) await resources.insert(newResources);

      const existingAssessmentKeys = new Set((await assessments.find({
        where: { courseId: learningDemoCourse.id },
        select: { scopeKey: true },
      })).map(({ scopeKey }) => scopeKey));
      const missingAssessments = demoAssessmentSeeds.filter(({ scopeKey }) => !existingAssessmentKeys.has(scopeKey));
      if (missingAssessments.length > 0) {
        const creator = await manager.getRepository(User).findOne({
          where: { role: Role.Admin, isActive: true },
          order: { createdAt: 'ASC' },
        });
        if (!creator) {
          throw new Error('Create an active admin account before seeding the demo assessments.');
        }

        for (const assessment of missingAssessments) {
          await assessments.save(assessments.create({
            ...assessment,
            courseId: learningDemoCourse.id,
            passingScore: 70,
            maxAttempts: 3,
            isPublished: true,
            version: 1,
            createdBy: creator.id,
          }));
        }
      }

      return {
        courses: newCourses.length,
        lessons: newLessons.length,
        assessments: missingAssessments.length,
        resources: newResources.length,
      };
    });

    console.log(`Đã thêm ${counts.courses} khóa học, ${counts.lessons} bài học, ${counts.assessments} bài kiểm tra và ${counts.resources} tài liệu mẫu.`);
  } finally {
    await dataSource.destroy();
  }
}

seedCatalog().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Không thể tạo dữ liệu mẫu cho danh mục.');
  process.exitCode = 1;
});
