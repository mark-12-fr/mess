"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, Search, X } from "lucide-react";
import { GlobalSearch } from "@/components/layout/GlobalSearch";
import { ProfileMenu } from "@/components/layout/ProfileMenu";
import { Logo } from "@/components/ui/Logo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { useSocket } from "@/contexts/SocketContext";
import { cn } from "@/lib/utils";

export function TopBar() {
  const { connected } = useSocket();
  const [searchOpen, setSearchOpen] = useState(false);
  const [requestCount, setRequestCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const response = await fetch("/api/friends", { cache: "no-store" });
        if (!response.ok) return;
        const data = (await response.json()) as {
          incoming: Array<unknown>;
        };
        if (!cancelled) setRequestCount(data.incoming.length);
      } catch {
        // Badge is decorative; ignore transient failures.
      }
    }
    void load();
    const onFocus = () => void load();
    const onUpdate = () => void load();
    window.addEventListener("focus", onFocus);
    window.addEventListener("mess:friends-updated", onUpdate);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("mess:friends-updated", onUpdate);
    };
  }, []);

  useEffect(() => {
    if (!searchOpen) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSearchOpen(false);
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [searchOpen]);

  return (
    <header className="relative z-30 flex h-[68px] shrink-0 items-center justify-between gap-3 border-b border-line bg-background/60 px-4 backdrop-blur-2xl md:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <Link
          href="/dashboard"
          aria-label="mess home"
          className="md:hidden"
        >
          <Logo size="sm" />
        </Link>
        <div className="hidden w-full max-w-[400px] md:block">
          <GlobalSearch />
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2">
        <span
          className="mr-1 hidden items-center gap-1.5 rounded-full border border-line bg-surface-2/50 px-2.5 py-1.5 text-[10px] font-medium text-faint lg:flex"
          title={connected ? "Real-time connection live" : "Reconnecting"}
        >
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              connected
                ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]"
                : "animate-pulse bg-amber-400",
            )}
          />
          {connected ? "Live" : "Reconnecting"}
        </span>

        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          aria-label="Search people"
          className="grid h-10 w-10 place-items-center rounded-full border border-line bg-surface-2/50 text-muted transition hover:bg-surface-3 hover:text-foreground md:hidden"
        >
          <Search className="h-[18px] w-[18px]" />
        </button>

        <Link
          href="/dashboard?tab=requests"
          aria-label={
            requestCount > 0
              ? `${requestCount} friend requests`
              : "Friend requests"
          }
          className="relative grid h-10 w-10 place-items-center rounded-full border border-line bg-surface-2/50 text-muted transition hover:bg-surface-3 hover:text-foreground"
        >
          <Bell className="h-[18px] w-[18px]" />
          {requestCount > 0 ? (
            <span className="ig-gradient absolute right-0.5 top-0.5 grid min-w-4 place-items-center rounded-full px-1 text-[9px] font-bold leading-4 text-white shadow-[0_2px_8px_rgba(220,39,67,0.5)]">
              {requestCount > 9 ? "9+" : requestCount}
            </span>
          ) : null}
        </Link>

        <ThemeToggle className="hidden sm:grid" />
        <ProfileMenu />
      </div>

      <AnimatePresence>
        {searchOpen ? (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.16 }}
            className="absolute inset-0 z-40 flex items-center gap-2 bg-background/95 px-4 backdrop-blur-2xl md:hidden"
          >
            <div className="flex-1">
              <GlobalSearch
                variant="mobile"
                autoFocus
                onNavigate={() => setSearchOpen(false)}
              />
            </div>
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              aria-label="Close search"
              className="grid h-10 w-10 place-items-center rounded-full border border-line bg-surface-2 text-muted"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
