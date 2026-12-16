import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Admin styles:
 * - admin: nút thanh công cụ, nút phụ; admin-lg: nút lưu chính ở chân drawer/modal.
 * - admin-sm: nút nhỏ trên từng dòng của danh sách hoặc bảng.
 * - admin-icon: nút chỉ có icon (bắt buộc aria-label); destructive-outline: nút xóa viền đỏ.
 */
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow hover:bg-primary/90",
        destructive: "bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90",
        "destructive-outline":
          "border border-destructive/30 bg-card text-destructive shadow-2xs hover:bg-destructive hover:text-destructive-foreground",
        outline:
          "border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground",
        secondary: "bg-secondary text-secondary-foreground shadow-sm hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-10 rounded-md px-8",
        icon: "h-9 w-9",
        "icon-sm": "h-8 w-8",
        admin: "h-9 rounded-xl px-4 text-xs font-semibold",
        "admin-sm": "h-8 rounded-lg px-3 text-xs font-semibold",
        "admin-lg": "h-10 rounded-xl px-5 text-sm font-semibold",
        "admin-icon": "h-8 w-8 rounded-lg",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function ButtonSpinner({ className }: { className?: string }) {
  return (
    <Loader2
      aria-hidden
      data-slot="spinner"
      className={cn(
        "h-4 w-4 shrink-0 animate-spin motion-reduce:[animation-duration:2s]",
        className,
      )}
    />
  );
}

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { className, variant, size, asChild = false, loading = false, disabled, children, ...props },
    ref,
  ) => {
    const Comp = asChild ? Slot : "button";
    const isLoading = loading && !asChild;
    return (
      <Comp
        className={cn(
          buttonVariants({ variant, size, className }),
          isLoading && "[&>svg:not([data-slot=spinner])]:hidden",
        )}
        ref={ref}
        disabled={isLoading || disabled}
        aria-busy={isLoading || undefined}
        {...props}
      >
        {isLoading ? (
          <>
            <ButtonSpinner />
            {children}
          </>
        ) : (
          children
        )}
      </Comp>
    );
  },
);
Button.displayName = "Button";

export { Button, ButtonSpinner, buttonVariants };
