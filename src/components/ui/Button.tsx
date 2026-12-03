import React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "outline" | "danger" | "ghost";
type ButtonSize = "sm" | "md" | "lg" | "icon";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-gradient-to-b from-[#0A84FF] to-[#0071E3] text-white border border-white/25 shadow-[0_2px_14px_rgba(10,132,255,0.42)] hover:brightness-110 active:brightness-95",
  outline:
    "bg-white/65 text-neutral-800 border border-black/10 backdrop-blur-md hover:bg-white/90 shadow-[inset_0_1px_1px_rgba(255,255,255,0.7)] dark:bg-white/[0.06] dark:text-neutral-200 dark:border-white/10 dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.08)] dark:hover:bg-white/[0.12]",
  danger:
    "bg-[#FF453A] text-white border border-white/20 shadow-[0_2px_12px_rgba(255,69,58,0.35)] hover:brightness-110 active:brightness-95",
  ghost:
    "bg-transparent text-neutral-600 hover:bg-black/[0.05] hover:text-neutral-900 border border-transparent dark:text-neutral-400 dark:hover:bg-white/[0.08] dark:hover:text-neutral-100",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-xs rounded-full gap-1.5",
  md: "h-9 px-4 text-xs rounded-full gap-1.5",
  lg: "h-11 px-5 text-sm rounded-full gap-2",
  icon: "h-9 w-9 rounded-full justify-center",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      isLoading = false,
      leftIcon,
      children,
      disabled,
      type = "button",
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || isLoading}
        className={cn(
          "inline-flex items-center justify-center font-semibold transition-all duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF]/45 disabled:opacity-55 disabled:pointer-events-none cursor-pointer",
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      >
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin shrink-0" />
        ) : leftIcon ? (
          <span className="shrink-0">{leftIcon}</span>
        ) : null}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
