import { cn } from "@/lib/utils";

export function Skeleton({
  className,
  circle = false,
}: {
  className?: string;
  circle?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "skeleton-shimmer",
        circle ? "rounded-full" : "rounded-xl",
        className,
      )}
    />
  );
}

export function ConversationSkeleton() {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <Skeleton className="h-12 w-12" circle />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-3.5 w-28" />
        <Skeleton className="h-3 w-44 opacity-70" />
      </div>
      <Skeleton className="h-2.5 w-8" />
    </div>
  );
}

export function MessageSkeleton({ align = "left" }: { align?: "left" | "right" }) {
  return (
    <div className={cn("flex", align === "right" ? "justify-end" : "justify-start")}>
      <Skeleton
        className={cn(
          "h-12 rounded-3xl",
          align === "right" ? "w-56 rounded-br-md" : "w-64 rounded-bl-md",
        )}
      />
    </div>
  );
}
