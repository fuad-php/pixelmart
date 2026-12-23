import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border font-semibold transition-all duration-150 select-none disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0_0_#151515] [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary:
          "border-ink bg-primary text-white shadow-hard hover:-translate-x-px hover:-translate-y-px hover:shadow-hard-lg",
        secondary:
          "border-ink bg-surface text-ink shadow-hard hover:-translate-x-px hover:-translate-y-px hover:shadow-hard-lg",
        lime: "border-ink bg-lime text-ink shadow-hard hover:-translate-x-px hover:-translate-y-px hover:shadow-hard-lg",
        danger:
          "border-ink bg-danger text-white shadow-hard hover:-translate-x-px hover:-translate-y-px hover:shadow-hard-lg",
        outline: "border-ink/30 bg-transparent text-ink hover:border-ink hover:bg-surface",
        ghost:
          "border-transparent bg-transparent text-ink shadow-none hover:bg-ink/[0.06] active:translate-x-0 active:translate-y-0 active:shadow-none",
        link: "border-transparent bg-transparent p-0 text-primary underline-offset-4 shadow-none hover:underline active:translate-x-0 active:translate-y-0 active:shadow-none",
      },
      size: {
        sm: "h-9 px-3.5 text-sm",
        md: "h-11 px-5 text-[15px]",
        lg: "h-12 px-6 text-base",
        icon: "h-10 w-10 p-0",
      },
    },
    compoundVariants: [
      { variant: "link", className: "h-auto" },
      { variant: "link", size: "sm", className: "text-sm" },
    ],
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, loading = false, disabled, children, type = "button", ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
      {children}
    </button>
  ),
);
Button.displayName = "Button";

export default Button;
