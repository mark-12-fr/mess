"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAuth } from "@/hooks/useAuth";
import { useSocket } from "@/contexts/SocketContext";
import { useWebRTC } from "@/hooks/useWebRTC";
import { playCallEndedTone, startRingtone, stopRingtone } from "@/lib/ringtone";
import { toast } from "@/store/useAppStore";
import type { CallKind, CallStatus, PublicUser } from "@/types";
import type { ServerEvent } from "@/types/ws";

export type CallPhase =
  | "outgoing"
  | "incoming"
  | "connecting"
  | "active"
  | "ended";

export type CallEndReason =
  | "ended"
  | "declined"
  | "missed"
  | "busy"
  | "unavailable"
  | "cancelled"
  | "failed"
  | "no-answer";

export type CallSession = {
  callId: string;
  kind: CallKind;
  peer: PublicUser;
  direction: "outgoing" | "incoming";
  phase: CallPhase;
  startedAt: number;
  connectedAt: number | null;
  endedAt: number | null;
  endReason?: CallEndReason;
};

type CallContextValue = {
  session: CallSession | null;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  micMuted: boolean;
  cameraOff: boolean;
  speakerOn: boolean;
  connectionState: RTCPeerConnectionState | "new";
  error: string | null;
  startCall: (peer: PublicUser, kind: CallKind) => Promise<void>;
  acceptCall: () => Promise<void>;
  declineCall: () => void;
  endCall: () => void;
  dismissCall: () => void;
  toggleMic: () => void;
  toggleCamera: () => void;
  toggleSpeaker: () => void;
};

const CallContext = createContext<CallContextValue | null>(null);

async function acquireMedia(kind: CallKind): Promise<{
  stream: MediaStream;
  cameraFallback: boolean;
}> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error("Calls are not supported in this browser");
  }
  const audioConstraints: MediaTrackConstraints = {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
  };
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: audioConstraints,
      video:
        kind === "video"
          ? {
              width: { ideal: 1280 },
              height: { ideal: 720 },
              frameRate: { ideal: 30, max: 30 },
              facingMode: "user",
            }
          : false,
    });
    return { stream, cameraFallback: false };
  } catch (error) {
    if (kind !== "video") throw error;
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: audioConstraints,
      video: false,
    });
    return { stream, cameraFallback: true };
  }
}

function mediaErrorMessage(error: unknown): string {
  if (error instanceof DOMException) {
    if (error.name === "NotAllowedError")
      return "Allow microphone and camera access to make calls";
    if (error.name === "NotFoundError")
      return "No microphone or camera was found";
    if (error.name === "NotReadableError")
      return "Your camera or microphone is already in use";
  }
  return error instanceof Error ? error.message : "Could not access your devices";
}

