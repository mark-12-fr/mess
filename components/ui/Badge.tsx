import { cn } from "@/lib/utils";

type BadgeVariant =
  | "default"
  | "gradient"
  | "outline"
  | "success"
  | "warning"
  | "danger"
  | "muted";

const variants: Record<BadgeVariant, string> = {
  default: "bg-surface-3 text-foreground",
  gradient: "ig-gradient text-white shadow-[0_6px_18px_-8px_rgba(220,39,67,0.65)]",
  outline: "border border-line text-muted",
  success: "bg-emerald-500/12 text-emerald-400",
  warning: "bg-amber-500/12 text-amber-400",
  danger: "bg-rose-500/12 text-rose-400",
  muted: "bg-surface-2 text-muted",
};

export function Badge({
  children,
  variant = "default",
  dot = false,
  className,
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
  dot?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold leading-none tracking-[0.01em]",
        variants[variant],
        className,
      )}
    >
      {dot ? (
        <span className="h-1.5 w-1.5 rounded-full bg-current opacity-90" />
      ) : null}
      {children}
    </span>
  );
}
