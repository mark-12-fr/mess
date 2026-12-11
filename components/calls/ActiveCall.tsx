"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Lock, Signal, Video, WifiOff } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { CallControls } from "@/components/calls/CallControls";
import { VideoGrid } from "@/components/calls/VideoGrid";
import { useCallDuration, useCalls } from "@/hooks/useCalls";
import { formatDuration } from "@/lib/utils";

export function ActiveCall() {
  const {
    session,
    localStream,
    remoteStream,
    micMuted,
    cameraOff,
    speakerOn,
    connectionState,
    error,
    endCall,
    toggleMic,
    toggleCamera,
    toggleSpeaker,
  } = useCalls();
  const duration = useCallDuration(session);
  const remoteAudioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const audio = remoteAudioRef.current;
    if (audio && audio.srcObject !== remoteStream) {
      audio.srcObject = remoteStream;
      if (remoteStream) void audio.play().catch(() => undefined);
    }
  }, [remoteStream]);

  if (!session || session.phase === "ended" || session.phase === "incoming") {
    return null;
  }

  const isVideo = session.kind === "video";
  const reconnecting =
    connectionState === "disconnected" ||
    connectionState === "failed" ||
    connectionState === "connecting" ||
    Boolean(error);

  const statusLabel =
    session.phase === "outgoing"
      ? "Ringing…"
      : session.phase === "connecting"
        ? "Connecting…"
        : reconnecting
          ? "Reconnecting…"
          : formatDuration(duration);

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#08080a]">
      {isVideo ? (
        <VideoGrid
          peer={session.peer}
          kind={session.kind}
          localStream={localStream}
          remoteStream={remoteStream}
          cameraOff={cameraOff}
          speakerOn={speakerOn}
          connected={session.phase === "active"}
        />
      ) : (
        <div className="absolute inset-0">
          <div
            aria-hidden="true"
            className="ig-gradient absolute -left-24 top-0 h-[440px] w-[440px] animate-float rounded-full opacity-[0.17] blur-[110px]"
          />
          <div
            aria-hidden="true"
            className="absolute -right-32 top-1/3 h-[480px] w-[480px] animate-float-slow rounded-full bg-[#bc1888] opacity-[0.15] blur-[120px]"
          />
          <div
            aria-hidden="true"
            className="absolute bottom-0 left-1/2 h-[320px] w-[520px] -translate-x-1/2 rounded-full bg-[#dc2743] opacity-[0.08] blur-[110px]"
          />
          <div className="dot-grid absolute inset-0 opacity-[0.15]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(0,0,0,0.35)_100%)]" />
        </div>
      )}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-black/70"
      />

      <header className="absolute inset-x-0 top-0 z-20 flex items-start justify-between px-5 pt-5 sm:px-8 sm:pt-6">
        <div className="flex items-center gap-3">
          <Avatar
            name={session.peer.name}
            username={session.peer.username}
            src={session.peer.avatarUrl}
            size="md"
            ring={session.phase === "active"}
          />
          <div>
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold tracking-[-0.01em] text-white">
                {session.peer.name}
              </p>
              <span className="flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.07] px-2 py-0.5 text-[9px] font-medium text-white/65 backdrop-blur-md">
                {isVideo ? (
                  <Video className="h-2.5 w-2.5" />
                ) : (
                  <Signal className="h-2.5 w-2.5" />
                )}
                {isVideo ? "Video" : "Voice"}
              </span>
            </div>
            <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-white/50">
              {reconnecting ? (
                <>
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-400" />
                  {statusLabel}
                </>
              ) : (
                <>
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
                  {session.phase === "active"
                    ? "Connected"
                    : statusLabel}
                </>
              )}
            </p>
          </div>
        </div>

        <div className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-black/20 px-3 py-1.5 text-[10px] font-medium text-white/55 backdrop-blur-xl sm:flex">
          <Lock className="h-3 w-3" />
          Peer-to-peer
        </div>
      </header>

      {!isVideo ? (
        <main className="relative z-10 flex h-full flex-col items-center justify-center px-6 pt-16">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 26 }}
            className="relative mb-9"
          >
            {session.phase === "outgoing" || session.phase === "connecting" ? (
              <>
                <span className="absolute inset-0 -m-5 animate-ring-pulse rounded-full border border-white/15" />
                <span className="absolute inset-0 -m-10 animate-ring-pulse-delayed rounded-full border border-white/10" />
              </>
            ) : null}
            <Avatar
              name={session.peer.name}
              username={session.peer.username}
              src={session.peer.avatarUrl}
              size="2xl"
              ring
            />
          </motion.div>
          <h1 className="text-3xl font-semibold tracking-[-0.04em] text-white">
            {session.peer.name}
          </h1>
          <p className="mt-2 text-sm tabular-nums text-white/45">
            {session.phase === "outgoing"
              ? "Calling…"
              : session.phase === "connecting"
                ? "Connecting securely…"
                : statusLabel}
          </p>
          <audio ref={remoteAudioRef} autoPlay playsInline muted={!speakerOn} />
        </main>
      ) : null}

      <AnimatePresence>
        {reconnecting ? (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="glass absolute left-1/2 top-24 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full border border-amber-400/20 px-4 py-2 text-xs font-medium text-amber-200"
          >
            <WifiOff className="h-3.5 w-3.5" />
            {error ?? "Connection unstable — reconnecting"}
          </motion.div>
        ) : null}
      </AnimatePresence>

      <footer className="absolute inset-x-0 bottom-0 z-20 flex flex-col items-center gap-5 px-6 pb-8 pt-16">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-black/80 via-black/35 to-transparent"
        />
        <div className="relative">
          <CallControls
            kind={session.kind}
            micMuted={micMuted}
            cameraOff={cameraOff}
            speakerOn={speakerOn}
            onToggleMic={toggleMic}
            onToggleCamera={toggleCamera}
            onToggleSpeaker={toggleSpeaker}
            onEnd={endCall}
          />
        </div>
        <p className="relative text-[10px] font-medium tracking-[0.16em] text-white/35 uppercase">
          {isVideo ? "Camera and mic stay in your control" : "Voice call · encrypted in transit"}
        </p>
      </footer>
    </div>
  );
}
