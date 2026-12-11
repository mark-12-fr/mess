"use client";

import { Check, Clock3, Inbox, UserPlus, X } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatShortTime } from "@/lib/utils";
import type { FriendRequest } from "@/types";

export function FriendRequestList({
  incoming,
  outgoing,
  busyId,
  onAccept,
  onReject,
  onCancel,
}: {
  incoming: FriendRequest[];
  outgoing: FriendRequest[];
  busyId: string | null;
  onAccept: (id: string) => void;
  onReject: (id: string) => void;
  onCancel: (id: string) => void;
}) {
  if (incoming.length === 0 && outgoing.length === 0) {
    return (
      <EmptyState
        icon={<Inbox className="h-6 w-6" />}
        title="No pending requests"
        description="When someone wants to connect, their request will wait for you here."
      />
    );
  }

  return (
    <div className="space-y-7">
      <section>
        <div className="mb-2.5 flex items-center justify-between px-1">
          <h2 className="text-[10px] font-semibold tracking-[0.16em] text-faint uppercase">
            Incoming
          </h2>
          <span className="rounded-full border border-line bg-surface-2/60 px-2 py-0.5 text-[9.5px] font-semibold text-muted">
            {incoming.length}
          </span>
        </div>
        {incoming.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line px-4 py-5 text-center text-[11.5px] text-faint">
            No incoming requests right now.
          </p>
        ) : (
          <div className="space-y-2">
            {incoming.map((request) => {
              const busy = busyId === request.id;
              return (
                <div
                  key={request.id}
                  className="flex items-center gap-3 rounded-2xl border border-line bg-surface/45 p-3 transition hover:bg-surface/65"
                >
                  <Avatar
                    name={request.user.name}
                    username={request.user.username}
                    src={request.user.avatarUrl}
                    size="md"
                    status={request.user.status}
                    showStatus
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold">
                      {request.user.name}
                    </p>
                    <p className="truncate text-[11px] text-faint">
                      @{request.user.username} · wants to connect
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-[9.5px] text-faint">
                      <Clock3 className="h-2.5 w-2.5" />
                      {formatShortTime(request.createdAt)}
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    <Button
                      size="icon-sm"
                      aria-label={`Reject ${request.user.name}`}
                      title="Reject"
                      disabled={busy}
                      onClick={() => onReject(request.id)}
                      className="rounded-full bg-surface-2 text-muted shadow-none hover:bg-rose-500/12 hover:text-rose-400"
                      variant="secondary"
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon-sm"
                      aria-label={`Accept ${request.user.name}`}
                      title="Accept"
                      loading={busy}
                      onClick={() => onAccept(request.id)}
                      className="rounded-full"
                    >
                      {busy ? null : <Check className="h-3.5 w-3.5" />}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section>
        <div className="mb-2.5 flex items-center justify-between px-1">
          <h2 className="text-[10px] font-semibold tracking-[0.16em] text-faint uppercase">
            Sent
          </h2>
          <span className="rounded-full border border-line bg-surface-2/60 px-2 py-0.5 text-[9.5px] font-semibold text-muted">
            {outgoing.length}
          </span>
        </div>
        {outgoing.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line px-4 py-5 text-center text-[11.5px] text-faint">
            You haven&apos;t sent any requests yet.
          </p>
        ) : (
          <div className="space-y-2">
            {outgoing.map((request) => {
              const busy = busyId === request.id;
              return (
                <div
                  key={request.id}
                  className="flex items-center gap-3 rounded-2xl border border-line bg-surface/45 p-3"
                >
                  <Avatar
                    name={request.user.name}
                    username={request.user.username}
                    src={request.user.avatarUrl}
                    size="md"
                    status={request.user.status}
                    showStatus
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold">
                      {request.user.name}
                    </p>
                    <p className="truncate text-[11px] text-faint">
                      @{request.user.username}
                    </p>
                  </div>
                  <span className="hidden items-center gap-1 rounded-full border border-line bg-surface-2/60 px-2.5 py-1 text-[9.5px] font-medium text-faint sm:flex">
                    <UserPlus className="h-3 w-3" />
                    Pending
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    loading={busy}
                    onClick={() => onCancel(request.id)}
                    className="text-faint hover:text-rose-400"
                  >
                    Cancel
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
