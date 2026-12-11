"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Phone,
  UserRound,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Logo } from "@/components/ui/Logo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { useAuth } from "@/hooks/useAuth";
import { usePresence } from "@/hooks/useWebSocket";
import { cn } from "@/lib/utils";

const items = [
  {
    href: "/dashboard",
    label: "Chats",
    icon: MessageCircle,
    match: ["/dashboard", "/chat"],
  },
  { href: "/friends", label: "Friends", icon: Users, match: ["/friends"] },
  { href: "/calls", label: "Calls", icon: Phone, match: ["/calls"] },
  { href: "/profile", label: "Profile", icon: UserRound, match: ["/profile"] },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user } = useAuth();
  const status = usePresence(user?.id, user?.status ?? "offline");
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    try {
      setExpanded(window.localStorage.getItem("mess-sidebar") === "expanded");
    } catch {
      // Ignore storage access failures.
    }
  }, []);

  function toggleExpanded() {
    setExpanded((value) => {
      const next = !value;
      try {
        window.localStorage.setItem(
          "mess-sidebar",
          next ? "expanded" : "collapsed",
        );
      } catch {
        // Ignore storage access failures.
      }
      return next;
    });
  }

  return (
    <aside
      className={cn(
        "relative hidden h-dvh shrink-0 flex-col border-r border-line bg-surface/40 backdrop-blur-2xl transition-[width] duration-300 ease-out md:flex",
        expanded ? "w-[248px]" : "w-[84px]",
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(ellipse_.8fr_1fr_at_50%_0%,rgba(220,39,67,0.08),transparent_70%)]"
      />

      <div
        className={cn(
          "relative flex h-[76px] items-center gap-3 px-5",
          expanded ? "justify-start" : "justify-center px-0",
        )}
      >
        <Link
          href="/dashboard"
          aria-label="mess home"
          className="transition-transform duration-200 hover:scale-[1.04] active:scale-95"
        >
          <Logo size="md" showWordmark={expanded} />
        </Link>
      </div>

      <nav className="relative mt-4 flex flex-1 flex-col gap-1.5 px-3">
        {items.map(({ href, label, icon: Icon, match }) => {
          const active = match.some(
            (path) => pathname === path || pathname.startsWith(`${path}/`),
          );
          return (
            <Link
              key={href}
              href={href}
              title={expanded ? undefined : label}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group relative flex h-12 items-center rounded-2xl transition-all duration-200",
                expanded ? "gap-3 px-3" : "justify-center",
                active
                  ? "bg-surface-2/80 text-foreground"
                  : "text-muted hover:bg-surface-2/50 hover:text-foreground",
              )}
            >
              {active ? (
                <span className="ig-gradient absolute -left-3 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full" />
              ) : null}
              <span
                className={cn(
                  "grid h-9 w-9 shrink-0 place-items-center rounded-xl transition-all duration-200",
                  active
                    ? "ig-gradient text-white shadow-[0_6px_18px_-8px_rgba(220,39,67,0.7)]"
                    : "bg-transparent group-hover:bg-surface-3/60",
                )}
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={active ? 2.2 : 1.8} />
              </span>
              {expanded ? (
                <span className="text-[13px] font-medium tracking-[-0.01em]">
                  {label}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>

      <div className="relative flex flex-col gap-2 px-3 pb-4">
        <div
          className={cn(
            "flex items-center rounded-2xl border border-line bg-surface-2/40",
            expanded ? "justify-between px-2 py-2" : "justify-center py-2",
          )}
        >
          <div
            className={cn(
              "flex items-center gap-2.5",
              expanded ? "pl-1" : "justify-center",
            )}
          >
            <span className="relative flex h-2 w-2">
              <span
                className={cn(
                  "absolute inline-flex h-full w-full rounded-full opacity-60",
                  status === "online"
                    ? "animate-ping bg-emerald-400"
                    : status === "away"
                      ? "bg-amber-400"
                      : "bg-zinc-500",
                )}
              />
              <span
                className={cn(
                  "relative inline-flex h-2 w-2 rounded-full",
                  status === "online"
                    ? "bg-emerald-400"
                    : status === "away"
                      ? "bg-amber-400"
                      : "bg-zinc-500",
                )}
              />
            </span>
            {expanded ? (
              <span className="text-[10px] font-semibold tracking-[0.14em] text-faint uppercase">
                {status === "online"
                  ? "Live"
                  : status === "away"
                    ? "Away"
                    : "Offline"}
              </span>
            ) : null}
          </div>
          {expanded ? <ThemeToggle /> : null}
        </div>

        {!expanded ? <ThemeToggle /> : null}

        <Link
          href="/profile"
          title="Your profile"
          className={cn(
            "flex items-center gap-3 rounded-2xl border border-transparent p-1.5 transition-all duration-200 hover:border-line hover:bg-surface-2/60",
            expanded ? "" : "justify-center",
          )}
        >
          <Avatar
            name={user?.name ?? "You"}
            username={user?.username}
            src={user?.avatarUrl}
            size="md"
            status={status}
            showStatus
            ring
          />
          {expanded ? (
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold tracking-[-0.01em]">
                {user?.name}
              </p>
              <p className="truncate text-[11px] text-faint">
                @{user?.username}
              </p>
            </div>
          ) : null}
        </Link>

        <button
          type="button"
          onClick={toggleExpanded}
          aria-label={expanded ? "Collapse sidebar" : "Expand sidebar"}
          className={cn(
            "mt-1 grid h-9 place-items-center rounded-xl border border-line bg-surface-2/40 text-faint transition hover:bg-surface-3 hover:text-foreground",
            expanded ? "w-full" : "",
          )}
        >
          {expanded ? (
            <ChevronLeft className="h-4 w-4" />
          ) : (
            <ChevronRight className="h-4 w-4" />
          )}
        </button>
      </div>
    </aside>
  );
}
