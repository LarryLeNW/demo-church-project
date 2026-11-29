"use client";

import React, { useState, useRef, useEffect } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import { CountryFlag } from "@/components/ui/country-flag";
import { ChevronDown, Check } from "lucide-react";
import { cn } from "@/lib/cn";

export interface LanguageSwitcherProps {
  className?: string;
  variant?: "subtle" | "default" | "parchment" | "glass";
  align?: "left" | "right";
  size?: "sm" | "md";
}

export function LanguageSwitcher({
  className,
  variant = "subtle",
  align = "right",
  size = "sm",
}: LanguageSwitcherProps) {
  const { lang, setLang, isEn } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [isOpen]);

  const variantStyles = {
    subtle:
      "bg-[#FFF5ED] hover:bg-[#FCE2CE] text-[#6A2E00] border-[#F2B277]/50 focus:border-[#D96C00]",
    default:
      "bg-white hover:bg-[#FFF5ED] text-[#2B1200] border-[#F2B277]/50 focus:border-[#D96C00]",
    parchment:
      "bg-[#FFF9F3] hover:bg-[#FFF5ED] text-[#6A2E00] border-[#F2B277]/50 focus:border-[#D96C00]",
    glass:
      "bg-white/80 hover:bg-white text-[#6A2E00] border-[#F2B277]/50 focus:border-[#D96C00] shadow-2xs",
  };

  const isSmall = size === "sm";

  const options: { value: "VI" | "EN"; label: string; fullLabel: string }[] = [
    { value: "VI", label: "VI", fullLabel: "Tiếng Việt" },
    { value: "EN", label: "EN", fullLabel: "English" },
  ];

  return (
    <div
      ref={dropdownRef}
      className={cn("relative inline-block shrink-0 text-left", className)}
    >
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setIsOpen(false);
          if (e.key === "ArrowDown" && !isOpen) {
            e.preventDefault();
            setIsOpen(true);
          }
        }}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={isEn ? "Select Language" : "Chọn Ngôn Ngữ"}
        className={cn(
          "inline-flex items-center justify-between border font-bold transition-all duration-150 cursor-pointer select-none outline-none focus:ring-1 focus:ring-[#D96C00]/30",
          isSmall
            ? "h-8 px-2.5 rounded-lg gap-1.5 text-[11px]"
            : "h-9 px-3 rounded-lg gap-1.5 text-xs",
          variantStyles[variant],
          isOpen && "border-[#D96C00] bg-[#FFF5ED]"
        )}
      >
        <div className="flex items-center gap-1.5 shrink-0">
          <CountryFlag
            country={lang}
            className={cn(
              "shadow-2xs",
              isSmall ? "w-4 h-2.5" : "w-5 h-3.5"
            )}
          />
          <span className={cn("font-bold tracking-tight leading-none text-[#6A2E00]", isSmall ? "text-[11px]" : "text-xs")}>
            {lang}
          </span>
        </div>
        <ChevronDown
          className={cn(
            "text-[#D96C00] shrink-0 transition-transform duration-200",
            isSmall ? "w-3 h-3" : "w-3.5 h-3.5",
            isOpen && "rotate-180"
          )}
        />
      </button>

      {/* Floating Popover Listbox */}
      {isOpen && (
        <div
          role="listbox"
          aria-label="Language selection"
          className={cn(
            "absolute z-50 mt-1.5 p-1 rounded-xl shadow-xl space-y-0.5 animate-in fade-in-0 zoom-in-95 duration-150 bg-white/98 backdrop-blur-xl border border-[#F2B277]/50 text-[#2B1200]",
            isSmall ? "min-w-[135px]" : "min-w-[145px]",
            align === "right" ? "right-0" : "left-0"
          )}
        >
          {options.map((opt) => {
            const isSelected = opt.value === lang;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  setLang(opt.value);
                  setIsOpen(false);
                }}
                className={cn(
                  "w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md text-xs transition-colors cursor-pointer text-left select-none",
                  isSelected
                    ? "bg-[#D96C00] text-white font-bold"
                    : "hover:bg-[#FFF5ED] text-[#6A2E00] font-medium"
                )}
              >
                <div className="flex items-center gap-1.5 truncate">
                  <CountryFlag country={opt.value} className="w-4 h-2.5 shadow-2xs" />
                  <span className="truncate">{opt.fullLabel}</span>
                  <span className={cn("text-[10px] font-sans font-normal", isSelected ? "text-white/80" : "text-[#9C3F00]")}>
                    ({opt.label})
                  </span>
                </div>
                {isSelected && (
                  <Check className="w-3.5 h-3.5 shrink-0 ml-1 text-white" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
