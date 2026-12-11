import type { CallKind, PresenceStatus } from "./index";

export type CallPayloadKind = CallKind;

export type IcePayload = {
  candidate: string;
  sdpMid: string | null;
  sdpMLineIndex: number | null;
  usernameFragment: string | null;
};

export type CallPeerPayload = {
  id: string;
  name: string;
  username: string;
  avatarUrl: string | null;
};

/** Events sent from the browser to the signaling server. */
export type ClientEvent =
  | { type: "ping" }
  | { type: "presence:set"; status: Extract<PresenceStatus, "online" | "away"> }
  | { type: "typing"; conversationId: string; typing: boolean }
  | { type: "message:new"; conversationId: string; messageId: string }
  | { type: "message:read"; conversationId: string }
  | {
      type: "call:invite";
      callId: string;
      targetId: string;
      kind: CallKind;
      caller: CallPeerPayload;
    }
  | { type: "call:accept"; callId: string; targetId: string }
  | { type: "call:decline"; callId: string; targetId: string }
  | { type: "call:busy"; callId: string; targetId: string }
  | { type: "call:cancel"; callId: string; targetId: string }
  | { type: "call:end"; callId: string; targetId: string }
  | { type: "call:offer"; callId: string; targetId: string; sdp: string }
  | { type: "call:answer"; callId: string; targetId: string; sdp: string }
  | { type: "call:ice"; callId: string; targetId: string; candidate: IcePayload };

/** Events emitted by the signaling server. */
export type ServerEvent =
  | { type: "pong" }
  | { type: "presence:snapshot"; userIds: string[] }
  | { type: "presence"; userId: string; status: PresenceStatus }
  | {
      type: "typing";
      conversationId: string;
      userId: string;
      name: string;
      typing: boolean;
    }
  | {
      type: "message:new";
      conversationId: string;
      messageId: string;
      senderId: string;
      message: {
        id: string;
        conversationId: string;
        senderId: string;
        body: string;
        status: "sent" | "delivered" | "read";
        readAt: string | null;
        createdAt: string;
      };
    }
  | {
      type: "message:read";
      conversationId: string;
      readerId: string;
      readAt: string;
    }
  | {
      type: "call:invite";
      callId: string;
      kind: CallKind;
      caller: CallPeerPayload;
    }
  | { type: "call:accept"; callId: string; from: string }
  | { type: "call:decline"; callId: string; from: string }
  | { type: "call:busy"; callId: string; from: string }
  | { type: "call:cancel"; callId: string; from: string }
  | { type: "call:end"; callId: string; from: string }
  | { type: "call:offer"; callId: string; from: string; sdp: string }
  | { type: "call:answer"; callId: string; from: string; sdp: string }
  | { type: "call:ice"; callId: string; from: string; candidate: IcePayload }
  | { type: "call:unavailable"; callId: string; reason: "offline" | "busy" }
  | { type: "error"; message: string };

export function isClientEvent(value: unknown): value is ClientEvent {
  if (!value || typeof value !== "object") return false;
  const type = (value as { type?: unknown }).type;
  return typeof type === "string";
}
