import "./env";

import { createServer } from "node:http";
import { WebSocketServer, WebSocket, type RawData } from "ws";
import { prisma } from "../lib/prisma";
import { verifySocketToken } from "../lib/ws-token";
import { decryptText } from "../lib/crypto";
import type { ClientEvent, ServerEvent } from "../types/ws";
import type { CallKind } from "../types";

const port = Number(process.env.WS_PORT ?? process.env.PORT ?? 3001);

type AuthedSocket = WebSocket & {
  userId?: string;
  userName?: string;
  username?: string;
  isAlive?: boolean;
};

const clients = new Map<string, Set<AuthedSocket>>();
const callParties = new Map<
  string,
  { callerId: string; receiverId: string }
>();
const activeCalls = new Map<string, string>();

const httpServer = createServer((request, response) => {
  if (request.url === "/health") {
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(
      JSON.stringify({
        ok: true,
        onlineUsers: clients.size,
        activeCalls: activeCalls.size,
        uptime: Math.round(process.uptime()),
      }),
    );
    return;
  }
  response.writeHead(200, { "Content-Type": "application/json" });
  response.end(JSON.stringify({ ok: true, service: "mess-signaling" }));
});

const wss = new WebSocketServer({ server: httpServer, maxPayload: 128 * 1024 });

function sendJson(socket: AuthedSocket, event: ServerEvent) {
  if (socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(event));
  }
}

function sendToUser(userId: string, event: ServerEvent) {
  const sockets = clients.get(userId);
  if (!sockets) return false;
  let delivered = false;
  sockets.forEach((socket) => {
    if (socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(event));
      delivered = true;
    }
  });
  return delivered;
}

function broadcast(event: ServerEvent, exceptUserId?: string) {
  const payload = JSON.stringify(event);
  for (const [userId, sockets] of clients) {
    if (userId === exceptUserId) continue;
    sockets.forEach((socket) => {
      if (socket.readyState === WebSocket.OPEN) socket.send(payload);
    });
  }
}

function isOnline(userId: string) {
  const sockets = clients.get(userId);
  return Boolean(sockets && sockets.size > 0);
}

function stringValue(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 && value.length < 512
    ? value
    : null;
}

function sdpValue(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 && value.length < 50_000
    ? value
    : null;
}

function booleanValue(value: unknown): boolean {
  return value === true;
}

async function conversationMemberIds(
  conversationId: string,
): Promise<string[]> {
  const members = await prisma.conversationMember.findMany({
    where: { conversationId },
    select: { userId: true },
  });
  return members.map((member) => member.userId);
}

async function isConversationMember(conversationId: string, userId: string) {
  const member = await prisma.conversationMember.findUnique({
    where: { conversationId_userId: { conversationId, userId } },
    select: { id: true },
  });
  return Boolean(member);
}

async function finishCall(
  callId: string,
  status: "missed" | "declined" | "cancelled" | "ended",
) {
  try {
    const call = await prisma.callLog.findUnique({ where: { id: callId } });
    if (!call) return;
    if (
      status === "ended" &&
      (call.status === "declined" ||
        call.status === "missed" ||
        call.status === "cancelled" ||
        call.status === "ended")
    ) {
      return;
    }
    const endedAt = new Date();
    const answeredAt = call.answeredAt;
    const duration =
      status === "ended" && answeredAt
        ? Math.max(
            0,
            Math.round((endedAt.getTime() - answeredAt.getTime()) / 1000),
          )
        : undefined;
    await prisma.callLog.update({
      where: { id: callId },
      data: {
        status,
        endedAt,
        ...(duration !== undefined ? { duration } : {}),
      },
    });
  } catch {
    // Logging failures must not break signaling.
  }
}

function clearCall(callId: string) {
  callParties.delete(callId);
  for (const [userId, activeCallId] of activeCalls) {
    if (activeCallId === callId) activeCalls.delete(userId);
  }
}

