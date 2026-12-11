import { forwardRef } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type ButtonVariant =
  | "primary"
  | "secondary"
  | "ghost"
  | "outline"
  | "danger"
  | "glass";

type ButtonSize = "sm" | "md" | "lg" | "icon" | "icon-sm" | "icon-lg";

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "ig-gradient text-white shadow-[0_10px_30px_-12px_rgba(220,39,67,0.65)] hover:shadow-[0_14px_40px_-12px_rgba(220,39,67,0.75)] hover:brightness-[1.08]",
  secondary:
    "bg-surface-2 text-foreground border border-line hover:bg-surface-3 hover:border-line-strong",
  ghost: "text-muted hover:bg-surface-2 hover:text-foreground",
  outline:
    "border border-line bg-transparent text-foreground hover:bg-surface-2 hover:border-line-strong",
  danger:
    "bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-[0_10px_30px_-12px_rgba(244,63,94,0.65)] hover:brightness-110",
  glass:
    "glass border border-line text-foreground hover:bg-surface-2/80 shadow-soft",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-8 px-3.5 text-xs",
  md: "h-10 px-5 text-sm",
  lg: "h-12 px-6 text-[15px]",
  icon: "h-10 w-10",
  "icon-sm": "h-8 w-8",
  "icon-lg": "h-12 w-12",
};

const base =
  "relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold tracking-[-0.01em] transition-all duration-200 ease-out active:scale-[0.97] disabled:pointer-events-none disabled:opacity-45";

export function buttonStyles(options?: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}): string {
  const { variant = "primary", size = "md", className } = options ?? {};
  return cn(base, variantClasses[variant], sizeClasses[size], className);
}

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      className,
      variant = "primary",
      size = "md",
      loading = false,
      fullWidth = false,
      leftIcon,
      rightIcon,
      children,
      disabled,
      type = "button",
      ...props
    },
    ref,
  ) {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        className={buttonStyles({
          variant,
          size,
          className: cn(fullWidth && "w-full", className),
        })}
        {...props}
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          leftIcon
        )}
        {children}
        {!loading ? rightIcon : null}
      </button>
    );
  },
);

export type { ButtonProps, ButtonSize, ButtonVariant };
