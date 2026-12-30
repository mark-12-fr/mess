"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MessageCircle, Search, UserRound, Users } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Skeleton } from "@/components/ui/Skeleton";
import { usePresence } from "@/hooks/useWebSocket";
import { cn } from "@/lib/utils";
import { toast } from "@/store/useAppStore";
import type { FriendEntry } from "@/types";

function FriendRow({
  friend,
  busy,
  onSelect,
}: {
  friend: FriendEntry;
  busy: boolean;
  onSelect: (friend: FriendEntry) => void;
}) {
  const status = usePresence(friend.user.id, friend.user.status);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => onSelect(friend)}
      className="flex w-full items-center gap-3 rounded-2xl px-2.5 py-2.5 text-left transition hover:bg-surface-2/80 disabled:opacity-60"
    >
      <Avatar
        name={friend.user.name}
        username={friend.user.username}
        src={friend.user.avatarUrl}
        size="md"
        status={status}
        showStatus
      />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-semibold">
          {friend.user.name}
        </span>
        <span className="block truncate text-[11px] text-faint">
          @{friend.user.username} · {status === "online" ? "Active now" : "Offline"}
        </span>
      </span>
      <span
        className={cn(
          "grid h-8 w-8 shrink-0 place-items-center rounded-xl border border-line bg-surface-2/60 text-muted transition",
          busy && "animate-pulse",
        )}
      >
        <MessageCircle className="h-3.5 w-3.5" />
      </span>
    </button>
  );
}

export function NewChatModal({
  open,
  onClose,
  onOpenChat,
}: {
  open: boolean;
  onClose: () => void;
  onOpenChat?: (conversationId: string) => void;
}) {
  const router = useRouter();
  const [friends, setFriends] = useState<FriendEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    setQuery("");
    fetch("/api/friends", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load friends");
        return (await response.json()) as { friends: FriendEntry[] };
      })
      .then((data) => {
        if (!cancelled) setFriends(data.friends);
      })
      .catch(() => {
        if (!cancelled) {
          setFriends([]);
          toast.error("Could not load friends", "Try again in a moment.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return friends;
    return friends.filter(
      (friend) =>
        friend.user.name.toLowerCase().includes(needle) ||
        friend.user.username.toLowerCase().includes(needle),
    );
  }, [friends, query]);

  async function selectFriend(friend: FriendEntry) {
    if (busyId) return;
    setBusyId(friend.user.id);
    try {
      const response = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: friend.user.id }),
      });
      const data = (await response.json().catch(() => null)) as {
        conversation?: { id: string };
        error?: string;
      } | null;
      if (!response.ok || !data?.conversation) {
        throw new Error(data?.error ?? "Could not open this chat");
      }
      onClose();
      onOpenChat?.(data.conversation.id);
      window.dispatchEvent(new Event("mess:conversations-updated"));
      router.push(`/chat/${data.conversation.id}`);
    } catch (error) {
      toast.error(
        "Could not open chat",
        error instanceof Error ? error.message : undefined,
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New message"
      description="Pick a friend and jump straight into a conversation."
      size="md"
    >
      <Input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search your friends"
        autoFocus
        leftIcon={<Search className="h-4 w-4" />}
        aria-label="Search friends"
      />

      <div className="mt-4 max-h-[340px] overflow-y-auto pr-1">
        {loading ? (
          <div className="space-y-1.5">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="flex items-center gap-3 px-2.5 py-2.5">
                <Skeleton className="h-11 w-11" circle />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3 w-28" />
                  <Skeleton className="h-2.5 w-40 opacity-70" />
                </div>
              </div>
            ))}
          </div>
        ) : friends.length === 0 ? (
          <EmptyState
            compact
            icon={<Users className="h-6 w-6" />}
            title="No friends yet"
            description="Find someone by name or username, then send a friend request."
            action={
              <Link
                href="/dashboard?tab=discover"
                onClick={onClose}
                className="inline-flex h-9 items-center gap-2 rounded-full border border-line bg-surface-2 px-4 text-xs font-semibold text-foreground transition hover:bg-surface-3"
              >
                <UserRound className="h-3.5 w-3.5" />
                Find people
              </Link>
            }
          />
        ) : filtered.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-muted">
            No friends match “{query.trim()}”.
          </div>
        ) : (
          <div className="space-y-0.5">
            {filtered.map((friend) => (
              <FriendRow
                key={friend.friendshipId}
                friend={friend}
                busy={busyId === friend.user.id}
                onSelect={(item) => void selectFriend(item)}
              />
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
