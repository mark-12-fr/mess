"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Inbox,
  RefreshCw,
  Search,
  UserPlus,
  Users,
} from "lucide-react";
import { Button, buttonStyles } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { PageHeader } from "@/components/layout/PageHeader";
import { FriendCard } from "@/components/friends/FriendCard";
import { FriendRequestList } from "@/components/friends/FriendRequestList";
import { SearchUsers } from "@/components/friends/SearchUsers";
import { useCalls } from "@/hooks/useCalls";
import { useFriends } from "@/hooks/useFriends";
import { useOpenConversation } from "@/hooks/useOpenConversation";
import { cn } from "@/lib/utils";

type Tab = "friends" | "requests" | "discover";

const tabs: Array<{ id: Tab; label: string }> = [
  { id: "friends", label: "Friends" },
  { id: "requests", label: "Requests" },
  { id: "discover", label: "Discover" },
];

function FriendsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const q = searchParams.get("q") ?? "";
  const tabParam = searchParams.get("tab");
  const initialTab: Tab = q
    ? "discover"
    : tabParam === "requests" || tabParam === "discover"
      ? tabParam
      : "friends";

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
    router.replace(
      next === "friends" ? "/friends" : `/friends?tab=${next}`,
      { scroll: false },
    );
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

  return (
    <div className="mx-auto w-full max-w-6xl pb-10">
      <PageHeader
        eyebrow="Your circle"
        title="Friends"
        description="The people you've chosen to keep close. Manage requests, discover new faces, and start a conversation from anywhere."
        actions={
          <Link
            href="/friends?tab=discover"
            className={buttonStyles({ size: "sm", variant: "primary" })}
          >
            <UserPlus className="h-3.5 w-3.5" />
            Add people
          </Link>
        }
      />

      <div className="flex flex-wrap items-center gap-2 px-5 pb-5 md:px-8">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2/50 px-3 py-1 text-[10px] font-medium text-muted">
          <Users className="h-3 w-3" />
          {friends.length} {friends.length === 1 ? "friend" : "friends"}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2/50 px-3 py-1 text-[10px] font-medium text-muted">
          <Inbox className="h-3 w-3" />
          {incoming.length} incoming · {outgoing.length} sent
        </span>
        {error ? (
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
        ) : null}
      </div>

      <div className="px-5 md:px-8">
        <div className="inline-flex w-full gap-1 rounded-full border border-line bg-surface-2/35 p-1 sm:w-auto">
          {tabs.map((item) => {
            const active = tab === item.id;
            const count =
              item.id === "friends"
                ? friends.length
                : item.id === "requests"
                  ? incoming.length
                  : null;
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
                {count !== null && count > 0 ? (
                  <span
                    className={cn(
                      "grid min-w-[17px] place-items-center rounded-full px-1 text-[9px] font-bold leading-[17px]",
                      item.id === "requests" && count > 0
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

      <div className="px-5 pt-6 md:px-8">
        {tab === "friends" ? (
          <section>
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-[15px] font-semibold tracking-[-0.02em]">
                  Your friends
                </h2>
                <p className="mt-0.5 text-[11px] text-faint">
                  Presence updates live while you&apos;re here.
                </p>
              </div>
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
                    busy={busyId === friend.friendshipId || busyUserId === friend.user.id}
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
              initialQuery={q}
              onChanged={() => void refresh(true)}
            />
          </section>
        )}
      </div>
    </div>
  );
}

export default function FriendsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-6xl px-5 py-8 md:px-8">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="mt-3 h-4 w-80 max-w-full opacity-70" />
          <div className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((row) => (
              <Skeleton key={row} className="h-44 rounded-card" />
            ))}
          </div>
        </div>
      }
    >
      <FriendsContent />
    </Suspense>
  );
}
