import { cn } from "@/lib/utils";

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
  compact = false,
}: {
  icon: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center",
        compact ? "px-6 py-12" : "px-6 py-20",
        className,
      )}
    >
      <div className="relative mb-6">
        <div className="ig-gradient-soft absolute inset-0 scale-[2.2] rounded-full blur-2xl" />
        <div className="relative grid h-16 w-16 place-items-center rounded-[22px] border border-line bg-surface-2 text-foreground shadow-soft">
          {icon}
        </div>
      </div>
      <h3 className="text-balance text-lg font-semibold tracking-[-0.02em]">
        {title}
      </h3>
      {description ? (
        <p className="mt-2 max-w-xs text-balance text-sm leading-relaxed text-muted">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}
