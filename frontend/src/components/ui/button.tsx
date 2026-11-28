import type { ButtonHTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors duration-150 disabled:pointer-events-none disabled:opacity-60",
  {
    variants: {
      variant: {
        primary: "bg-forest text-[#faf8f3] hover:bg-forest-hover dark:bg-[#196575] dark:hover:bg-[#1f778a]",
        secondary: "border border-stone-strong bg-cream text-ink hover:bg-stone",
        accent: "bg-terracotta text-[#faf8f3] hover:bg-terracotta-hover dark:bg-[#b8531b] dark:hover:bg-[#c95e22]",
        ghost: "text-ink-soft hover:bg-stone hover:text-ink",
        danger: "bg-danger text-[#faf8f3] hover:bg-red-700 dark:bg-[#9f1239] dark:hover:bg-[#be123c]",
      },
      size: {
        sm: "h-9 px-3.5 text-sm",
        md: "h-11 px-4 text-sm",
        lg: "h-12 px-6 text-base",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants>;

export function Button({ className, variant, size, type = "button", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}

export { buttonVariants };
