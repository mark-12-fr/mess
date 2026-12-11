import { cn } from "@/lib/utils";

export function Card({
  children,
  className,
  variant = "solid",
  hover = false,
}: {
  children: React.ReactNode;
  className?: string;
  variant?: "solid" | "glass" | "elevated" | "outline";
  hover?: boolean;
}) {
  const variants = {
    solid: "bg-surface border border-line",
    glass: "glass border border-line shadow-glass",
    elevated: "bg-surface-2 border border-line shadow-soft",
    outline: "border border-line bg-transparent",
  };
  return (
    <div
      className={cn(
        "rounded-card",
        variants[variant],
        hover &&
          "transition-all duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-soft",
        className,
      )}
    >
      {children}
    </div>
  );
}
