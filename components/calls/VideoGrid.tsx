"use client";

import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { CameraOff, Wifi } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { cn } from "@/lib/utils";
import type { CallKind, PublicUser } from "@/types";

type VideoGridProps = {
  peer: PublicUser;
  kind: CallKind;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  cameraOff: boolean;
  speakerOn: boolean;
  connected: boolean;
};

export function VideoGrid({
  peer,
  localStream,
  remoteStream,
  cameraOff,
  speakerOn,
  connected,
}: VideoGridProps) {
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const localVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = remoteVideoRef.current;
    if (video && video.srcObject !== remoteStream) {
      video.srcObject = remoteStream;
      if (remoteStream) {
        void video.play().catch(() => undefined);
      }
    }
  }, [remoteStream]);

  useEffect(() => {
    const video = localVideoRef.current;
    if (video && video.srcObject !== localStream) {
      video.srcObject = localStream;
      if (localStream) {
        void video.play().catch(() => undefined);
      }
    }
  }, [localStream]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#08080a]">
      <video
        ref={remoteVideoRef}
        autoPlay
        playsInline
        muted={!speakerOn}
        className={cn(
          "absolute inset-0 h-full w-full object-cover transition-opacity duration-700",
          remoteStream ? "opacity-100" : "opacity-0",
        )}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_70%_55%_at_50%_45%,rgba(220,39,67,0.12),transparent_65%),linear-gradient(to_bottom,rgba(0,0,0,0.55),transparent_25%,transparent_65%,rgba(0,0,0,0.85))]"
      />
      <div
        aria-hidden="true"
        className="ig-gradient absolute -left-32 top-1/3 h-72 w-72 animate-float rounded-full opacity-[0.13] blur-[100px]"
      />
      <div
        aria-hidden="true"
        className="absolute -right-24 bottom-1/4 h-80 w-80 animate-float-slow rounded-full bg-[#bc1888] opacity-10 blur-[110px]"
      />

      {!remoteStream ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          className="absolute inset-0 flex flex-col items-center justify-center gap-5"
        >
          <div className="relative">
            <span className="absolute inset-0 scale-125 rounded-full border border-white/10" />
            <span className="animate-ring-pulse absolute inset-0 rounded-full border border-white/15" />
            <Avatar
              name={peer.name}
              username={peer.username}
              src={peer.avatarUrl}
              size="2xl"
              ring
            />
          </div>
          <div className="text-center">
            <p className="text-xl font-semibold tracking-[-0.02em] text-white">
              {peer.name}
            </p>
            <p className="mt-1 flex items-center justify-center gap-1.5 text-xs text-white/55">
              {connected ? (
                <>
                  <Wifi className="h-3.5 w-3.5" /> Waiting for video…
                </>
              ) : (
                "Connecting video…"
              )}
            </p>
          </div>
        </motion.div>
      ) : null}

      <motion.div
        drag
        dragConstraints={{ left: -40, right: 40, top: -40, bottom: 40 }}
        dragElastic={0.08}
        className="absolute bottom-32 right-4 z-10 h-40 w-28 cursor-grab touch-none overflow-hidden rounded-2xl border border-white/15 bg-[#111] shadow-[0_20px_60px_-20px_rgba(0,0,0,0.9)] active:cursor-grabbing sm:bottom-28 sm:right-6 sm:h-52 sm:w-36 md:h-60 md:w-44"
      >
        <video
          ref={localVideoRef}
          autoPlay
          playsInline
          muted
          className={cn(
            "h-full w-full -scale-x-100 object-cover transition-opacity duration-300",
            cameraOff && "opacity-0",
          )}
        />
        {cameraOff ? (
          <div className="absolute inset-0 grid place-items-center bg-surface-2">
            <div className="flex flex-col items-center gap-2">
              <Avatar
                name="You"
                username={peer.username}
                size="md"
              />
              <span className="flex items-center gap-1 text-[10px] text-muted">
                <CameraOff className="h-3 w-3" /> Camera off
              </span>
            </div>
          </div>
        ) : null}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-2 pb-1.5 pt-4">
          <span className="text-[10px] font-medium text-white/80">You</span>
        </div>
      </motion.div>
    </div>
  );
}
