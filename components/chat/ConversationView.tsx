"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Loader2,
  MessageCircle,
  Phone,
  RefreshCw,
  Video,
  WifiOff,
} from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { FullPageLoader } from "@/components/ui/Spinner";
import { MessageSkeleton } from "@/components/ui/Skeleton";
import { DateDivider } from "@/components/chat/DateDivider";
import { MessageBubble } from "@/components/chat/MessageBubble";
import { MessageInput } from "@/components/chat/MessageInput";
import { TypingIndicator } from "@/components/chat/TypingIndicator";
import { useAuth } from "@/hooks/useAuth";
import { useCalls } from "@/hooks/useCalls";
import { useChat } from "@/hooks/useChat";
import { usePresence, useSocket } from "@/hooks/useWebSocket";
import { cn, lastSeenLabel } from "@/lib/utils";
import type { Message } from "@/types";

function sameDay(first: string, second: string) {
  const a = new Date(first);
  const b = new Date(second);
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

type RenderedMessage = {
  message: Message;
  showDate: boolean;
  showAvatar: boolean;
  showTail: boolean;
};

function buildTimeline(messages: Message[]): RenderedMessage[] {
  return messages.map((message, index) => {
    const previous = messages[index - 1];
    const showDate = !previous || !sameDay(previous.createdAt, message.createdAt);
    const sameAuthor = previous?.senderId === message.senderId;
    const closeInTime =
      previous &&
      new Date(message.createdAt).getTime() -
        new Date(previous.createdAt).getTime() <
        5 * 60_000;
    const grouped = Boolean(previous) && sameAuthor && !showDate && closeInTime;
    return {
      message,
      showDate,
      showAvatar: !grouped,
      showTail: !grouped,
    };
  });
}

export function ConversationView({
  conversationId,
}: {
  conversationId: string;
}) {
  const { user } = useAuth();
  const { connected } = useSocket();
  const { startCall, session: activeCall } = useCalls();
  const {
    conversation,
    peer,
    messages,
    loading,
    error,
    typingNames,
    refresh,
    send,
    notifyTyping,
  } = useChat(conversationId);
  const presence = usePresence(peer?.id, peer?.status ?? "offline");
  const [starting, setStarting] = useState<"voice" | "video" | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const hasScrolledRef = useRef(false);
  const timeline = useMemo(() => buildTimeline(messages), [messages]);

  useEffect(() => {
    if (loading) return;
    const behavior: ScrollBehavior = hasScrolledRef.current ? "smooth" : "auto";
    bottomRef.current?.scrollIntoView({ behavior, block: "end" });
    hasScrolledRef.current = true;
  }, [messages.length, typingNames.length, loading]);

  async function call(kind: "voice" | "video") {
    if (!peer || starting) return;
    setStarting(kind);
    try {
      await startCall(peer, kind);
    } finally {
      setStarting(null);
    }
  }

  if (loading && !conversation) {
    return (
      <div className="chat-canvas flex h-full flex-col">
        <div className="flex h-[68px] items-center gap-3 border-b border-line px-4">
          <span className="h-10 w-10 animate-pulse rounded-full bg-surface-2" />
          <div className="space-y-2">
            <span className="block h-3 w-32 animate-pulse rounded-full bg-surface-2" />
            <span className="block h-2.5 w-20 animate-pulse rounded-full bg-surface-2" />
          </div>
        </div>
        <div className="mx-auto w-full max-w-3xl flex-1 space-y-3 px-4 py-6">
          <MessageSkeleton />
          <MessageSkeleton align="right" />
          <MessageSkeleton />
          <MessageSkeleton align="right" />
        </div>
      </div>
    );
  }

  if (error && !conversation) {
    return (
      <div className="chat-canvas grid h-full place-items-center px-6">
        <div className="text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-line bg-surface-2 text-muted">
            <WifiOff className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-lg font-semibold">Conversation unavailable</h2>
          <p className="mt-1.5 max-w-xs text-sm text-muted">{error}</p>
          <div className="mt-5 flex justify-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              onClick={() => void refresh()}
            >
              Try again
            </Button>
            <Link
              href="/dashboard"
              className="inline-flex h-8 items-center rounded-full border border-line px-3.5 text-xs font-semibold transition hover:bg-surface-2"
            >
              Back to chats
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!peer) return <FullPageLoader label="Opening conversation" />;

  const callDisabled = !connected || Boolean(activeCall) || Boolean(starting);
  const statusCopy = typingNames.length
    ? typingNames.length > 1
      ? "Several people are typing…"
      : "typing…"
    : presence === "online"
      ? "Active now"
      : lastSeenLabel(presence, peer.lastSeenAt);

  return (
    <div className="chat-canvas flex h-full min-h-0 flex-col">
      <header className="flex h-[68px] shrink-0 items-center justify-between gap-3 border-b border-line bg-background/55 px-3 backdrop-blur-2xl sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link
            href="/dashboard"
            aria-label="Back to chats"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted transition hover:bg-surface-2 hover:text-foreground lg:hidden"
          >
            <ArrowLeft className="h-4.5 w-4.5" />
          </Link>
          <Avatar
            name={peer.name}
            username={peer.username}
            src={peer.avatarUrl}
            size="md"
            status={presence}
            showStatus
          />
          <div className="min-w-0">
            <p className="truncate text-[14px] font-semibold tracking-[-0.015em]">
              {peer.name}
            </p>
            <p
              className={cn(
                "flex items-center gap-1.5 truncate text-[10.5px]",
                typingNames.length
                  ? "text-foreground"
                  : presence === "online"
                    ? "text-emerald-400"
                    : "text-faint",
              )}
            >
              {presence === "online" && !typingNames.length ? (
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]" />
              ) : null}
              {statusCopy}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Start voice call"
            title={connected ? "Voice call" : "Realtime connection required"}
            disabled={callDisabled}
            onClick={() => void call("voice")}
            className="rounded-full text-muted hover:text-foreground"
          >
            {starting === "voice" ? (
              <Loader2 className="h-4.5 w-4.5 animate-spin" />
            ) : (
              <Phone className="h-4.5 w-4.5" />
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Start video call"
            title={connected ? "Video call" : "Realtime connection required"}
            disabled={callDisabled}
            onClick={() => void call("video")}
            className="rounded-full text-muted hover:text-foreground"
          >
            {starting === "video" ? (
              <Loader2 className="h-4.5 w-4.5 animate-spin" />
            ) : (
              <Video className="h-4.5 w-4.5" />
            )}
          </Button>
          <Link
            href="/dashboard?tab=friends"
            aria-label="Open friends"
            title="Friends"
            className="ml-0.5 grid h-10 w-10 place-items-center rounded-full border border-line bg-surface-2/50 text-muted transition hover:bg-surface-3 hover:text-foreground"
          >
            <MessageCircle className="h-4 w-4" />
          </Link>
        </div>
      </header>

      {!connected ? (
        <div className="flex items-center justify-center gap-2 border-b border-amber-400/15 bg-amber-400/10 px-4 py-1.5 text-[10.5px] font-medium text-amber-300">
          <WifiOff className="h-3 w-3" />
          Reconnecting live updates — messages still save.
        </div>
      ) : null}

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-6">
        <div className="mx-auto flex max-w-3xl flex-col">
          {messages.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center px-6 py-20 text-center">
              <div className="relative mb-5">
                <span className="ig-gradient-soft absolute inset-0 scale-150 rounded-full blur-2xl" />
                <Avatar
                  name={peer.name}
                  username={peer.username}
                  src={peer.avatarUrl}
                  size="xl"
                  ring
                  className="relative"
                />
              </div>
              <p className="text-[11px] font-semibold tracking-[0.16em] text-faint uppercase">
                This is the beginning
              </p>
              <h2 className="mt-2 text-xl font-semibold tracking-[-0.03em]">
                Say hello to {peer.name.split(" ")[0]}
              </h2>
              <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-muted">
                No messages yet. A simple “hey” is a perfectly good place to
                start.
              </p>
            </div>
          ) : (
            timeline.map(({ message, showDate, showAvatar, showTail }) => (
              <div key={message.id}>
                {showDate ? <DateDivider date={message.createdAt} /> : null}
                <MessageBubble
                  message={message}
                  own={message.senderId === user?.id}
                  peer={peer}
                  showAvatar={showAvatar}
                  showTail={showTail}
                  onRetry={(body) => void send(body)}
                />
              </div>
            ))
          )}
          <div className="pt-2">
            <TypingIndicator
              names={typingNames}
              peerName={peer.name}
              peerUsername={peer.username}
              avatarUrl={peer.avatarUrl}
            />
          </div>
          <div ref={bottomRef} className="h-px" />
        </div>
      </div>

      <MessageInput
        peerName={peer.name.split(" ")[0]}
        onSend={send}
        onTyping={notifyTyping}
      />
    </div>
  );
}
