import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-[4px] border px-2 py-0.5 text-[11px] font-medium uppercase tracking-[0.14em] transition-colors focus:outline-none focus:ring-2 focus:ring-rose focus:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-forest text-cream hover:bg-forest-deep",
        secondary:
          "border-forest/15 bg-cream-muted text-forest hover:bg-cream",
        destructive:
          "border-transparent bg-rose-ink text-cream hover:bg-rose-ink/90",
        outline: "border-forest/25 text-forest",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return React.createElement("div", {
    className: cn(badgeVariants({ variant }), className),
    ...props,
  });
}

export { Badge, badgeVariants };
