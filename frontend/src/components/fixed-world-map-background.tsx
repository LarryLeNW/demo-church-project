"use client";

import React from "react";
import Image from "next/image";

interface FixedWorldMapBackgroundProps {
  variant?: "default" | "vivid" | "clear";
  className?: string;
}

export function FixedWorldMapBackground({
  variant = "default",
  className = "",
}: FixedWorldMapBackgroundProps) {
  const isVivid = variant === "vivid" || variant === "clear";

  return (
    <div className={`fixed inset-0 -z-10 pointer-events-none overflow-hidden bg-[#FFF5ED] ${className}`}>
      <Image
        src="/world-map-bg.png"
        alt="World Map Background"
        fill
        sizes="100vw"
        className={`object-cover object-top ${isVivid ? "opacity-35" : "opacity-20"} mix-blend-multiply transition-opacity duration-700`}
        priority
      />
      {/* Nền Thánh Khiết Lụa Đào Peach Veil (#FFF1E6) kết hợp ánh sáng Soft Apricot (#F2B277) ấm áp, rực rỡ */}
      <div className={`absolute inset-0 bg-gradient-to-b ${isVivid ? "from-[#FFF8F2]/85 via-[#FFF1E6]/75 to-[#FDEBDD]/85" : "from-[#FFF8F2]/95 via-[#FFF1E6]/90 to-[#FDEBDD]/95"}`} />
      <div className="absolute inset-0 bg-radial-[circle_at_center] from-[#D96C00]/12 via-transparent to-transparent" />
    </div>
  );
}
