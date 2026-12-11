"use client";

import Link from "next/link";
import { CheckCheck, ImageIcon } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { useAuth } from "@/hooks/useAuth";
import { usePresence } from "@/hooks/useWebSocket";
import { cn, formatShortTime } from "@/lib/utils";
import type { ConversationSummary } from "@/types";

export function ConversationListItem({
  conversation,
  active = false,
  onNavigate,
}: {
  conversation: ConversationSummary;
  active?: boolean;
  onNavigate?: () => void;
}) {
  const { user } = useAuth();
  const status = usePresence(conversation.peer.id, conversation.peer.status);
  const { lastMessage, unreadCount } = conversation;
  const mine = lastMessage?.senderId === user?.id;

  const preview = lastMessage
    ? `${mine ? "You: " : ""}${lastMessage.body}`
    : "Say hello — start the conversation";
  const unread = unreadCount > 0;

  return (
    <Link
      href={`/chat/${conversation.id}`}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex items-center gap-3 rounded-2xl px-3 py-3 transition-all duration-200",
        active
          ? "bg-surface-2/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]"
          : "hover:bg-surface-2/55",
      )}
    >
      {active ? (
        <span className="ig-gradient absolute left-0 top-1/2 h-7 w-[3px] -translate-y-1/2 rounded-r-full" />
      ) : null}

      <Avatar
        name={conversation.peer.name}
        username={conversation.peer.username}
        src={conversation.peer.avatarUrl}
        size="md"
        status={status}
        showStatus
        ring={unread}
      />

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <p
            className={cn(
              "truncate text-[13.5px] tracking-[-0.01em]",
              unread ? "font-semibold text-foreground" : "font-medium",
            )}
          >
            {conversation.peer.name}
          </p>
          <time
            className={cn(
              "shrink-0 text-[10px]",
              unread ? "font-semibold text-foreground" : "text-faint",
            )}
          >
            {lastMessage
              ? formatShortTime(lastMessage.createdAt)
              : formatShortTime(conversation.updatedAt)}
          </time>
        </div>
        <div className="mt-0.5 flex items-center justify-between gap-2">
          <p
            className={cn(
              "min-w-0 truncate text-[11.5px]",
              unread ? "font-medium text-muted" : "text-faint",
            )}
          >
            {mine && lastMessage?.status === "read" ? (
              <CheckCheck className="mr-1 inline h-3 w-3 text-sky-400" />
            ) : mine ? (
              <CheckCheck className="mr-1 inline h-3 w-3 opacity-40" />
            ) : null}
            {lastMessage?.body.startsWith("[image]") ? (
              <>
                <ImageIcon className="mr-1 inline h-3 w-3" />
                Photo
              </>
            ) : (
              preview
            )}
          </p>
          {unread ? (
            <span className="ig-gradient grid min-w-[18px] shrink-0 place-items-center rounded-full px-1.5 text-[9px] font-bold leading-[18px] text-white shadow-[0_2px_8px_rgba(220,39,67,0.45)]">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
