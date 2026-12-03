import React from "react";
import { cn } from "@/lib/utils";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  rightAction?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      label,
      error,
      helperText,
      required,
      rightAction,
      id,
      ...props
    },
    ref
  ) => {
    const inputId = id ?? props.name;

    return (
      <div className="w-full">
        {(label || rightAction) && (
          <div className="mb-1.5 flex items-center justify-between gap-2">
            {label && (
              <label
                htmlFor={inputId}
                className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300"
              >
                {label}
                {required && <span className="ml-0.5 text-[#FF453A]">*</span>}
              </label>
            )}
            {rightAction}
          </div>
        )}
        <input
          ref={ref}
          id={inputId}
          required={required}
          className={cn(
            "w-full h-10 rounded-xl border border-black/10 bg-black/[0.03] px-3.5 text-sm text-[#1D1D1F] placeholder:text-neutral-400 transition-all duration-150 focus:border-[#0A84FF] focus:bg-white/80 focus:outline-none focus:ring-2 focus:ring-[#0A84FF]/30 disabled:bg-black/[0.02] disabled:text-neutral-400 disabled:cursor-not-allowed dark:border-white/10 dark:bg-white/[0.06] dark:text-[#F5F5F7] dark:placeholder:text-neutral-500 dark:focus:border-[#0A84FF] dark:focus:bg-white/[0.09] dark:focus:ring-[#0A84FF]/35 dark:disabled:bg-white/[0.02] dark:disabled:text-neutral-600",
            error &&
              "border-[#FF453A] focus:border-[#FF453A] focus:ring-[#FF453A]/25",
            className
          )}
          {...props}
        />
        {error ? (
          <p className="mt-1 text-xs text-[#FF453A]">{error}</p>
        ) : helperText ? (
          <p className="mt-1 text-xs text-neutral-400 dark:text-neutral-500">
            {helperText}
          </p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = "Input";
