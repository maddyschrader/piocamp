import * as React from "react";
import { cn } from "@/lib/utils";

/** Native checkbox, styled. Native keeps full keyboard and screen-reader support for free. */
export function Checkbox({ className, ...props }: Omit<React.InputHTMLAttributes<HTMLInputElement>, "type">) {
  return (
    <input
      type="checkbox"
      className={cn("size-5 shrink-0 cursor-pointer rounded accent-[#0a7a8c] disabled:cursor-not-allowed", className)}
      {...props}
    />
  );
}
