"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
  Video,
} from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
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
      <section className="relative overflow-hidden rounded-[28px] border border-line bg-surface/45 p-6 shadow-soft sm:p-8">
        <div
          aria-hidden="true"
          className="ig-gradient pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full opacity-[0.1] blur-[80px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-[#bc1888] opacity-[0.07] blur-[90px]"
        />
        <div className="dot-grid pointer-events-none absolute inset-0 opacity-[0.06]" />

        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <Badge variant="outline" dot className="border-line bg-surface-2/40">
              {onlineFriends.length > 0
                ? `${onlineFriends.length} ${onlineFriends.length === 1 ? "person" : "people"} around`
                : "Your circle is quiet"}
            </Badge>
            <h1 className="mt-4 text-balance text-[30px] font-semibold leading-[1.08] tracking-[-0.045em] sm:text-[36px]">
              {greeting()}, <span className="ig-text">{firstName}</span>.
            </h1>
            <p className="mt-2 max-w-lg text-[13px] leading-relaxed text-muted">
              The inbox is yours. Pick up a thread, check in on someone, or make
              a call that skips the small talk.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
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

          <div className="flex gap-2.5 sm:shrink-0">
            <div className="rounded-2xl border border-line bg-surface-2/45 px-4 py-3">
              <div className="flex items-center gap-2 text-faint">
                <Users className="h-3.5 w-3.5" />
                <span className="text-[9px] font-semibold tracking-[0.14em] uppercase">
                  Friends
                </span>
              </div>
              <p className="mt-1.5 text-xl font-semibold tabular-nums tracking-[-0.03em]">
                {loading ? "—" : friends.length}
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-surface-2/45 px-4 py-3">
              <div className="flex items-center gap-2 text-faint">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]" />
                <span className="text-[9px] font-semibold tracking-[0.14em] uppercase">
                  Live
                </span>
              </div>
              <p className="mt-1.5 text-xl font-semibold tabular-nums tracking-[-0.03em]">
                {loading ? "—" : onlineFriends.length}
              </p>
            </div>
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

          <Card className="relative overflow-hidden bg-surface/45 p-5">
            <div
              aria-hidden="true"
              className="ig-gradient-soft pointer-events-none absolute inset-0"
            />
            <div className="relative">
              <span className="grid h-10 w-10 place-items-center rounded-2xl border border-line bg-surface-2/70 text-[#e6683c]">
                <Sparkles className="h-4 w-4" />
              </span>
              <h3 className="mt-3 text-[15px] font-semibold tracking-[-0.02em]">
                Grow your circle
              </h3>
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">
                Search by name or @username, send a request, and start a thread
                the second they accept.
              </p>
              <Link
                href="/friends?tab=discover"
                className="mt-4 inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-foreground transition hover:gap-2"
              >
                Discover people
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </Card>

          <Card className="bg-surface/45 p-5">
            <div className="flex items-center gap-2 text-faint">
              <ShieldCheck className="h-4 w-4" />
              <span className="text-[9px] font-semibold tracking-[0.16em] uppercase">
                How calls work
              </span>
            </div>
            <p className="mt-2.5 text-[12px] leading-relaxed text-muted">
              Voice and video travel directly between browsers over WebRTC. The
              server only helps the two of you find each other.
            </p>
            <div className="mt-3.5 flex gap-2">
              <span className="flex items-center gap-1.5 rounded-full border border-line bg-surface-2/60 px-2.5 py-1 text-[9.5px] font-medium text-muted">
                <Phone className="h-3 w-3" /> Voice
              </span>
              <span className="flex items-center gap-1.5 rounded-full border border-line bg-surface-2/60 px-2.5 py-1 text-[9.5px] font-medium text-muted">
                <Video className="h-3 w-3" /> Video
              </span>
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}
