"use client";

import { useEffect, useState } from "react";
import { Search, UserRoundSearch, Users, X } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { AddFriendButton } from "@/components/friends/AddFriendButton";
import { useOpenConversation } from "@/hooks/useOpenConversation";
import { toast } from "@/store/useAppStore";
import type { SearchUser } from "@/types";

export function SearchUsers({
  initialQuery = "",
  onChanged,
}: {
  initialQuery?: string;
  onChanged?: () => void;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<SearchUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const { open, busyUserId } = useOpenConversation();

  useEffect(() => {
    if (initialQuery) setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setLoading(false);
      setSearched(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(
          `/api/users/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal, cache: "no-store" },
        );
        if (!response.ok) throw new Error("Search failed");
        const data = (await response.json()) as { users: SearchUser[] };
        setResults(data.users);
        setSearched(true);
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          setResults([]);
          setSearched(true);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 260);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query, revision]);

  function refreshResults() {
    setRevision((value) => value + 1);
    onChanged?.();
    window.dispatchEvent(new Event("mess:friends-updated"));
  }

  async function addFriend(userId: string) {
    setBusyId(userId);
    try {
      const response = await fetch("/api/friends", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
        status?: string;
      } | null;
      if (!response.ok) {
        if (data?.status === "accepted") {
          toast.info("You're already friends");
          refreshResults();
          return;
        }
        throw new Error(data?.error ?? "Could not send request");
      }
      toast.success(
        data?.status === "accepted" ? "Friend request accepted" : "Request sent",
        data?.status === "accepted"
          ? "You're now connected."
          : "They'll see it in their requests.",
      );
      refreshResults();
    } catch (error) {
      toast.error(
        "Could not add friend",
        error instanceof Error ? error.message : undefined,
      );
    } finally {
      setBusyId(null);
    }
  }

  async function acceptRequest(friendshipId: string) {
    setBusyId(friendshipId);
    try {
      const response = await fetch(`/api/friends/${friendshipId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "accept" }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(data?.error ?? "Could not accept request");
      }
      toast.success("Friend added", "You can start a conversation now.");
      refreshResults();
    } catch (error) {
      toast.error(
        "Could not accept",
        error instanceof Error ? error.message : undefined,
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by name or @username"
          aria-label="Search people"
          autoComplete="off"
          className="h-12 w-full rounded-2xl border border-line bg-surface-2/50 pl-11 pr-11 text-[14px] text-foreground placeholder:text-faint transition focus:border-line-strong focus:bg-surface-2 focus:outline-none"
        />
        {query ? (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-faint transition hover:bg-surface-3 hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>

      <div className="mt-4">
        {!query.trim() ? (
          <EmptyState
            icon={<UserRoundSearch className="h-6 w-6" />}
            title="Find your people"
            description="Search for a name or @username. Send a request and start talking once they accept."
            className="py-14"
          />
        ) : loading && !searched ? (
          <div className="space-y-2">
            {[0, 1, 2].map((row) => (
              <div
                key={row}
                className="flex items-center gap-3 rounded-2xl border border-line bg-surface/45 p-3"
              >
                <Skeleton className="h-10 w-10" circle />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3 w-32" />
                  <Skeleton className="h-2.5 w-24 opacity-70" />
                </div>
                <Skeleton className="h-8 w-20 rounded-full" />
              </div>
            ))}
          </div>
        ) : results.length === 0 ? (
          <EmptyState
            icon={<Users className="h-6 w-6" />}
            title={loading ? "Searching…" : "No one found"}
            description={
              loading
                ? "Looking across names and usernames."
                : `No one matches “${query.trim()}”. Try a different name or username.`
            }
            className="py-14"
          />
        ) : (
          <div className="space-y-2">
            {results.map((user) => (
              <div
                key={user.id}
                className="flex items-center gap-3 rounded-2xl border border-line bg-surface/45 p-3 transition hover:border-line-strong hover:bg-surface/65"
              >
                <Avatar
                  name={user.name}
                  username={user.username}
                  src={user.avatarUrl}
                  size="md"
                  status={user.status}
                  showStatus
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold">{user.name}</p>
                  <p className="truncate text-[11px] text-faint">@{user.username}</p>
                </div>
                <AddFriendButton
                  user={user}
                  busy={busyId === user.id || busyId === user.relation?.id || busyUserId === user.id}
                  onAdd={(id) => void addFriend(id)}
                  onAccept={(id) => void acceptRequest(id)}
                  onMessage={(id) => void open(id)}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
