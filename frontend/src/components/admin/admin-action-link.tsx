import type { ComponentProps } from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";

interface AdminActionLinkProps extends ComponentProps<typeof Link> {
  variant?: "primary" | "secondary";
  iconOnly?: boolean;
  disabled?: boolean;
}

export function AdminActionLink({
  variant = "secondary",
  iconOnly = false,
  disabled = false,
  className,
  onClick,
  ...props
}: AdminActionLinkProps) {
  return (
    <Link
      aria-disabled={disabled || undefined}
      tabIndex={disabled ? -1 : undefined}
      onClick={(event) => {
        if (disabled) event.preventDefault();
        else onClick?.(event);
      }}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-lg border text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-primary-500/40",
        iconOnly ? "size-12 md:pointer-fine:size-9" : "min-h-12 gap-1.5 px-2.5 md:pointer-fine:min-h-9",
        variant === "primary"
          ? "border-primary-700 bg-primary-700 text-white hover:bg-primary-800"
          : "border-amber-200 bg-white text-slate-900 hover:bg-primary-50",
        disabled && "cursor-not-allowed opacity-50",
        className,
      )}
      {...props}
    />
  );
}
