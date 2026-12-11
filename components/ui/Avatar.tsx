import { avatarGradient, cn, initials } from "@/lib/utils";
import type { PresenceStatus } from "@/types";

type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl" | "2xl";

const sizeClasses: Record<AvatarSize, string> = {
  xs: "h-7 w-7 text-[10px]",
  sm: "h-9 w-9 text-xs",
  md: "h-11 w-11 text-sm",
  lg: "h-14 w-14 text-base",
  xl: "h-20 w-20 text-xl",
  "2xl": "h-28 w-28 text-3xl",
};

const dotSizes: Record<AvatarSize, string> = {
  xs: "h-2 w-2 border-[1.5px]",
  sm: "h-2.5 w-2.5 border-2",
  md: "h-3 w-3 border-2",
  lg: "h-3.5 w-3.5 border-[2.5px]",
  xl: "h-4 w-4 border-[3px]",
  "2xl": "h-5 w-5 border-[3px]",
};

const statusColors: Record<PresenceStatus, string> = {
  online: "bg-[#34d399] shadow-[0_0_10px_rgba(52,211,153,0.65)]",
  away: "bg-[#fbbf24]",
  offline: "bg-[#6b7280]",
};

type AvatarProps = {
  name: string;
  username?: string;
  src?: string | null;
  size?: AvatarSize;
  status?: PresenceStatus;
  showStatus?: boolean;
  ring?: boolean;
  className?: string;
  innerClassName?: string;
};

export function Avatar({
  name,
  username,
  src,
  size = "md",
  status,
  showStatus = false,
  ring = false,
  className,
  innerClassName,
}: AvatarProps) {
  const gradient = avatarGradient(username || name || "mess");
  const label = initials(name);

  const core = (
    <span
      className={cn(
        "relative grid shrink-0 select-none place-items-center overflow-hidden rounded-full bg-cover bg-center font-semibold tracking-tight text-white",
        sizeClasses[size],
        !src && "shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]",
        innerClassName,
      )}
      style={src ? undefined : { backgroundImage: gradient }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          className="h-full w-full object-cover"
          referrerPolicy="no-referrer"
        />
      ) : (
        <span aria-hidden="true">{label}</span>
      )}
    </span>
  );

  return (
    <span
      className={cn("relative inline-flex shrink-0", className)}
      aria-label={name}
    >
      {ring ? (
        <span className="ig-gradient inline-flex rounded-full p-[2px]">
          <span className="inline-flex rounded-full bg-background p-[2px]">
            {core}
          </span>
        </span>
      ) : (
        core
      )}
      {showStatus && status ? (
        <span
          aria-label={status}
          className={cn(
            "absolute bottom-0 right-0 rounded-full border-background",
            dotSizes[size],
            statusColors[status],
            ring && "bottom-[3px] right-[3px]",
          )}
        />
      ) : null}
    </span>
  );
}

export function AvatarStack({
  people,
  size = "sm",
  max = 3,
}: {
  people: Array<{ name: string; username?: string; avatarUrl?: string | null }>;
  size?: AvatarSize;
  max?: number;
}) {
  const visible = people.slice(0, max);
  return (
    <span className="flex -space-x-2">
      {visible.map((person, index) => (
        <span
          key={`${person.username ?? person.name}-${index}`}
          className="rounded-full ring-2 ring-background"
        >
          <Avatar
            name={person.name}
            username={person.username}
            src={person.avatarUrl}
            size={size}
          />
        </span>
      ))}
      {people.length > max ? (
        <span className="grid h-9 w-9 place-items-center rounded-full bg-surface-3 text-[10px] font-semibold text-muted ring-2 ring-background">
          +{people.length - max}
        </span>
      ) : null}
    </span>
  );
}

export type { AvatarProps, AvatarSize };
