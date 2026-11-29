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
    <div className={`fixed inset-0 -z-10 pointer-events-none overflow-hidden bg-[#FFF1E6] ${className}`}>
      <Image
        src="/world-map-bg.png"
        alt="World Map Background"
        fill
        sizes="100vw"
        className={`object-cover object-top transition-opacity duration-700 ${
          isVivid ? "opacity-75" : "opacity-60"
        } mix-blend-multiply`}
        style={{
          filter: "sepia(0.85) hue-rotate(345deg) saturate(2.5) contrast(1.15)",
        }}
        priority
      />
      {/* Lớp ánh sáng hổ phách ấm áp tỏa từ tâm, giữ nguyên hình hài bản đồ thế giới rõ nét */}
      <div className="absolute inset-0 bg-radial-[circle_at_50%_25%] from-white/35 via-transparent to-[#F2B277]/15" />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#F2B277]/25" />
    </div>
  );
}
