import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";

const badgeVariants = cva(
  "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium tracking-wide",
  {
    variants: {
      tone: {
        neutral: "bg-stone text-ink-soft",
        forest: "bg-forest-soft text-forest",
        terracotta: "bg-terracotta-soft text-terracotta",
        warning: "bg-[#f4e6d2] text-warning",
        danger: "bg-[#f3d9d9] text-danger",
        ink: "bg-ink text-cream",
      },
    },
    defaultVariants: { tone: "neutral" },
  },
);

export function Badge({
  className,
  tone,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return (
    <span className={cn(badgeVariants({ tone }), className)} {...props} />
  );
}
