"use client";

import {
  ArrowDownLeft,
  ArrowUpRight,
  Phone,
  PhoneMissed,
  Video,
} from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/hooks/useAuth";
import { usePresence } from "@/hooks/useWebSocket";
import { cn, formatDuration, formatShortTime } from "@/lib/utils";
import type { CallKind, CallRecord } from "@/types";

function statusLabel(call: CallRecord, outgoing: boolean) {
  switch (call.status) {
    case "ringing":
      return "Ringing";
    case "missed":
      return outgoing ? "No answer" : "Missed";
    case "declined":
      return outgoing ? "Declined" : "You declined";
    case "cancelled":
      return "Cancelled";
    case "answered":
      return "In progress";
    default:
      return call.duration && call.duration > 0
        ? formatDuration(call.duration)
        : outgoing
          ? "Outgoing"
          : "Incoming";
  }
}

export function CallLogItem({
  call,
  onCall,
}: {
  call: CallRecord;
  onCall: (kind: CallKind) => void;
}) {
  const { user } = useAuth();
  const outgoing = call.callerId === user?.id;
  const peer = outgoing ? call.receiver : call.caller;
  const presence = usePresence(peer.id, peer.status);
  const online = presence === "online";
  const missed = call.status === "missed";
  const TypeIcon = call.type === "video" ? Video : Phone;

  return (
    <div
      className={cn(
        "group flex items-center gap-3 rounded-2xl border border-transparent px-3 py-3 transition-all duration-200 hover:border-line hover:bg-surface-2/45",
      )}
    >
      <div className="relative">
        <Avatar
          name={peer.name}
          username={peer.username}
          src={peer.avatarUrl}
          size="md"
          status={presence}
          showStatus
        />
        <span
          className={cn(
            "absolute -left-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full border-2 border-background",
            missed
              ? "bg-rose-500 text-white"
              : call.status === "ended" || call.status === "answered"
                ? "bg-emerald-500/90 text-white"
                : "bg-surface-3 text-muted",
          )}
        >
          {missed ? (
            <PhoneMissed className="h-2.5 w-2.5" />
          ) : (
            <TypeIcon className="h-2.5 w-2.5" />
          )}
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <p className="truncate text-[13.5px] font-semibold tracking-[-0.01em]">
            {peer.name}
          </p>
          <time className="shrink-0 text-[10px] text-faint">
            {formatShortTime(call.startedAt)}
          </time>
        </div>
        <p
          className={cn(
            "mt-0.5 flex items-center gap-1.5 text-[10.5px]",
            missed ? "text-rose-400" : "text-faint",
          )}
        >
          {outgoing ? (
            <ArrowUpRight className="h-3 w-3 shrink-0" />
          ) : (
            <ArrowDownLeft className="h-3 w-3 shrink-0" />
          )}
          {call.type === "video" ? "Video" : "Voice"} · {statusLabel(call, outgoing)}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
        <Button
          size="icon-sm"
          variant="secondary"
          aria-label={`Call ${peer.name}`}
          title={online ? "Voice call" : "Offline"}
          disabled={!online}
          onClick={() => onCall("voice")}
          className="rounded-full"
        >
          <Phone className="h-3.5 w-3.5" />
        </Button>
        <Button
          size="icon-sm"
          variant="secondary"
          aria-label={`Video call ${peer.name}`}
          title={online ? "Video call" : "Offline"}
          disabled={!online}
          onClick={() => onCall("video")}
          className="rounded-full"
        >
          <Video className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}