function relayCallEvent(
  event: Extract<
    ClientEvent,
    {
      type:
        | "call:accept"
        | "call:decline"
        | "call:busy"
        | "call:cancel"
        | "call:end";
    }
  >,
  from: string,
) {
  const target = event.targetId;
  const parties = callParties.get(event.callId);
  if (!parties) return;
  if (
    !(
      (parties.callerId === from && parties.receiverId === target) ||
      (parties.receiverId === from && parties.callerId === target)
    )
  ) {
    return;
  }
  sendToUser(target, { ...event, from });
  if (event.type === "call:end") {
    void finishCall(event.callId, "ended");
    clearCall(event.callId);
  } else if (event.type === "call:decline") {
    void finishCall(event.callId, "declined");
    clearCall(event.callId);
  } else if (event.type === "call:cancel") {
    void finishCall(event.callId, "cancelled");
    clearCall(event.callId);
  } else if (event.type === "call:busy") {
    clearCall(event.callId);
  }
}

async function handleEvent(socket: AuthedSocket, event: ClientEvent) {
  const userId = socket.userId;
  if (!userId) return;

  switch (event.type) {
    case "ping": {
      sendJson(socket, { type: "pong" });
      return;
    }
    case "presence:set": {
      if (event.status !== "online" && event.status !== "away") return;
      await prisma.user
        .update({
          where: { id: userId },
          data: { status: event.status, lastSeenAt: new Date() },
        })
        .catch(() => undefined);
      broadcast({ type: "presence", userId, status: event.status }, userId);
      return;
    }
    case "typing": {
      const conversationId = stringValue(event.conversationId);
      if (!conversationId) return;
      if (!(await isConversationMember(conversationId, userId))) return;
      const memberIds = await conversationMemberIds(conversationId);
      const payload: ServerEvent = {
        type: "typing",
        conversationId,
        userId,
        name: socket.userName ?? "Someone",
        typing: booleanValue(event.typing),
      };
      memberIds
        .filter((memberId) => memberId !== userId)
        .forEach((memberId) => sendToUser(memberId, payload));
      return;
    }
    case "message:new": {
      const messageId = stringValue(event.messageId);
      const conversationId = stringValue(event.conversationId);
      if (!messageId || !conversationId) return;
      const message = await prisma.message.findUnique({
        where: { id: messageId },
        select: {
          id: true,
          conversationId: true,
          senderId: true,
          body: true,
          status: true,
          readAt: true,
          createdAt: true,
        },
      });
      if (
        !message ||
        message.conversationId !== conversationId ||
        message.senderId !== userId
      ) {
        return;
      }
      const memberIds = await conversationMemberIds(conversationId);
      const payload: ServerEvent = {
        type: "message:new",
        conversationId,
        messageId,
        senderId: userId,
        message: {
          id: message.id,
          conversationId,
          senderId: userId,
          body: decryptText(message.body),
          status:
            message.status === "read"
              ? "read"
              : message.status === "delivered"
                ? "delivered"
                : "sent",
          readAt: message.readAt ? message.readAt.toISOString() : null,
          createdAt: message.createdAt.toISOString(),
        },
      };
      const onlineRecipients = memberIds.filter(
        (memberId) => memberId !== userId && isOnline(memberId),
      );
      if (onlineRecipients.length > 0) {
        await prisma.message
          .updateMany({
            where: { id: messageId, status: "sent" },
            data: { status: "delivered" },
          })
          .catch(() => undefined);
      }
      memberIds
        .filter((memberId) => memberId !== userId)
        .forEach((memberId) => sendToUser(memberId, payload));
      return;
    }
    case "message:read": {
      const conversationId = stringValue(event.conversationId);
      if (!conversationId) return;
      if (!(await isConversationMember(conversationId, userId))) return;
      const readAt = new Date();
      await prisma.message
        .updateMany({
          where: {
            conversationId,
            senderId: { not: userId },
            status: { not: "read" },
          },
          data: { status: "read", readAt },
        })
        .catch(() => undefined);
      await prisma.conversationMember
        .update({
          where: {
            conversationId_userId: { conversationId, userId },
          },
          data: { lastReadAt: readAt },
        })
        .catch(() => undefined);
      const memberIds = await conversationMemberIds(conversationId);
      const payload: ServerEvent = {
        type: "message:read",
        conversationId,
        readerId: userId,
        readAt: readAt.toISOString(),
      };
      memberIds
        .filter((memberId) => memberId !== userId)
        .forEach((memberId) => sendToUser(memberId, payload));
      return;
    }
    case "call:invite": {
      const callId = stringValue(event.callId);
      const targetId = stringValue(event.targetId);
      const kind: CallKind | null =
        event.kind === "voice" || event.kind === "video" ? event.kind : null;
      if (!callId || !targetId || !kind || targetId === userId) return;

      const call = await prisma.callLog.findUnique({ where: { id: callId } });
      if (
        !call ||
        call.callerId !== userId ||
        call.receiverId !== targetId ||
        call.status !== "ringing"
      ) {
        sendJson(socket, { type: "error", message: "Invalid call" });
        return;
      }

      callParties.set(callId, { callerId: userId, receiverId: targetId });

      const activeTargetCall = activeCalls.get(targetId);
      if (activeTargetCall && activeTargetCall !== callId) {
        void finishCall(callId, "missed");
        clearCall(callId);
        sendJson(socket, {
          type: "call:unavailable",
          callId,
          reason: "busy",
        });
        return;
      }

      if (!isOnline(targetId)) {
        void finishCall(callId, "missed");
        clearCall(callId);
        sendJson(socket, {
          type: "call:unavailable",
          callId,
          reason: "offline",
        });
        return;
      }

      sendToUser(targetId, {
        type: "call:invite",
        callId,
        kind,
        caller: {
          id: userId,
          name: socket.userName ?? "Someone",
          username: socket.username ?? "",
          avatarUrl:
            event.caller && typeof event.caller.avatarUrl === "string"
              ? event.caller.avatarUrl
              : null,
        },
      });
      return;
    }
    case "call:accept": {
      const callId = stringValue(event.callId);
      const targetId = stringValue(event.targetId);
      if (!callId || !targetId) return;
      const parties = callParties.get(callId);
      if (!parties || parties.receiverId !== userId) return;

      await prisma.callLog
        .update({
          where: { id: callId },
          data: { status: "answered", answeredAt: new Date() },
        })
        .catch(() => undefined);

      activeCalls.set(parties.callerId, callId);
      activeCalls.set(parties.receiverId, callId);
      sendToUser(targetId, { type: "call:accept", callId, from: userId });
      return;
    }
    case "call:decline":
    case "call:busy":
    case "call:cancel":
    case "call:end": {
      relayCallEvent(event, userId);
      return;
    }
    case "call:offer":
    case "call:answer": {
      const callId = stringValue(event.callId);
      const targetId = stringValue(event.targetId);
      const sdp = sdpValue(event.sdp);
      if (!callId || !targetId || !sdp) return;
      const parties = callParties.get(callId);
      if (!parties) return;
      const valid =
        (parties.callerId === userId && parties.receiverId === targetId) ||
        (parties.receiverId === userId && parties.callerId === targetId);
      if (!valid) return;
      sendToUser(targetId, {
        type: event.type,
        callId,
        from: userId,
        sdp,
      });
      return;
    }
    case "call:ice": {
      const callId = stringValue(event.callId);
      const targetId = stringValue(event.targetId);
      const candidate = event.candidate;
      if (!callId || !targetId || !candidate) return;
      const parties = callParties.get(callId);
      if (!parties) return;
      const valid =
        (parties.callerId === userId && parties.receiverId === targetId) ||
        (parties.receiverId === userId && parties.callerId === targetId);
      if (!valid) return;
      if (
        typeof candidate.candidate !== "string" ||
        candidate.candidate.length > 4096
      ) {
        return;
      }
      sendToUser(targetId, {
        type: "call:ice",
        callId,
        from: userId,
        candidate: {
          candidate: candidate.candidate,
          sdpMid: candidate.sdpMid ?? null,
          sdpMLineIndex: candidate.sdpMLineIndex ?? null,
          usernameFragment: candidate.usernameFragment ?? null,
        },
      });
      return;
    }
    default:
      return;
  }
}

