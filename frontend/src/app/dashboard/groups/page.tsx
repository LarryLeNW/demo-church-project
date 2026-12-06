"use client";

import React from "react";
import { AdminDevPlaceholder } from "@/components/admin/admin-dev-placeholder";
import { Users2 } from "lucide-react";

export default function AdminGroupsPage() {
  return (
    <AdminDevPlaceholder
      titleVi="Quản Lý Nhóm Nhỏ (Life Groups)"
      titleEn="Small Groups / Life Groups Management"
      icon={Users2}
    />
  );
}
