"use client";

import React from "react";
import { AdminDevPlaceholder } from "@/components/admin/admin-dev-placeholder";
import { HeartHandshake } from "lucide-react";

export default function AdminPrayersPage() {
  return (
    <AdminDevPlaceholder
      titleVi="Duyệt Yêu Cầu Cầu Thay & Chăm Sóc"
      titleEn="Prayer Requests & Pastoral Care"
      icon={HeartHandshake}
    />
  );
}
