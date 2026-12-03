import * as React from "react";
import { cn } from "@/lib/utils";

export function Input({ className, type = "text", ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      type={type}
      className={cn(
        "text-ink placeholder:text-muted h-11 w-full rounded-xl border border-[#8a93a3] bg-white px-3.5 text-base",
        "focus-visible:border-teal-text disabled:bg-cream disabled:cursor-not-allowed disabled:opacity-70",
        "aria-[invalid=true]:border-danger-text",
        className,
      )}
      {...props}
    />
  );
}
