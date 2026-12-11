"use client";

import { MessageCircle, Phone, UserMinus, Video } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { usePresence } from "@/hooks/useWebSocket";
import { cn, lastSeenLabel } from "@/lib/utils";
import type { CallKind, FriendEntry } from "@/types";

export function FriendCard({
  friend,
  busy,
  onMessage,
  onCall,
  onRemove,
}: {
  friend: FriendEntry;
  busy: boolean;
  onMessage: (userId: string) => void;
  onCall: (kind: CallKind) => void;
  onRemove: (friendshipId: string) => void;
}) {
  const status = usePresence(friend.user.id, friend.user.status);
  const online = status === "online";

  return (
    <div className="group relative flex flex-col gap-4 rounded-card border border-line bg-surface/45 p-4 transition-all duration-200 hover:border-line-strong hover:bg-surface/70 hover:shadow-soft">
      <div className="flex items-start gap-3">
        <Avatar
          name={friend.user.name}
          username={friend.user.username}
          src={friend.user.avatarUrl}
          size="lg"
          status={status}
          showStatus
          ring={online}
        />
        <div className="min-w-0 flex-1 pt-0.5">
          <p className="truncate text-[14px] font-semibold tracking-[-0.02em]">
            {friend.user.name}
          </p>
          <p className="truncate text-[11.5px] text-faint">@{friend.user.username}</p>
          <p
            className={cn(
              "mt-1 flex items-center gap-1.5 text-[10.5px]",
              online ? "text-emerald-400" : "text-faint",
            )}
          >
            {online ? (
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]" />
            ) : null}
            {lastSeenLabel(status, friend.user.lastSeenAt)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onRemove(friend.friendshipId)}
          disabled={busy}
          aria-label={`Remove ${friend.user.name}`}
          title="Remove friend"
          className="grid h-8 w-8 place-items-center rounded-full text-faint opacity-0 transition hover:bg-rose-500/10 hover:text-rose-400 group-hover:opacity-100 focus-visible:opacity-100 disabled:opacity-40"
        >
          <UserMinus className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant="secondary"
          fullWidth
          leftIcon={<MessageCircle className="h-3.5 w-3.5" />}
          disabled={busy}
          onClick={() => onMessage(friend.user.id)}
        >
          Message
        </Button>
        <Button
          size="icon-sm"
          variant="outline"
          aria-label={`Voice call ${friend.user.name}`}
          title={online ? "Voice call" : "Offline"}
          disabled={!online || busy}
          onClick={() => onCall("voice")}
          className="rounded-full"
        >
          <Phone className="h-3.5 w-3.5" />
        </Button>
        <Button
          size="icon-sm"
          variant="outline"
          aria-label={`Video call ${friend.user.name}`}
          title={online ? "Video call" : "Offline"}
          disabled={!online || busy}
          onClick={() => onCall("video")}
          className="rounded-full"
        >
          <Video className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}
