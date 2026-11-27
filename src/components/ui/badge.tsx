import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-sm border border-solid px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider transition-colors shadow-none",
  {
    variants: {
      variant: {
        default: "border-primary bg-primary text-primary-foreground",
        secondary: "border-border bg-secondary text-secondary-foreground",
        outline: "border-border bg-transparent text-foreground",
        confirm: "border-confirm bg-confirm text-confirm-foreground",
        kdsNuevo:
          "border-[#F59E0B] bg-[#F59E0B] text-[#0D0E10] font-numeric font-bold",
        kdsCorriendo:
          "border-[#EF4444] bg-[#EF4444] text-white font-numeric font-bold",
        kdsListo:
          "border-[#10B981] bg-[#10B981] text-[#0D0E10] font-numeric font-bold",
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
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
