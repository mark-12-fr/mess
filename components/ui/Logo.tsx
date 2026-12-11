import { cn } from "@/lib/utils";

type LogoProps = {
  size?: "sm" | "md" | "lg";
  showWordmark?: boolean;
  className?: string;
};

const markSizes = {
  sm: "h-7 w-7 rounded-[9px]",
  md: "h-9 w-9 rounded-[12px]",
  lg: "h-12 w-12 rounded-[16px]",
};

const glyphSizes = {
  sm: "h-3 w-3",
  md: "h-4 w-4",
  lg: "h-5 w-5",
};

export function Logo({ size = "md", showWordmark = false, className }: LogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        aria-hidden="true"
        className={cn(
          "ig-gradient relative grid shrink-0 place-items-center shadow-[0_8px_24px_-10px_rgba(220,39,67,0.65)]",
          markSizes[size],
        )}
      >
        <span className="absolute inset-[1.5px] rounded-[inherit] bg-[#0a0a0a]" />
        <span
          className={cn(
            "relative rounded-full border-[1.6px] border-white/95",
            glyphSizes[size],
          )}
        >
          <span className="absolute -right-[3px] -top-[3px] h-[3px] w-[3px] rounded-full bg-white/95" />
        </span>
      </span>
      {showWordmark ? (
        <span
          className={cn(
            "font-display font-semibold tracking-[-0.04em] text-foreground",
            size === "lg" ? "text-2xl" : "text-xl",
          )}
        >
          mess
          <span className="ig-text">.</span>
        </span>
      ) : null}
    </span>
  );
}
