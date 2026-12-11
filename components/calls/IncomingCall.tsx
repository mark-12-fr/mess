"use client";

import { motion } from "framer-motion";
import { Phone, Video } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Logo } from "@/components/ui/Logo";
import { useCalls } from "@/hooks/useCalls";

export function IncomingCall() {
  const { session, acceptCall, declineCall } = useCalls();
  if (!session || session.phase !== "incoming") return null;

  const isVideo = session.kind === "video";

  return (
    <div className="relative flex h-dvh w-full flex-col overflow-hidden bg-[#07070a]">
      <div
        aria-hidden="true"
        className="ig-gradient absolute -top-40 left-1/2 h-[560px] w-[560px] -translate-x-1/2 rounded-full opacity-[0.18] blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-48 left-1/2 h-[520px] w-[520px] -translate-x-1/2 rounded-full bg-[#bc1888] opacity-[0.14] blur-[130px]"
      />
      <div className="dot-grid absolute inset-0 opacity-[0.16]" />

      <header className="relative z-10 flex items-center justify-between px-6 pt-6 sm:px-10 sm:pt-8">
        <Logo size="sm" showWordmark />
        <span className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-[10px] font-semibold tracking-[0.16em] text-white/65 uppercase backdrop-blur-xl">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
          </span>
          Incoming call
        </span>
      </header>

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 pb-8">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 24 }}
          className="relative mb-10"
        >
          <span className="absolute inset-0 -m-6 animate-ring-pulse rounded-full border border-white/15" />
          <span className="absolute inset-0 -m-12 animate-ring-pulse-delayed rounded-full border border-white/10" />
          <span className="absolute inset-0 -m-20 rounded-full border border-white/[0.06]" />
          <div className="relative rounded-full shadow-[0_30px_120px_-30px_rgba(220,39,67,0.8)]">
            <Avatar
              name={session.peer.name}
              username={session.peer.username}
              src={session.peer.avatarUrl}
              size="2xl"
              ring
            />
          </div>
        </motion.div>

        <motion.div
          initial={{ y: 16, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="text-center"
        >
          <p className="text-[11px] font-semibold tracking-[0.2em] text-white/45 uppercase">
            {isVideo ? "Video call" : "Voice call"}
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-white sm:text-4xl">
            {session.peer.name}
          </h1>
          <p className="mt-2 text-sm text-white/50">
            @{session.peer.username} is calling you…
          </p>
        </motion.div>

        <motion.div
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2, type: "spring", stiffness: 300, damping: 28 }}
          className="mt-16 flex items-center gap-14 sm:gap-20"
        >
          <div className="flex flex-col items-center gap-3">
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={declineCall}
              aria-label="Decline call"
              className="grid h-[68px] w-[68px] place-items-center rounded-full bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-[0_20px_50px_-15px_rgba(244,63,94,0.8)] transition hover:brightness-110"
            >
              <Phone className="h-6 w-6 rotate-[135deg]" />
            </motion.button>
            <span className="text-xs font-medium text-white/55">Decline</span>
          </div>

          <div className="flex flex-col items-center gap-3">
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={() => void acceptCall()}
              aria-label="Accept call"
              className="relative grid h-[68px] w-[68px] place-items-center rounded-full bg-gradient-to-br from-emerald-400 to-teal-600 text-white shadow-[0_20px_50px_-15px_rgba(16,185,129,0.8)] transition hover:brightness-110"
            >
              <span className="absolute inset-0 -z-10 animate-ping rounded-full bg-emerald-400/30" />
              {isVideo ? (
                <Video className="h-6 w-6" />
              ) : (
                <Phone className="h-6 w-6" />
              )}
            </motion.button>
            <span className="text-xs font-medium text-white/55">Accept</span>
          </div>
        </motion.div>
      </main>

      <footer className="relative z-10 pb-8 text-center">
        <p className="text-[11px] text-white/30">
          {isVideo ? "Camera and microphone" : "Microphone"} will activate when
          you accept
        </p>
      </footer>
    </div>
  );
}