wss.on("connection", async (rawSocket, request) => {
  const socket = rawSocket as AuthedSocket;

  // Buffer events that arrive while the token is being verified. A browser can
  // send presence:set immediately on open, before authentication completes.
  const earlyMessages: RawData[] = [];
  const bufferMessage = (raw: RawData) => {
    earlyMessages.push(raw);
  };
  socket.on("message", bufferMessage);

  const url = new URL(
    request.url ?? "/",
    `http://${request.headers.host ?? "localhost"}`,
  );
  const token = url.searchParams.get("token");
  const user = token ? await verifySocketToken(token) : null;
  if (!user) {
    socket.off("message", bufferMessage);
    socket.close(1008, "Unauthorized");
    return;
  }

  socket.userId = user.id;
  socket.userName = user.name;
  socket.username = user.username;
  socket.isAlive = true;

  const existing = clients.get(user.id);
  const firstConnection = !existing || existing.size === 0;
  const sockets = existing ?? new Set<AuthedSocket>();
  sockets.add(socket);
  clients.set(user.id, sockets);

  // Attach listeners before any database work so events sent as soon as the
  // browser opens the socket (presence:set, ping, typing) are never dropped.
  socket.on("pong", () => {
    socket.isAlive = true;
  });

  const handleMessage = (raw: RawData) => {
    void (async () => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(raw.toString());
      } catch {
        sendJson(socket, { type: "error", message: "Invalid event" });
        return;
      }
      if (!parsed || typeof parsed !== "object") return;
      const type = (parsed as { type?: unknown }).type;
      if (typeof type !== "string") return;
      try {
        await handleEvent(socket, parsed as ClientEvent);
      } catch {
        sendJson(socket, { type: "error", message: "Could not process event" });
      }
    })();
  };

  socket.off("message", bufferMessage);
  socket.on("message", handleMessage);
  earlyMessages.splice(0).forEach(handleMessage);

  socket.on("close", () => {
    const current = clients.get(user.id);
    current?.delete(socket);
    if (current && current.size > 0) return;

    clients.delete(user.id);
    void prisma.user
      .update({
        where: { id: user.id },
        data: { status: "offline", lastSeenAt: new Date() },
      })
      .catch(() => undefined);
    broadcast({ type: "presence", userId: user.id, status: "offline" });
  });

  socket.on("error", () => {
    socket.terminate();
  });

  await prisma.user
    .update({
      where: { id: user.id },
      data: { status: "online", lastSeenAt: new Date() },
    })
    .catch(() => undefined);

  // The socket may have closed while the database write was in flight.
  if (socket.readyState !== WebSocket.OPEN) {
    await prisma.user
      .update({
        where: { id: user.id },
        data: { status: "offline", lastSeenAt: new Date() },
      })
      .catch(() => undefined);
    return;
  }

  sendJson(socket, {
    type: "presence:snapshot",
    userIds: [...clients.keys()].filter((id) => id !== user.id),
  });

  if (firstConnection) {
    broadcast({ type: "presence", userId: user.id, status: "online" }, user.id);
  }
});

const heartbeat = setInterval(() => {
  wss.clients.forEach((rawSocket) => {
    const socket = rawSocket as AuthedSocket;
    if (socket.isAlive === false) {
      socket.terminate();
      return;
    }
    socket.isAlive = false;
    socket.ping();
  });
}, 30_000);

wss.on("close", () => {
  clearInterval(heartbeat);
});

async function shutdown() {
  clearInterval(heartbeat);
  wss.clients.forEach((socket) => socket.close(1001, "Server shutting down"));
  wss.close();
  httpServer.close();
  await prisma.$disconnect().catch(() => undefined);
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

void prisma.user
  .updateMany({
    where: { status: { in: ["online", "away"] } },
    data: { status: "offline", lastSeenAt: new Date() },
  })
  .catch(() => undefined);

httpServer.listen(port, () => {
  console.log(`[mess] signaling ready on ws://localhost:${port}`);
});
