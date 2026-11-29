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
    <div className={`fixed inset-0 -z-10 pointer-events-none overflow-hidden bg-[#180A00] ${className}`}>
      <Image
        src="/world-map-bg.png"
        alt="World Map Background"
        fill
        sizes="100vw"
        className={`object-cover object-top transition-opacity duration-700 ${
          isVivid
            ? "opacity-95 mix-blend-screen"
            : "opacity-65 mix-blend-screen"
        }`}
        priority
      />
      {/* Lớp hòa sắc Thiên Đàng Deep Amber & Burnt Orange uy nghi */}
      <div
        className={`absolute inset-0 transition-all duration-700 ${
          isVivid
            ? "bg-gradient-to-b from-[#2A0E00]/75 via-[#501D00]/50 to-[#140600]/80"
            : "bg-gradient-to-b from-[#2A0E00]/90 via-[#481A00]/75 to-[#140600]/95"
        }`}
      />
      <div
        className={`absolute inset-0 ${
          isVivid
            ? "bg-radial-[circle_at_center] from-[#D96C00]/20 via-transparent to-black/40"
            : "bg-radial-[circle_at_center] from-[#D96C00]/12 via-transparent to-black/50"
        }`}
      />
    </div>
  );
}
