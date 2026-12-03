import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold transition-colors disabled:pointer-events-none disabled:opacity-60 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        /** Amber CTA with navy text (white on amber fails AA). */
        primary: "bg-amber text-navy hover:bg-[#e8961a] shadow-soft",
        secondary: "bg-navy text-white hover:bg-[#25385f]",
        outline: "border-2 border-navy bg-white text-navy hover:bg-cream",
        ghost: "text-navy hover:bg-navy/5",
        link: "text-teal-text underline underline-offset-4 hover:text-navy rounded-none",
        destructive: "bg-danger-text text-white hover:bg-[#9c2a2a]",
      },
      size: {
        sm: "h-9 px-4 text-sm",
        md: "h-11 px-5 text-base",
        lg: "h-13 px-7 text-lg",
        icon: "size-11",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

export { buttonVariants };
