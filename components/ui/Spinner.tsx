import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function Spinner({
  size = "md",
  className,
}: {
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const sizes = { sm: "h-4 w-4", md: "h-6 w-6", lg: "h-9 w-9" };
  return (
    <Loader2
      className={cn("animate-spin text-muted", sizes[size], className)}
      aria-hidden="true"
    />
  );
}

export function FullPageLoader({ label = "Loading" }: { label?: string }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-background">
      <div className="flex flex-col items-center gap-4">
        <span className="relative grid h-14 w-14 place-items-center">
          <span className="ig-gradient absolute inset-0 animate-pulse rounded-2xl opacity-30 blur-lg" />
          <Loader2 className="relative h-6 w-6 animate-spin text-foreground" />
        </span>
        <p className="text-xs font-medium tracking-[0.18em] text-faint uppercase">
          {label}
        </p>
      </div>
    </div>
  );
}
