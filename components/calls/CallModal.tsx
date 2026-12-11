"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  CircleAlert,
  CircleSlash,
  Phone,
  PhoneMissed,
  PhoneOff,
  Video,
} from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { useCallDuration, useCalls } from "@/hooks/useCalls";
import { formatDuration } from "@/lib/utils";
import type { CallEndReason } from "@/contexts/CallContext";
import { IncomingCall } from "@/components/calls/IncomingCall";
import { ActiveCall } from "@/components/calls/ActiveCall";

function endCopy(reason?: CallEndReason) {
  switch (reason) {
    case "declined":
      return { title: "Call declined", icon: CircleSlash };
    case "missed":
      return { title: "Missed call", icon: PhoneMissed };
    case "no-answer":
      return { title: "No answer", icon: PhoneMissed };
    case "busy":
      return { title: "Line busy", icon: PhoneOff };
    case "cancelled":
      return { title: "Call cancelled", icon: CircleSlash };
    case "failed":
      return { title: "Call disconnected", icon: CircleAlert };
    case "unavailable":
      return { title: "Person unavailable", icon: PhoneOff };
    default:
      return { title: "Call ended", icon: PhoneOff };
  }
}

function EndedCall() {
  const { session, dismissCall, startCall } = useCalls();
  const duration = useCallDuration(session);
  if (!session) return null;
  const copy = endCopy(session.endReason);
  const Icon = copy.icon;
  const isVideo = session.kind === "video";

  return (
    <div className="relative flex h-dvh w-full items-center justify-center overflow-hidden bg-[#070709] px-5">
      <div
        aria-hidden="true"
        className="ig-gradient absolute -top-32 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full opacity-[0.13] blur-[110px]"
      />
      <div
        aria-hidden="true"
        className="absolute bottom-0 right-0 h-80 w-80 rounded-full bg-[#bc1888] opacity-10 blur-[110px]"
      />
      <motion.div
        initial={{ opacity: 0, y: 22, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 320, damping: 28 }}
        className="glass-strong relative w-full max-w-sm rounded-[28px] border border-line p-7 text-center shadow-glass"
      >
        <div className="relative mx-auto mb-6 w-fit">
          <Avatar
            name={session.peer.name}
            username={session.peer.username}
            src={session.peer.avatarUrl}
            size="xl"
            ring
          />
          <span className="absolute -bottom-1 -right-1 grid h-8 w-8 place-items-center rounded-full border-2 border-background bg-surface-3 text-muted">
            <Icon className="h-3.5 w-3.5" />
          </span>
        </div>
        <h2 className="text-xl font-semibold tracking-[-0.03em]">
          {copy.title}
        </h2>
        <p className="mt-1.5 text-sm text-muted">
          {session.peer.name}
          {duration > 0 ? ` · ${formatDuration(duration)}` : ""}
        </p>
        {session.endReason === "declined" ||
        session.endReason === "busy" ||
        session.endReason === "unavailable" ? (
          <p className="mt-2 text-xs text-faint">
            {session.endReason === "declined"
              ? "They couldn't take your call."
              : session.endReason === "busy"
                ? "They're already on another call."
                : "They may be offline right now."}
          </p>
        ) : null}

        <div className="mt-7 flex gap-2.5">
          <Button
            variant="secondary"
            fullWidth
            onClick={dismissCall}
            className="rounded-full"
          >
            Done
          </Button>
          <Button
            fullWidth
            leftIcon={
              isVideo ? (
                <Video className="h-4 w-4" />
              ) : (
                <Phone className="h-4 w-4" />
              )
            }
            onClick={() => {
              const peer = session.peer;
              const kind = session.kind;
              dismissCall();
              void startCall(peer, kind);
            }}
          >
            Call back
          </Button>
        </div>
      </motion.div>
    </div>
  );
}

export function CallModal() {
  const { session } = useCalls();
  return (
    <AnimatePresence>
      {session ? (
        <motion.div
          key={session.callId}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-[100] bg-[#070709]"
          role="dialog"
          aria-modal="true"
          aria-label={session.kind === "video" ? "Video call" : "Voice call"}
        >
          {session.phase === "incoming" ? (
            <IncomingCall />
          ) : session.phase === "ended" ? (
            <EndedCall />
          ) : (
            <ActiveCall />
          )}
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
