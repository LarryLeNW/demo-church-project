"use client";

import React from "react";
import { AdminDevPlaceholder } from "@/components/admin/admin-dev-placeholder";
import { Video } from "lucide-react";

export default function AdminSermonsPage() {
  return (
    <AdminDevPlaceholder
      titleVi="Kho Bài Giảng & Video Mục Vụ"
      titleEn="Sermon Vault & Media Management"
      icon={Video}
    />
  );
}
