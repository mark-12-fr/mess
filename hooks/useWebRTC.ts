"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { IcePayload } from "@/types/ws";

type WebRTCHandlers = {
  onIceCandidate: (candidate: IcePayload) => void;
  onConnectionStateChange: (state: RTCPeerConnectionState) => void;
  onIceConnectionStateChange?: (state: RTCIceConnectionState) => void;
};

function iceServers(): RTCIceServer[] {
  const servers: RTCIceServer[] = [];
  const stun = process.env.NEXT_PUBLIC_STUN_URL;
  if (stun) servers.push({ urls: stun });
  else servers.push({ urls: "stun:stun.l.google.com:19302" });

  const turn = process.env.NEXT_PUBLIC_TURN_URL;
  if (turn) {
    servers.push({
      urls: turn,
      username: process.env.NEXT_PUBLIC_TURN_USERNAME,
      credential: process.env.NEXT_PUBLIC_TURN_PASSWORD,
    });
  }
  return servers;
}

export function useWebRTC(handlers: WebRTCHandlers) {
  const peerRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const pendingCandidates = useRef<RTCIceCandidateInit[]>([]);
  const handlersRef = useRef(handlers);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);

  useEffect(() => {
    handlersRef.current = handlers;
  }, [handlers]);

  const close = useCallback(() => {
    const peer = peerRef.current;
    if (peer) {
      peer.onicecandidate = null;
      peer.ontrack = null;
      peer.onconnectionstatechange = null;
      peer.oniceconnectionstatechange = null;
      peer.close();
    }
    peerRef.current = null;
    pendingCandidates.current = [];
    remoteStreamRef.current = null;
    setRemoteStream(null);
    localStreamRef.current = null;
    setLocalStream(null);
  }, []);

  const setup = useCallback(
    (stream: MediaStream) => {
      const existing = peerRef.current;
      if (existing) {
        existing.onicecandidate = null;
        existing.ontrack = null;
        existing.onconnectionstatechange = null;
        existing.oniceconnectionstatechange = null;
        existing.close();
      }

      const peer = new RTCPeerConnection({
        iceServers: iceServers(),
        iceCandidatePoolSize: 4,
      });

      stream.getTracks().forEach((track) => {
        peer.addTrack(track, stream);
      });

      peer.onicecandidate = (event) => {
        if (!event.candidate) return;
        handlersRef.current.onIceCandidate({
          candidate: event.candidate.candidate,
          sdpMid: event.candidate.sdpMid,
          sdpMLineIndex: event.candidate.sdpMLineIndex,
          usernameFragment: event.candidate.usernameFragment,
        });
      };

      peer.ontrack = (event) => {
        const streamFromEvent = event.streams[0];
        if (streamFromEvent) {
          remoteStreamRef.current = streamFromEvent;
          setRemoteStream(streamFromEvent);
          return;
        }
        if (!remoteStreamRef.current) {
          remoteStreamRef.current = new MediaStream();
        }
        remoteStreamRef.current.addTrack(event.track);
        setRemoteStream(new MediaStream(remoteStreamRef.current.getTracks()));
      };

      peer.onconnectionstatechange = () => {
        handlersRef.current.onConnectionStateChange(peer.connectionState);
      };
      peer.oniceconnectionstatechange = () => {
        handlersRef.current.onIceConnectionStateChange?.(
          peer.iceConnectionState,
        );
      };

      peerRef.current = peer;
      localStreamRef.current = stream;
      setLocalStream(stream);
      return peer;
    },
    [],
  );

  const flushCandidates = useCallback(async () => {
    const peer = peerRef.current;
    if (!peer || !peer.remoteDescription) return;
    const queued = [...pendingCandidates.current];
    pendingCandidates.current = [];
    for (const candidate of queued) {
      try {
        await peer.addIceCandidate(candidate);
      } catch {
        // A candidate can be dropped after an ICE restart; the next
        // connectivity check will replace it.
      }
    }
  }, []);

  const createOffer = useCallback(async (iceRestart = false) => {
    const peer = peerRef.current;
    if (!peer) throw new Error("Peer connection is not ready");
    const offer = await peer.createOffer(
      iceRestart ? { iceRestart: true } : undefined,
    );
    await peer.setLocalDescription(offer);
    return offer.sdp ?? "";
  }, []);

  const acceptOffer = useCallback(
    async (sdp: string) => {
      const peer = peerRef.current;
      if (!peer) throw new Error("Peer connection is not ready");
      await peer.setRemoteDescription({ type: "offer", sdp });
      await flushCandidates();
      const answer = await peer.createAnswer();
      await peer.setLocalDescription(answer);
      return answer.sdp ?? "";
    },
    [flushCandidates],
  );

  const acceptAnswer = useCallback(
    async (sdp: string) => {
      const peer = peerRef.current;
      if (!peer) throw new Error("Peer connection is not ready");
      await peer.setRemoteDescription({ type: "answer", sdp });
      await flushCandidates();
    },
    [flushCandidates],
  );

  const addIceCandidate = useCallback(async (candidate: IcePayload) => {
    const peer = peerRef.current;
    if (!peer) return;
    const init: RTCIceCandidateInit = {
      candidate: candidate.candidate,
      sdpMid: candidate.sdpMid,
      sdpMLineIndex: candidate.sdpMLineIndex,
      usernameFragment: candidate.usernameFragment,
    };
    if (!peer.remoteDescription) {
      pendingCandidates.current.push(init);
      return;
    }
    try {
      await peer.addIceCandidate(init);
    } catch {
      // Ignore candidates that arrive for a stale ICE generation.
    }
  }, []);

  const restartIce = useCallback(async () => {
    const peer = peerRef.current;
    if (!peer) return null;
    peer.restartIce();
    const offer = await peer.createOffer({ iceRestart: true });
    await peer.setLocalDescription(offer);
    return offer.sdp ?? null;
  }, []);

  useEffect(() => {
    return () => {
      const peer = peerRef.current;
      if (peer) {
        peer.onicecandidate = null;
        peer.ontrack = null;
        peer.onconnectionstatechange = null;
        peer.oniceconnectionstatechange = null;
        peer.close();
      }
      peerRef.current = null;
    };
  }, []);

  return {
    localStream,
    remoteStream,
    setup,
    createOffer,
    acceptOffer,
    acceptAnswer,
    addIceCandidate,
    restartIce,
    close,
  };
}
