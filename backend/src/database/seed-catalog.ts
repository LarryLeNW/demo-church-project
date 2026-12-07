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
import { Lesson } from '../courses/entities/lesson.entity.js';
import { CourseCategory, CourseLanguage } from '../courses/enums/course.enums.js';
import { LibraryResource } from '../library/entities/library-resource.entity.js';
import { LibraryCategory, LibraryResourceType } from '../library/enums/library.enums.js';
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
  const lessonRows = [...originalLessons, ...previewLessons];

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
    entities: [Course, Lesson, LibraryResource],
  });

  await dataSource.initialize();
  try {
    await copyDemoMedia();
    const counts = await dataSource.transaction(async (manager) => {
      const courses = manager.getRepository(Course);
      const lessons = manager.getRepository(Lesson);
      const resources = manager.getRepository(LibraryResource);
      const resourceRows = [...bookRows, ...videoRows];

      const existingCourses = await courses.findBy({ id: In(courseRows.map(({ id }) => id)) });
      const existingLessons = await lessons.findBy({ id: In(lessonRows.map(({ id }) => id)) });
      const existingResources = await resources.findBy({ id: In(resourceRows.map(({ id }) => id)) });

      const courseIds = new Set(existingCourses.map(({ id }) => id));
      const lessonIds = new Set(existingLessons.map(({ id }) => id));
      const resourceIds = new Set(existingResources.map(({ id }) => id));
      const newCourses = courseRows.filter(({ id }) => !courseIds.has(id));
      const newLessons = lessonRows.filter(({ id }) => !lessonIds.has(id));
      const newResources = resourceRows.filter(({ id }) => !resourceIds.has(id));

      if (newCourses.length) await courses.insert(newCourses);
      if (newLessons.length) await lessons.insert(newLessons);
      if (newResources.length) await resources.insert(newResources);

      return { courses: newCourses.length, lessons: newLessons.length, resources: newResources.length };
    });

    console.log(`Đã thêm ${counts.courses} khóa học, ${counts.lessons} bài học và ${counts.resources} tài liệu mẫu.`);
  } finally {
    await dataSource.destroy();
  }
}

seedCatalog().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Không thể tạo dữ liệu mẫu cho danh mục.');
  process.exitCode = 1;
});
