import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const alertVariants = cva("rounded-xl border-l-4 px-4 py-3 text-sm", {
  variants: {
    variant: {
      info: "border-teal-text bg-[#e8f7fa] text-navy",
      success: "border-success-text bg-[#e9f6ef] text-navy",
      warning: "border-amber bg-[#fef4e2] text-navy",
      error: "border-danger-text bg-[#fbeaea] text-navy",
    },
  },
  defaultVariants: { variant: "info" },
});

export interface AlertProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof alertVariants> {}

/** Errors are announced immediately (role=alert); other variants politely (role=status). */
export function Alert({ className, variant, ...props }: AlertProps) {
  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={cn(alertVariants({ variant }), className)}
      {...props}
    />
  );
}
