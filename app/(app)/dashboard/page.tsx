"use client";

import Link from "next/link";
import {
  MessageCircle,
  Phone,
  UserPlus,
  Users,
} from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { buttonStyles } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { ConversationList } from "@/components/chat/ConversationList";
import { useAuth } from "@/hooks/useAuth";
import { useFriends } from "@/hooks/useFriends";
import { useOpenConversation } from "@/hooks/useOpenConversation";
import { useSocket } from "@/hooks/useWebSocket";
import { cn } from "@/lib/utils";
import type { FriendEntry } from "@/types";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 5) return "Still up";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function OnlineFriend({
  friend,
  onMessage,
  busy,
}: {
  friend: FriendEntry;
  onMessage: (userId: string) => void;
  busy: boolean;
}) {
  return (
    <div className="group flex items-center gap-3 rounded-2xl px-2 py-2 transition hover:bg-surface-2/70">
      <Avatar
        name={friend.user.name}
        username={friend.user.username}
        src={friend.user.avatarUrl}
        size="sm"
        status="online"
        showStatus
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[12.5px] font-semibold">{friend.user.name}</p>
        <p className="truncate text-[10.5px] text-faint">@{friend.user.username}</p>
      </div>
      <button
        type="button"
        onClick={() => onMessage(friend.user.id)}
        disabled={busy}
        aria-label={`Message ${friend.user.name}`}
        title="Message"
        className="grid h-8 w-8 place-items-center rounded-full border border-line bg-surface-2/60 text-muted transition hover:bg-surface-3 hover:text-foreground disabled:opacity-50"
      >
        <MessageCircle className={cn("h-3.5 w-3.5", busy && "animate-pulse")} />
      </button>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { friends, loading } = useFriends();
  const { presence } = useSocket();
  const { open, busyUserId } = useOpenConversation();

  const onlineFriends = friends.filter(
    (friend) => (presence[friend.user.id] ?? friend.user.status) === "online",
  );
  const firstName = user?.name.split(" ")[0] ?? "there";

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 md:px-8 md:py-8">
      <section className="rounded-2xl border border-line bg-surface/45 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-[24px] font-semibold tracking-[-0.03em] sm:text-[28px]">
            {greeting()}, {firstName}.
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/friends?tab=discover"
              className={buttonStyles({ size: "sm", variant: "primary" })}
            >
              <UserPlus className="h-3.5 w-3.5" />
              Find friends
            </Link>
            <Link
              href="/calls"
              className={buttonStyles({ size: "sm", variant: "secondary" })}
            >
              <Phone className="h-3.5 w-3.5" />
              Call history
            </Link>
          </div>
        </div>
      </section>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px] xl:gap-6">
        <Card className="flex h-[560px] flex-col overflow-hidden bg-surface/45 md:h-[620px]">
          <ConversationList heading="Inbox" className="h-full pt-3" />
        </Card>

        <aside className="space-y-4">
          <Card className="bg-surface/45 p-4">
            <div className="flex items-center justify-between px-1 pb-2">
              <div>
                <p className="text-[10px] font-semibold tracking-[0.16em] text-faint uppercase">
                  Active now
                </p>
                <p className="mt-0.5 text-[11px] text-muted">
                  Live presence, updated instantly
                </p>
              </div>
              <span className="flex h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.7)]" />
            </div>
            {loading ? (
              <div className="space-y-2 pt-1">
                {[0, 1, 2].map((row) => (
                  <div key={row} className="flex items-center gap-3 px-2 py-2">
                    <Skeleton className="h-9 w-9" circle />
                    <div className="flex-1 space-y-1.5">
                      <Skeleton className="h-3 w-24" />
                      <Skeleton className="h-2 w-16 opacity-70" />
                    </div>
                  </div>
                ))}
              </div>
            ) : onlineFriends.length === 0 ? (
              <div className="px-2 py-5 text-center">
                <div className="mx-auto grid h-10 w-10 place-items-center rounded-full border border-line bg-surface-2 text-faint">
                  <Users className="h-4 w-4" />
                </div>
                <p className="mt-2.5 text-[12px] font-medium">No one is live</p>
                <p className="mt-1 text-[10.5px] leading-relaxed text-faint">
                  Friends appear here the moment they open mess.
                </p>
              </div>
            ) : (
              <div className="space-y-0.5">
                {onlineFriends.slice(0, 5).map((friend) => (
                  <OnlineFriend
                    key={friend.friendshipId}
                    friend={friend}
                    onMessage={(id) => void open(id)}
                    busy={busyUserId === friend.user.id}
                  />
                ))}
              </div>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}
