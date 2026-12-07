import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { apiFetch, ApiError } from "@/lib/api/client";
import type { Course } from "@/lib/api/courses";
import { CourseClassroom } from "./course-classroom";
import { CourseNotice } from "./course-notice";

interface CoursePageProps {
  params: Promise<{ slug: string }>;
}

const getCourse = cache(async (slug: string) => {
  try {
    return await apiFetch<Course>(`/courses/${encodeURIComponent(slug)}`, { auth: false });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
});

export async function generateMetadata({ params }: CoursePageProps): Promise<Metadata> {
  const { slug } = await params;
  const course = await getCourse(slug).catch(() => null);
  return course
    ? { title: `${course.title} | SAM`, description: course.description ?? undefined }
    : { title: "Courses | SAM" };
}

export default async function CoursePage({ params }: CoursePageProps) {
  const { slug } = await params;
  let course: Course | null;
  try {
    course = await getCourse(slug);
  } catch {
    return <CourseNotice unavailable />;
  }

  if (!course) notFound();
  return <CourseClassroom course={course} />;
}
