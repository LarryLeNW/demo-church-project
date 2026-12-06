import { LibraryResourceEditor } from "@/components/admin/library-resource-editor";

export default async function EditLibraryResourcePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <LibraryResourceEditor key={id} resourceId={id} />;
}
