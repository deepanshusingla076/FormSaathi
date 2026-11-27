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
        warning: "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
        danger: "bg-red-100 text-danger dark:bg-red-950/40 dark:text-red-400",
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
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
