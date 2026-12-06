import { CourseEditor } from "@/components/admin/course-editor";

export default async function EditCoursePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <CourseEditor key={slug} slug={slug} />;
}
