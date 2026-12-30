"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Loader2, Search, UserPlus, Users } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Skeleton } from "@/components/ui/Skeleton";
import { useSocket } from "@/contexts/SocketContext";
import { cn } from "@/lib/utils";
import { toast } from "@/store/useAppStore";
import type { SearchUser } from "@/types";

function RelationBadge({ user }: { user: SearchUser }) {
  if (!user.relation) {
    return (
      <span className="flex items-center gap-1 text-[10px] font-medium text-faint">
        <UserPlus className="h-3 w-3" /> Add
      </span>
    );
  }
  if (user.relation.status === "accepted") {
    return (
      <span className="flex items-center gap-1 text-[10px] font-medium text-emerald-400">
        <Users className="h-3 w-3" /> Friend
      </span>
    );
  }
  return (
    <span className="text-[10px] font-medium text-faint">
      {user.relation.direction === "incoming" ? "Accept request" : "Requested"}
    </span>
  );
}

export function GlobalSearch({
  variant = "desktop",
  autoFocus = false,
  onNavigate,
}: {
  variant?: "desktop" | "mobile";
  autoFocus?: boolean;
  onNavigate?: () => void;
}) {
  const router = useRouter();
  const { connected } = useSocket();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  useEffect(() => {
    const handlePointer = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointer);
    return () => document.removeEventListener("mousedown", handlePointer);
  }, []);

  useEffect(() => {
    if (query.trim().length === 0) {
      setResults([]);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(
          `/api/users/search?q=${encodeURIComponent(query.trim())}`,
          { signal: controller.signal, cache: "no-store" },
        );
        if (!response.ok) {
          setResults([]);
          return;
        }
        const data = (await response.json()) as { users: SearchUser[] };
        setResults(data.users);
        setOpen(true);
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          setResults([]);
        }
      } finally {
        setLoading(false);
      }
    }, 280);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [query]);

  async function openUser(user: SearchUser) {
    if (user.relation?.status === "accepted") {
      setBusyId(user.id);
      try {
        const response = await fetch("/api/conversations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: user.id }),
        });
        if (!response.ok) {
          const data = (await response.json().catch(() => null)) as {
            error?: string;
          } | null;
          throw new Error(data?.error ?? "Could not open chat");
        }
        const data = (await response.json()) as {
          conversation: { id: string };
        };
        setOpen(false);
        setQuery("");
        onNavigate?.();
        router.push(`/chat/${data.conversation.id}`);
      } catch (error) {
        toast.error(
          "Could not open chat",
          error instanceof Error ? error.message : undefined,
        );
      } finally {
        setBusyId(null);
      }
      return;
    }
    setOpen(false);
    onNavigate?.();
    router.push(`/dashboard?tab=discover&q=${encodeURIComponent(user.username)}`);
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setOpen(false);
    onNavigate?.();
    router.push(`/dashboard?tab=discover&q=${encodeURIComponent(trimmed)}`);
  }

  return (
    <div ref={containerRef} className="relative w-full">
      <form onSubmit={submit} role="search">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setOpen(true);
            }}
            onFocus={() => {
              if (query.trim()) setOpen(true);
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setOpen(false);
                inputRef.current?.blur();
              }
            }}
            placeholder="Search people"
            aria-label="Search people"
            className={cn(
              "h-10 w-full rounded-full border border-line bg-surface-2/60 pl-10 pr-16 text-[13px] text-foreground placeholder:text-faint transition-all duration-200 focus:border-line-strong focus:bg-surface-2 focus:outline-none",
              variant === "mobile" && "h-11 bg-surface-2",
            )}
          />
          <span className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 items-center gap-1 sm:flex">
            <kbd className="rounded-md border border-line bg-surface px-1.5 py-0.5 text-[9px] font-medium text-faint">
              ⌘
            </kbd>
            <kbd className="rounded-md border border-line bg-surface px-1.5 py-0.5 text-[9px] font-medium text-faint">
              K
            </kbd>
          </span>
        </div>
      </form>

      <AnimatePresence>
        {open && query.trim() ? (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.99 }}
            transition={{ duration: 0.16 }}
            className="glass-strong absolute left-0 right-0 top-[calc(100%+8px)] z-50 overflow-hidden rounded-2xl border border-line shadow-glass"
          >
            <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
              <p className="text-[10px] font-semibold tracking-[0.16em] text-faint uppercase">
                People
              </p>
              <span className="flex items-center gap-1.5 text-[10px] text-faint">
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    connected ? "bg-emerald-400" : "bg-amber-400",
                  )}
                />
                {connected ? "Live results" : "Reconnecting"}
              </span>
            </div>
            <div className="max-h-[340px] overflow-y-auto p-1.5">
              {loading ? (
                <div className="space-y-1">
                  {[0, 1, 2].map((row) => (
                    <div key={row} className="flex items-center gap-3 p-2.5">
                      <Skeleton className="h-9 w-9" circle />
                      <div className="flex-1 space-y-1.5">
                        <Skeleton className="h-2.5 w-24" />
                        <Skeleton className="h-2 w-16" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : results.length === 0 ? (
                <div className="px-4 py-8 text-center">
                  <p className="text-sm font-medium">No people found</p>
                  <p className="mt-1 text-xs text-faint">
                    Try a different name or username
                  </p>
                </div>
              ) : (
                results.map((user) => (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => void openUser(user)}
                    disabled={busyId === user.id}
                    className="group flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition hover:bg-surface-2/80 disabled:opacity-60"
                  >
                    <Avatar
                      name={user.name}
                      username={user.username}
                      src={user.avatarUrl}
                      size="sm"
                      status={user.status}
                      showStatus
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium">
                        {user.name}
                      </span>
                      <span className="block truncate text-[11px] text-faint">
                        @{user.username}
                      </span>
                    </span>
                    <span className="flex items-center gap-2">
                      <RelationBadge user={user} />
                      {busyId === user.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-faint" />
                      ) : (
                        <ArrowRight className="h-3.5 w-3.5 text-faint opacity-0 transition group-hover:opacity-100" />
                      )}
                    </span>
                  </button>
                ))
              )}
            </div>
            <button
              type="button"
              onClick={submit}
              className="flex w-full items-center justify-between border-t border-line px-4 py-3 text-left text-[11px] font-medium text-muted transition hover:bg-surface-2/70 hover:text-foreground"
            >
              See all results for “{query.trim()}”
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