async function patchCall(callId: string, status: CallStatus) {
  try {
    await fetch(`/api/calls/${callId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    window.dispatchEvent(new Event("mess:calls-updated"));
  } catch {
    // The call log is best-effort; the UI is already updated locally.
  }
}

export function CallProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { send, subscribe } = useSocket();
  const [session, setSession] = useState<CallSession | null>(null);
  const [micMuted, setMicMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [speakerOn, setSpeakerOn] = useState(true);
  const [connectionState, setConnectionState] = useState<
    RTCPeerConnectionState | "new"
  >("new");
  const [error, setError] = useState<string | null>(null);

  const sessionRef = useRef<CallSession | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const isCallerRef = useRef(false);
  const ringTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const connectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const restartAttemptsRef = useRef(0);
  const endingRef = useRef(false);
  const eventHandlerRef = useRef<(event: ServerEvent) => void>(() => undefined);

  function writeSession(next: CallSession | null) {
    sessionRef.current = next;
    setSession(next);
  }

  function clearTimer(ref: React.RefObject<ReturnType<typeof setTimeout> | null>) {
    if (ref.current) {
      clearTimeout(ref.current);
      ref.current = null;
    }
  }

  function clearAllTimers() {
    clearTimer(ringTimerRef);
    clearTimer(connectTimerRef);
    clearTimer(reconnectTimerRef);
  }

  function teardownMedia() {
    stopRingtone();
    clearAllTimers();
    mediaStreamRef.current?.getTracks().forEach((track) => {
      track.stop();
    });
    mediaStreamRef.current = null;
    webRTC.close();
    setMicMuted(false);
    setCameraOff(false);
    setConnectionState("new");
  }

  function finishSession(
    reason: CallEndReason,
    options?: { silent?: boolean; errorMessage?: string | null; status?: CallStatus },
  ) {
    const current = sessionRef.current;
    if (!current || current.phase === "ended") return;
    const ended: CallSession = {
      ...current,
      phase: "ended",
      endReason: reason,
      endedAt: Date.now(),
    };
    writeSession(ended);
    teardownMedia();
    setError(options?.errorMessage ?? null);
    if (!options?.silent) playCallEndedTone();
    if (options?.status) void patchCall(current.callId, options.status);
    window.dispatchEvent(new Event("mess:calls-updated"));
  }

  function sendCallEvent(
    event:
      | { type: "call:accept" }
      | { type: "call:decline" }
      | { type: "call:busy" }
      | { type: "call:cancel" }
      | { type: "call:end" }
      | { type: "call:offer"; sdp: string }
      | { type: "call:answer"; sdp: string },
    current: CallSession,
  ) {
    if (event.type === "call:offer" || event.type === "call:answer") {
      send({
        type: event.type,
        callId: current.callId,
        targetId: current.peer.id,
        sdp: event.sdp,
      });
      return;
    }
    send({
      type: event.type,
      callId: current.callId,
      targetId: current.peer.id,
    });
  }

  function handleConnectionState(state: RTCPeerConnectionState) {
    setConnectionState(state);
    const current = sessionRef.current;
    if (!current || current.phase === "ended") return;

    if (state === "connected") {
      clearTimer(reconnectTimerRef);
      restartAttemptsRef.current = 0;
      setError(null);
      stopRingtone();
      if (current.phase !== "active") {
        const active: CallSession = {
          ...current,
          phase: "active",
          connectedAt: current.connectedAt ?? Date.now(),
        };
        writeSession(active);
      }
      return;
    }

    if (state === "disconnected") {
      if (current.phase !== "active") return;
      clearTimer(reconnectTimerRef);
      reconnectTimerRef.current = setTimeout(() => {
        void attemptReconnect();
      }, 3500);
      return;
    }

    if (state === "failed") {
      void attemptReconnect();
    }
  }

  async function attemptReconnect() {
    const current = sessionRef.current;
    if (!current || current.phase === "ended") return;
    if (connectionStateRef.current === "connected") return;

    if (!isCallerRef.current) {
      setError("Connection lost. Waiting for the other person…");
      reconnectTimerRef.current = setTimeout(() => {
        finishSession("failed", {
          status: "ended",
          errorMessage: "The call disconnected",
        });
      }, 12_000);
      return;
    }

    if (restartAttemptsRef.current >= 2) {
      finishSession("failed", {
        status: "ended",
        errorMessage: "Could not reconnect the call",
      });
      toast.error("Call disconnected", "The network connection could not recover");
      return;
    }

    restartAttemptsRef.current += 1;
    setError("Connection lost. Reconnecting…");
    try {
      const sdp = await webRTC.restartIce();
      if (!sdp) throw new Error("No ICE restart offer");
      sendCallEvent({ type: "call:offer", sdp }, current);
      setConnectionState("connecting");
    } catch {
      finishSession("failed", {
        status: "ended",
        errorMessage: "Could not reconnect the call",
      });
    }
  }

  const connectionStateRef = useRef<RTCPeerConnectionState | "new">("new");
  connectionStateRef.current = connectionState;

  const webRTC = useWebRTC({
    onIceCandidate: (candidate) => {
      const current = sessionRef.current;
      if (!current || current.phase === "ended") return;
      send({
        type: "call:ice",
        callId: current.callId,
        targetId: current.peer.id,
        candidate,
      });
    },
    onConnectionStateChange: handleConnectionState,
    onIceConnectionStateChange: () => undefined,
  });

  const finishSessionRef = useRef(finishSession);
  finishSessionRef.current = finishSession;

  async function startCall(peer: PublicUser, kind: CallKind) {
    if (!user) return;
    if (sessionRef.current) {
      toast.info("You're already in a call");
      return;
    }
    endingRef.current = false;
    setError(null);
    setSpeakerOn(true);
    setMicMuted(false);

    let media: { stream: MediaStream; cameraFallback: boolean };
    try {
      media = await acquireMedia(kind);
    } catch (mediaError) {
      toast.error("Call couldn't start", mediaErrorMessage(mediaError));
      return;
    }

    let callId: string;
    try {
      const response = await fetch("/api/calls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ receiverId: peer.id, type: kind }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(data?.error ?? "Could not place the call");
      }
      const data = (await response.json()) as { call: { id: string } };
      callId = data.call.id;
    } catch (callError) {
      media.stream.getTracks().forEach((track) => track.stop());
      toast.error(
        "Call couldn't start",
        callError instanceof Error ? callError.message : "Try again",
      );
      return;
    }

    const nextSession: CallSession = {
      callId,
      kind,
      peer,
      direction: "outgoing",
      phase: "outgoing",
      startedAt: Date.now(),
      connectedAt: null,
      endedAt: null,
    };
    isCallerRef.current = true;
    mediaStreamRef.current = media.stream;
    writeSession(nextSession);
    setCameraOff(media.cameraFallback);
    if (media.cameraFallback) {
      toast.info("Camera unavailable", "Joining with audio only");
    }

    const invited = send({
      type: "call:invite",
      callId,
      targetId: peer.id,
      kind,
      caller: {
        id: user.id,
        name: user.name,
        username: user.username,
        avatarUrl: user.avatarUrl ?? null,
      },
    });
    if (!invited) {
      media.stream.getTracks().forEach((track) => track.stop());
      writeSession(null);
      void patchCall(callId, "cancelled");
      toast.error("You're offline", "Reconnect before starting a call");
      return;
    }

    webRTC.setup(media.stream);
    startRingtone("outgoing");
    ringTimerRef.current = setTimeout(() => {
      const current = sessionRef.current;
      if (!current || current.phase !== "outgoing") return;
      sendCallEvent({ type: "call:end" }, current);
      finishSession("no-answer", {
        status: "missed",
        errorMessage: `${current.peer.name} didn't answer`,
      });
    }, 45_000);

    setConnectionState("new");
  }

  async function acceptCall() {
    const current = sessionRef.current;
    if (!current || current.phase !== "incoming") return;
    stopRingtone();
    clearTimer(ringTimerRef);
    setError(null);
    setConnectionState("new");

    let media: { stream: MediaStream; cameraFallback: boolean };
    try {
      media = await acquireMedia(current.kind);
    } catch (mediaError) {
      sendCallEvent({ type: "call:decline" }, current);
      void patchCall(current.callId, "declined");
      finishSession("declined", {
        silent: true,
        errorMessage: mediaErrorMessage(mediaError),
      });
      return;
    }

    const connecting: CallSession = { ...current, phase: "connecting" };
    mediaStreamRef.current = media.stream;
    writeSession(connecting);
    setCameraOff(media.cameraFallback);
    isCallerRef.current = false;
    webRTC.setup(media.stream);
    sendCallEvent({ type: "call:accept" }, connecting);
    void patchCall(connecting.callId, "answered");

    connectTimerRef.current = setTimeout(() => {
      const active = sessionRef.current;
      if (!active || active.phase === "ended" || active.phase === "active") {
        return;
      }
      sendCallEvent({ type: "call:end" }, active);
      finishSession("failed", {
        status: "ended",
        errorMessage: "Could not establish the call",
      });
    }, 20_000);
  }

  function declineCall() {
    const current = sessionRef.current;
    if (!current) return;
    if (current.phase === "incoming") {
      sendCallEvent({ type: "call:decline" }, current);
      finishSession("declined", {
        silent: true,
        status: "declined",
        errorMessage: "You declined the call",
      });
    } else if (current.phase === "outgoing") {
      sendCallEvent({ type: "call:cancel" }, current);
      finishSession("cancelled", {
        silent: true,
        status: "cancelled",
        errorMessage: "Call cancelled",
      });
    }
  }

  function endCall() {
    const current = sessionRef.current;
    if (!current || current.phase === "ended" || endingRef.current) return;
    endingRef.current = true;
    if (current.phase === "outgoing") {
      sendCallEvent({ type: "call:cancel" }, current);
      finishSession("cancelled", {
        status: "cancelled",
        errorMessage: "Call cancelled",
      });
    } else {
      sendCallEvent({ type: "call:end" }, current);
      finishSession("ended", { status: "ended" });
    }
    endingRef.current = false;
  }

  function dismissCall() {
    if (sessionRef.current?.phase !== "ended") return;
    writeSession(null);
    setError(null);
    setConnectionState("new");
    setSpeakerOn(true);
  }

  function toggleMic() {
    const next = !micMuted;
    mediaStreamRef.current?.getAudioTracks().forEach((track) => {
      track.enabled = !next;
    });
    setMicMuted(next);
  }

  function toggleCamera() {
    const current = sessionRef.current;
    if (!current || current.kind !== "video") return;
    const tracks = mediaStreamRef.current?.getVideoTracks() ?? [];
    if (tracks.length === 0) {
      toast.info("No camera available");
      return;
    }
    const next = !cameraOff;
    tracks.forEach((track) => {
      track.enabled = !next;
    });
    setCameraOff(next);
  }

  function toggleSpeaker() {
    setSpeakerOn((value) => !value);
  }

  eventHandlerRef.current = (event) => {
    const current = sessionRef.current;
    switch (event.type) {
      case "call:invite": {
        if (!user) return;
        if (current && current.phase !== "ended") {
          send({
            type: "call:busy",
            callId: event.callId,
            targetId: event.caller.id,
          });
          return;
        }
        if (current?.phase === "ended") dismissCall();
        endingRef.current = false;
        isCallerRef.current = false;
        setError(null);
        setSpeakerOn(true);
        setMicMuted(false);
        setCameraOff(false);
        setConnectionState("new");
        const incoming: CallSession = {
          callId: event.callId,
          kind: event.kind,
          peer: {
            id: event.caller.id,
            name: event.caller.name,
            username: event.caller.username,
            avatarUrl: event.caller.avatarUrl,
            status: "online",
          },
          direction: "incoming",
          phase: "incoming",
          startedAt: Date.now(),
          connectedAt: null,
          endedAt: null,
        };
        writeSession(incoming);
        startRingtone("incoming");
        clearTimer(ringTimerRef);
        ringTimerRef.current = setTimeout(() => {
          const waiting = sessionRef.current;
          if (!waiting || waiting.phase !== "incoming") return;
          finishSessionRef.current("missed", {
            silent: true,
            errorMessage: "Missed call",
          });
        }, 45_000);
        return;
      }
      case "call:accept": {
        if (
          !current ||
          current.direction !== "outgoing" ||
          current.phase === "ended"
        ) {
          return;
        }
        clearTimer(ringTimerRef);
        stopRingtone();
        const next: CallSession = { ...current, phase: "connecting" };
        writeSession(next);
        void (async () => {
          try {
            const sdp = await webRTC.createOffer();
            sendCallEvent({ type: "call:offer", sdp }, next);
            connectTimerRef.current = setTimeout(() => {
              const active = sessionRef.current;
              if (
                !active ||
                active.phase === "ended" ||
                active.phase === "active"
              ) {
                return;
              }
              sendCallEvent({ type: "call:end" }, active);
              finishSessionRef.current("failed", {
                status: "ended",
                errorMessage: "Could not establish the call",
              });
            }, 20_000);
          } catch {
            sendCallEvent({ type: "call:end" }, next);
            finishSessionRef.current("failed", {
              status: "ended",
              errorMessage: "Could not establish the call",
            });
          }
        })();
        return;
      }
      case "call:offer": {
        if (!current || current.phase === "ended") return;
        void (async () => {
          try {
            const sdp = await webRTC.acceptOffer(event.sdp);
            send({
              type: "call:answer",
              callId: current.callId,
              targetId: event.from,
              sdp,
            });
          } catch {
            finishSessionRef.current("failed", {
              status: "ended",
              errorMessage: "Could not connect the call",
            });
          }
        })();
        return;
      }
      case "call:answer": {
        if (!current || current.phase === "ended") return;
        void webRTC.acceptAnswer(event.sdp).catch(() => {
          finishSessionRef.current("failed", {
            status: "ended",
            errorMessage: "Could not connect the call",
          });
        });
        return;
      }
      case "call:ice": {
        if (!current || current.phase === "ended") return;
        void webRTC.addIceCandidate(event.candidate);
        return;
      }
      case "call:decline": {
        if (!current) return;
        toast.info("Call declined", `${current.peer.name} declined the call`);
        finishSession("declined", {
          status: "declined",
          errorMessage: "Call declined",
        });
        return;
      }
      case "call:busy": {
        if (!current) return;
        finishSession("busy", {
          status: "missed",
          errorMessage: `${current.peer.name} is on another call`,
        });
        toast.info("Line busy", `${current.peer.name} is on another call`);
        return;
      }
      case "call:cancel": {
        if (!current) return;
        finishSession("cancelled", {
          silent: true,
          errorMessage: "Call cancelled",
        });
        return;
      }
      case "call:end": {
        if (!current) return;
        finishSession("ended", { silent: true });
        return;
      }
      case "call:unavailable": {
        if (!current) return;
        const busy = event.reason === "busy";
        finishSession(busy ? "busy" : "unavailable", {
          status: "missed",
          errorMessage: busy
            ? `${current.peer.name} is on another call`
            : `${current.peer.name} is unavailable right now`,
        });
        toast.error(
          busy ? "Line busy" : "Person unavailable",
          busy
            ? `${current.peer.name} is on another call`
            : `${current.peer.name} isn't online`,
        );
        return;
      }
      default:
        return;
    }
  };

  useEffect(() => {
    return subscribe((event) => {
      eventHandlerRef.current(event);
    });
  }, [subscribe]);

  useEffect(() => {
    if (!session || session.phase !== "ended") return;
    const timer = setTimeout(() => {
      writeSession(null);
      setError(null);
      setConnectionState("new");
      setSpeakerOn(true);
    }, 5200);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.phase, session?.callId]);

  useEffect(() => {
    return () => {
      stopRingtone();
      clearAllTimers();
      mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value = useMemo<CallContextValue>(
    () => ({
      session,
      localStream: webRTC.localStream,
      remoteStream: webRTC.remoteStream,
      micMuted,
      cameraOff,
      speakerOn,
      connectionState,
      error,
      startCall,
      acceptCall,
      declineCall,
      endCall,
      dismissCall,
      toggleMic,
      toggleCamera,
      toggleSpeaker,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      session,
      webRTC.localStream,
      webRTC.remoteStream,
      micMuted,
      cameraOff,
      speakerOn,
      connectionState,
      error,
    ],
  );

  return <CallContext.Provider value={value}>{children}</CallContext.Provider>;
}

export function useCalls() {
  const context = useContext(CallContext);
  if (!context) throw new Error("useCalls must be used within CallProvider");
  return context;
}

export function useCallDuration(session: CallSession | null): number {
  const [duration, setDuration] = useState(0);
  useEffect(() => {
    if (!session) {
      setDuration(0);
      return;
    }
    const start = session.connectedAt;
    if (!start) {
      setDuration(0);
      return;
    }
    const update = () => {
      const end = session.endedAt ?? Date.now();
      setDuration(Math.max(0, Math.floor((end - start) / 1000)));
    };
    update();
    if (session.phase === "ended") return;
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [session]);
  return duration;
}
