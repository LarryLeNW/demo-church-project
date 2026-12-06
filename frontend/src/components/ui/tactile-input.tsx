import React from "react";
import { cn } from "@/lib/cn";

interface TactileInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  variant?: "default" | "glass" | "dark";
  inputSize?: "default" | "compact";
}

export const TactileInput: React.FC<TactileInputProps> = ({
  label,
  error,
  hint,
  variant = "default",
  inputSize = "default",
  className,
  id,
  ...props
}) => {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);
  const errorId = React.useId();
  const describedBy = [props["aria-describedby"], error ? errorId : undefined].filter(Boolean).join(" ");
  const isGlass = variant === "glass" || variant === "dark";

  return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && (
        <label
          htmlFor={inputId}
          className={cn(
            "text-xs font-semibold tracking-wide flex items-center justify-between",
            isGlass ? "text-slate-200" : "text-slate-800"
          )}
        >
          <span>{label}</span>
          {hint && (
            <span className={cn("text-xs font-normal", isGlass ? "text-slate-400" : "text-slate-500")}>
              {hint}
            </span>
          )}
        </label>
      )}
      <input
        id={inputId}
        className={cn(
          "w-full transition-all duration-200 shadow-xs",
          inputSize === "compact"
            ? "min-h-12 rounded-lg px-3 py-1.5 text-base md:pointer-fine:min-h-9 md:pointer-fine:text-xs"
            : "min-h-[48px] rounded-xl px-4 py-3 text-base sm:text-sm",
          isGlass
            ? "bg-white/10 text-white border border-white/20 placeholder:text-slate-400 focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 focus:bg-white/15"
            : "bg-white text-[#2B1200] border border-[#F2B277]/50 placeholder:text-slate-500 focus:outline-none focus:border-[#D96C00] focus:ring-2 focus:ring-[#D96C00]/20",
          error && "border-rose-400 focus:border-rose-500 focus:ring-rose-400/20",
          className,
        )}
        {...props}
        aria-invalid={error ? true : props["aria-invalid"]}
        aria-describedby={describedBy || undefined}
      />
      {error && (
        <span id={errorId} className={cn("mt-0.5 text-sm font-medium", isGlass ? "text-rose-300" : "text-rose-800")}>
          {error}
        </span>
      )}
    </div>
  );
};
