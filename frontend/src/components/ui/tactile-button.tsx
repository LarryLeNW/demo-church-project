import React from "react";
import { cn } from "@/lib/cn";

export type ReverentButtonVariant = "primary" | "gold" | "olive" | "secondary" | "crimson" | "danger-outline" | "glass";

interface ReverentButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ReverentButtonVariant;
  size?: keyof typeof sizeStyles;
  withCross?: boolean;
  children: React.ReactNode;
}

const variantStyles: Record<ReverentButtonVariant, string> = {
  primary:
    "bg-primary-700 text-white hover:bg-primary-800 border border-amber-400/30 shadow-md shadow-primary-950/15",
  gold:
    "bg-amber-700 text-white hover:bg-amber-800 border border-amber-400/50 shadow-md shadow-amber-950/20",
  olive:
    "bg-emerald-800 text-white hover:bg-emerald-700 border border-emerald-400/40 shadow-md shadow-emerald-950/15",
  secondary:
    "bg-white text-slate-900 hover:bg-primary-50 border border-amber-200/90 shadow-sm",
  crimson:
    "bg-rose-900 text-white hover:bg-rose-800 border border-rose-400/30 shadow-md shadow-rose-950/20",
  "danger-outline":
    "bg-white text-rose-800 hover:bg-rose-50 border border-rose-200",
  glass:
    "bg-white/10 text-white hover:bg-white/20 border border-white/20 shadow-sm hover:border-amber-400/40",
};

const sizeStyles = {
  compact: "min-h-12 min-w-12 px-2 py-1.5 rounded-lg text-xs md:pointer-fine:min-h-9 md:pointer-fine:min-w-9 md:pointer-fine:px-2.5",
  icon: "size-12 shrink-0 rounded-lg md:pointer-fine:size-9",
  sm: "px-3.5 py-2 text-xs min-h-[44px] rounded-lg tracking-wide",
  md: "px-5 py-2.5 text-sm min-h-[48px] rounded-xl tracking-wide",
  lg: "px-7 py-3.5 text-base min-h-[52px] rounded-xl tracking-wide",
};

export const TactileButton: React.FC<ReverentButtonProps> = ({
  variant = "primary",
  size = "md",
  withCross = false,
  className,
  children,
  disabled,
  ...props
}) => {
  return (
    <button
      disabled={disabled}
      className={cn(
        "relative inline-flex items-center justify-center font-semibold transition-all duration-250 ease-out select-none cursor-pointer",
        "active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40",
        "disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none",
        variantStyles[variant],
        sizeStyles[size],
        className,
      )}
      {...props}
    >
      {withCross && <span className="mr-2 text-white/95 font-serif font-bold">†</span>}
      {children}
    </button>
  );
};
