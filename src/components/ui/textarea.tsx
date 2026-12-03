import * as React from "react";
import { cn } from "@/lib/utils";

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "text-ink placeholder:text-muted min-h-24 w-full rounded-xl border border-[#8a93a3] bg-white px-3.5 py-2.5 text-base",
        "focus-visible:border-teal-text disabled:bg-cream disabled:cursor-not-allowed",
        "aria-[invalid=true]:border-danger-text",
        className,
      )}
      {...props}
    />
  );
}
