"use client";

import { motion } from "framer-motion";
import {
  Camera,
  CameraOff,
  Mic,
  MicOff,
  PhoneOff,
  Volume2,
  VolumeX,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { CallKind } from "@/types";

type CallControlsProps = {
  kind: CallKind;
  micMuted: boolean;
  cameraOff: boolean;
  speakerOn: boolean;
  onToggleMic: () => void;
  onToggleCamera: () => void;
  onToggleSpeaker: () => void;
  onEnd: () => void;
  compact?: boolean;
};

function ControlButton({
  label,
  active,
  danger,
  onClick,
  children,
  compact,
}: {
  label: string;
  active?: boolean;
  danger?: boolean;
  onClick: () => void;
  children: React.ReactNode;
  compact?: boolean;
}) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.92 }}
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn(
        "relative grid place-items-center rounded-full border transition-all duration-200",
        compact ? "h-11 w-11" : "h-14 w-14",
        danger
          ? "border-transparent bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-[0_12px_36px_-10px_rgba(244,63,94,0.75)] hover:brightness-110"
          : active
            ? "border-transparent bg-white text-black shadow-[0_10px_28px_-12px_rgba(255,255,255,0.5)]"
            : "border-white/10 bg-white/[0.08] text-white backdrop-blur-xl hover:bg-white/[0.16]",
      )}
    >
      {children}
    </motion.button>
  );
}

export function CallControls({
  kind,
  micMuted,
  cameraOff,
  speakerOn,
  onToggleMic,
  onToggleCamera,
  onToggleSpeaker,
  onEnd,
  compact = false,
}: CallControlsProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-center",
        compact ? "gap-2.5" : "gap-3.5 sm:gap-5",
      )}
    >
      <ControlButton
        label={micMuted ? "Unmute microphone" : "Mute microphone"}
        active={micMuted}
        onClick={onToggleMic}
        compact={compact}
      >
        {micMuted ? (
          <MicOff className={compact ? "h-4 w-4" : "h-5 w-5"} />
        ) : (
          <Mic className={compact ? "h-4 w-4" : "h-5 w-5"} />
        )}
      </ControlButton>

      {kind === "video" ? (
        <ControlButton
          label={cameraOff ? "Turn camera on" : "Turn camera off"}
          active={cameraOff}
          onClick={onToggleCamera}
          compact={compact}
        >
          {cameraOff ? (
            <CameraOff className={compact ? "h-4 w-4" : "h-5 w-5"} />
          ) : (
            <Camera className={compact ? "h-4 w-4" : "h-5 w-5"} />
          )}
        </ControlButton>
      ) : null}

      <ControlButton
        label={speakerOn ? "Mute speaker" : "Unmute speaker"}
        active={!speakerOn}
        onClick={onToggleSpeaker}
        compact={compact}
      >
        {speakerOn ? (
          <Volume2 className={compact ? "h-4 w-4" : "h-5 w-5"} />
        ) : (
          <VolumeX className={compact ? "h-4 w-4" : "h-5 w-5"} />
        )}
      </ControlButton>

      <ControlButton label="End call" danger onClick={onEnd} compact={compact}>
        <PhoneOff className={compact ? "h-4 w-4" : "h-5 w-5"} />
      </ControlButton>
    </div>
  );
}
