import { notFound } from "next/navigation";
import { LibraryResourceEditor } from "@/components/admin/library-resource-editor";

export default async function NewLibraryResourcePage({ params }: { params: Promise<{ type: string }> }) {
  const { type } = await params;
  if (type !== "book" && type !== "video") notFound();
  return <LibraryResourceEditor key={type} initialType={type} />;
}
