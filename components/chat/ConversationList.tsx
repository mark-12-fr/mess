"use client";

import { useMemo, useState } from "react";
import { MessageCircle, RefreshCw, Search, SquarePen, Users } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConversationSkeleton } from "@/components/ui/Skeleton";
import { ConversationListItem } from "@/components/chat/ConversationListItem";
import { NewChatModal } from "@/components/chat/NewChatModal";
import { useConversations } from "@/hooks/useConversations";
import { cn } from "@/lib/utils";

export function ConversationList({
  activeId,
  heading,
  showCompose = true,
  className,
  onNavigate,
}: {
  activeId?: string;
  heading?: string;
  showCompose?: boolean;
  className?: string;
  onNavigate?: () => void;
}) {
  const { conversations, loading, error, refresh } = useConversations();
  const [query, setQuery] = useState("");
  const [composeOpen, setComposeOpen] = useState(false);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return conversations;
    return conversations.filter((conversation) => {
      const haystack = [
        conversation.peer.name,
        conversation.peer.username,
        conversation.lastMessage?.body ?? "",
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(needle);
    });
  }, [conversations, query]);

  return (
    <div className={cn("flex min-h-0 flex-col", className)}>
      {heading || showCompose ? (
        <div className="flex items-center justify-between gap-3 px-3 pb-2 pt-1">
          {heading ? (
            <div className="flex items-baseline gap-2">
              <h2 className="text-[15px] font-semibold tracking-[-0.02em]">
                {heading}
              </h2>
              {conversations.length > 0 ? (
                <span className="text-[10px] font-medium text-faint">
                  {conversations.length}
                </span>
              ) : null}
            </div>
          ) : (
            <span />
          )}
          {showCompose ? (
            <Button
              size="icon-sm"
              variant="secondary"
              aria-label="New message"
              title="New message"
              onClick={() => setComposeOpen(true)}
              className="rounded-full"
            >
              <SquarePen className="h-3.5 w-3.5" />
            </Button>
          ) : null}
        </div>
      ) : null}

      <div className="px-3 pb-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search conversations"
            aria-label="Search conversations"
            className="h-9 w-full rounded-full border border-line bg-surface-2/50 pl-9 pr-3 text-[12px] text-foreground placeholder:text-faint transition focus:border-line-strong focus:bg-surface-2 focus:outline-none"
          />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {loading ? (
          <div className="space-y-1">
            {[0, 1, 2, 3, 4].map((row) => (
              <ConversationSkeleton key={row} />
            ))}
          </div>
        ) : error && conversations.length === 0 ? (
          <div className="px-4 py-12 text-center">
            <p className="text-sm font-medium">Could not load chats</p>
            <p className="mt-1 text-xs text-faint">{error}</p>
            <Button
              variant="secondary"
              size="sm"
              className="mt-4"
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              onClick={() => void refresh()}
            >
              Try again
            </Button>
          </div>
        ) : filtered.length === 0 ? (
          query ? (
            <div className="px-4 py-12 text-center text-sm text-muted">
              No chats match “{query.trim()}”.
            </div>
          ) : (
            <EmptyState
              compact
              icon={<MessageCircle className="h-6 w-6" />}
              title="Your inbox is quiet"
              description="Start a conversation with a friend and it will show up here."
              action={
                <Button
                  size="sm"
                  leftIcon={<Users className="h-3.5 w-3.5" />}
                  onClick={() => setComposeOpen(true)}
                >
                  New message
                </Button>
              }
            />
          )
        ) : (
          <div className="space-y-0.5">
            {filtered.map((conversation) => (
              <ConversationListItem
                key={conversation.id}
                conversation={conversation}
                active={conversation.id === activeId}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        )}
      </div>

      {showCompose ? (
        <NewChatModal
          open={composeOpen}
          onClose={() => setComposeOpen(false)}
          onOpenChat={onNavigate}
        />
      ) : null}
    </div>
  );
}
