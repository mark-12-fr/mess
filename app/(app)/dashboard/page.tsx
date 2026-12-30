"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { RefreshCw, Search, UserPlus, Users } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { ConversationList } from "@/components/chat/ConversationList";
import { FriendCard } from "@/components/friends/FriendCard";
import { FriendRequestList } from "@/components/friends/FriendRequestList";
import { SearchUsers } from "@/components/friends/SearchUsers";
import { useCalls } from "@/hooks/useCalls";
import { useFriends } from "@/hooks/useFriends";
import { useOpenConversation } from "@/hooks/useOpenConversation";
import { cn } from "@/lib/utils";

type Tab = "chats" | "friends" | "requests" | "discover";

const tabs: Array<{ id: Tab; label: string }> = [
  { id: "chats", label: "Chats" },
  { id: "friends", label: "Friends" },
  { id: "requests", label: "Requests" },
  { id: "discover", label: "Discover" },
];

function DashboardContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const q = searchParams.get("q") ?? "";
  const tabParam = searchParams.get("tab");
  const initialTab: Tab =
    tabParam === "friends" || tabParam === "requests" || tabParam === "discover"
      ? tabParam
      : "chats";

  const [tab, setTab] = useState<Tab>(initialTab);
  const [friendQuery, setFriendQuery] = useState("");
  const {
    friends,
    incoming,
    outgoing,
    loading,
    error,
    busyId,
    refresh,
    acceptRequest,
    rejectRequest,
    cancelRequest,
    removeFriend,
  } = useFriends();
  const { open, busyUserId } = useOpenConversation();
  const { startCall } = useCalls();

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    const onUpdated = () => void refresh(true);
    window.addEventListener("mess:friends-updated", onUpdated);
    return () => window.removeEventListener("mess:friends-updated", onUpdated);
  }, [refresh]);

  const filteredFriends = useMemo(() => {
    const needle = friendQuery.trim().toLowerCase();
    if (!needle) return friends;
    return friends.filter(
      (friend) =>
        friend.user.name.toLowerCase().includes(needle) ||
        friend.user.username.toLowerCase().includes(needle),
    );
  }, [friendQuery, friends]);

  function selectTab(next: Tab) {
    setTab(next);
    router.replace(next === "chats" ? "/dashboard" : `/dashboard?tab=${next}`, {
      scroll: false,
    });
  }

  async function confirmRemove(friendshipId: string) {
    const friend = friends.find((item) => item.friendshipId === friendshipId);
    const confirmed =
      typeof window !== "undefined"
        ? window.confirm(
            `Remove ${friend?.user.name ?? "this friend"}? You can always reconnect later.`,
          )
        : false;
    if (!confirmed) return;
    await removeFriend(friendshipId);
  }

  const counts: Partial<Record<Tab, number>> = {
    friends: friends.length,
    requests: incoming.length,
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 md:px-8 md:py-8">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div className="inline-flex w-full gap-1 rounded-full border border-line bg-surface-2/35 p-1 sm:w-auto">
          {tabs.map((item) => {
            const active = tab === item.id;
            const count = counts[item.id];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectTab(item.id)}
                aria-pressed={active}
                className={cn(
                  "relative flex flex-1 items-center justify-center gap-1.5 rounded-full px-4 py-2 text-[12px] font-semibold transition sm:flex-none",
                  active
                    ? "bg-surface text-foreground shadow-sm"
                    : "text-faint hover:text-foreground",
                )}
              >
                {item.label}
                {count !== undefined && count > 0 ? (
                  <span
                    className={cn(
                      "grid min-w-[17px] place-items-center rounded-full px-1 text-[9px] font-bold leading-[17px]",
                      item.id === "requests"
                        ? "ig-gradient text-white"
                        : "bg-surface-3 text-muted",
                    )}
                  >
                    {count > 99 ? "99+" : count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {error && tab !== "requests" ? (
        <div className="flex flex-wrap items-center gap-2 pb-5">
          <span className="inline-flex items-center gap-2 rounded-full border border-rose-500/20 bg-rose-500/10 px-3 py-1 text-[10px] font-medium text-rose-300">
            {error}
            <button
              type="button"
              onClick={() => void refresh()}
              className="underline underline-offset-2"
            >
              Retry
            </button>
          </span>
        </div>
      ) : null}

      {tab === "chats" ? (
        <Card className="flex h-[560px] flex-col overflow-hidden bg-surface/45 md:h-[620px]">
          <ConversationList heading="Inbox" className="h-full pt-3" />
        </Card>
      ) : tab === "friends" ? (
        <section>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-[15px] font-semibold tracking-[-0.02em]">
              Your friends
            </h2>
            <div className="relative w-full sm:w-[260px]">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
              <input
                value={friendQuery}
                onChange={(event) => setFriendQuery(event.target.value)}
                placeholder="Filter friends"
                aria-label="Filter friends"
                className="h-9 w-full rounded-full border border-line bg-surface-2/50 pl-9 pr-3 text-[12px] text-foreground placeholder:text-faint transition focus:border-line-strong focus:bg-surface-2 focus:outline-none"
              />
            </div>
          </div>

          {loading ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {[0, 1, 2, 3, 4, 5].map((card) => (
                <div
                  key={card}
                  className="rounded-card border border-line bg-surface/40 p-4"
                >
                  <div className="flex gap-3">
                    <Skeleton className="h-14 w-14" circle />
                    <div className="flex-1 space-y-2 pt-1">
                      <Skeleton className="h-3.5 w-32" />
                      <Skeleton className="h-3 w-20 opacity-70" />
                      <Skeleton className="h-2.5 w-24 opacity-50" />
                    </div>
                  </div>
                  <div className="mt-4 flex gap-2">
                    <Skeleton className="h-8 flex-1 rounded-full" />
                    <Skeleton className="h-8 w-8 rounded-full" />
                    <Skeleton className="h-8 w-8 rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : friends.length === 0 ? (
            <EmptyState
              icon={<Users className="h-6 w-6" />}
              title="No friends yet"
              description="Search for someone you know, send a request, and your circle starts here."
              action={
                <Button
                  size="sm"
                  leftIcon={<UserPlus className="h-3.5 w-3.5" />}
                  onClick={() => selectTab("discover")}
                >
                  Find people
                </Button>
              }
            />
          ) : filteredFriends.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-sm font-medium">No friends match that filter</p>
              <button
                type="button"
                onClick={() => setFriendQuery("")}
                className="mt-2 text-xs text-faint underline underline-offset-4 hover:text-foreground"
              >
                Clear filter
              </button>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {filteredFriends.map((friend) => (
                <FriendCard
                  key={friend.friendshipId}
                  friend={friend}
                  busy={
                    busyId === friend.friendshipId ||
                    busyUserId === friend.user.id
                  }
                  onMessage={(id) => void open(id)}
                  onCall={(kind) => void startCall(friend.user, kind)}
                  onRemove={(id) => void confirmRemove(id)}
                />
              ))}
            </div>
          )}
        </section>
      ) : tab === "requests" ? (
        <section className="max-w-3xl">
          {loading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((row) => (
                <Skeleton key={row} className="h-20 w-full rounded-2xl" />
              ))}
            </div>
          ) : (
            <FriendRequestList
              incoming={incoming}
              outgoing={outgoing}
              busyId={busyId}
              onAccept={(id) => void acceptRequest(id)}
              onReject={(id) => void rejectRequest(id)}
              onCancel={(id) => void cancelRequest(id)}
            />
          )}
          {error ? (
            <Button
              variant="secondary"
              size="sm"
              className="mt-5"
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              onClick={() => void refresh()}
            >
              Reload requests
            </Button>
          ) : null}
        </section>
      ) : (
        <section className="max-w-3xl">
          <SearchUsers
            key={q}
            initialQuery={q}
            onChanged={() => void refresh(true)}
          />
        </section>
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 md:px-8 md:py-8">
          <Skeleton className="h-10 w-full max-w-sm rounded-full" />
          <Skeleton className="mt-5 h-[560px] w-full rounded-card" />
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
