"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Loader2, Phone, Search, Users, Video } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Skeleton } from "@/components/ui/Skeleton";
import { useCalls } from "@/hooks/useCalls";
import { usePresence } from "@/hooks/useWebSocket";
import { toast } from "@/store/useAppStore";
import type { CallKind, FriendEntry } from "@/types";

function CallPickerRow({
  friend,
  busy,
  disabled,
  onCall,
}: {
  friend: FriendEntry;
  busy: boolean;
  disabled: boolean;
  onCall: (kind: CallKind) => void;
}) {
  const status = usePresence(friend.user.id, friend.user.status);
  const online = status === "online";

  return (
    <div className="flex items-center gap-3 rounded-2xl px-2.5 py-2.5 transition hover:bg-surface-2/70">
      <Avatar
        name={friend.user.name}
        username={friend.user.username}
        src={friend.user.avatarUrl}
        size="md"
        status={status}
        showStatus
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-semibold">{friend.user.name}</p>
        <p className="truncate text-[10.5px] text-faint">
          @{friend.user.username} · {online ? "Active now" : "Offline"}
        </p>
      </div>
      <div className="flex gap-1.5">
        <Button
          size="icon-sm"
          variant="secondary"
          aria-label={`Voice call ${friend.user.name}`}
          title={online ? "Voice call" : "Offline"}
          disabled={!online || busy || disabled}
          onClick={() => onCall("voice")}
          className="rounded-full"
        >
          {busy ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Phone className="h-3.5 w-3.5" />
          )}
        </Button>
        <Button
          size="icon-sm"
          aria-label={`Video call ${friend.user.name}`}
          title={online ? "Video call" : "Offline"}
          disabled={!online || busy || disabled}
          onClick={() => onCall("video")}
          className="rounded-full"
        >
          <Video className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}

export function CallPickerModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { startCall, session } = useCalls();
  const [friends, setFriends] = useState<FriendEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [startingId, setStartingId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setQuery("");
    setStartingId(null);
    setLoading(true);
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

  async function call(friend: FriendEntry, kind: CallKind) {
    if (startingId || session) return;
    setStartingId(friend.user.id);
    try {
      await startCall(friend.user, kind);
      onClose();
    } finally {
      setStartingId(null);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Start a call"
      description="Pick a friend. They need to be online to receive it."
      size="md"
    >
      <Input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search your friends"
        autoFocus
        leftIcon={<Search className="h-4 w-4" />}
        aria-label="Search friends to call"
      />
      <div className="mt-4 max-h-[340px] overflow-y-auto pr-1">
        {loading ? (
          <div className="space-y-2">
            {[0, 1, 2].map((row) => (
              <div key={row} className="flex items-center gap-3 px-2.5 py-2.5">
                <Skeleton className="h-11 w-11" circle />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3 w-28" />
                  <Skeleton className="h-2.5 w-36 opacity-70" />
                </div>
                <Skeleton className="h-8 w-8 rounded-full" />
                <Skeleton className="h-8 w-8 rounded-full" />
              </div>
            ))}
          </div>
        ) : friends.length === 0 ? (
          <EmptyState
            compact
            icon={<Users className="h-6 w-6" />}
            title="No friends to call"
            description="Add a friend first, then you can call them right from here."
            action={
              <Link
                href="/dashboard?tab=discover"
                onClick={onClose}
                className="inline-flex h-9 items-center gap-2 rounded-full border border-line bg-surface-2 px-4 text-xs font-semibold transition hover:bg-surface-3"
              >
                <Users className="h-3.5 w-3.5" />
                Find friends
              </Link>
            }
          />
        ) : filtered.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-muted">
            No friends match “{query.trim()}”.
          </p>
        ) : (
          <div className="space-y-0.5">
            {filtered.map((friend) => (
              <CallPickerRow
                key={friend.friendshipId}
                friend={friend}
                busy={startingId === friend.user.id}
                disabled={Boolean(startingId) || Boolean(session)}
                onCall={(kind) => void call(friend, kind)}
              />
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
