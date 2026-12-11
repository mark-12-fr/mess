"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useSocket } from "@/contexts/SocketContext";
import { toast } from "@/store/useAppStore";
import type {
  Conversation,
  Message,
  PublicUser,
} from "@/types";

type RawConversation = Conversation & { messages?: Message[] };

export function useChat(conversationId: string) {
  const { user } = useAuth();
  const { send: socketSend, subscribe, connected } = useSocket();
  const [conversation, setConversation] = useState<RawConversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [typingNames, setTypingNames] = useState<string[]>([]);
  const messagesRef = useRef<Message[]>([]);
  const lastReadRef = useRef<string | null>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingSentAtRef = useRef(0);
  const typingPeersRef = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const wasConnected = useRef(connected);
  const readInFlight = useRef(false);

  messagesRef.current = messages;

  const refresh = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const response = await fetch(`/api/conversations/${conversationId}`, {
          cache: "no-store",
        });
        if (!response.ok) {
          const data = (await response.json().catch(() => null)) as {
            error?: string;
          } | null;
          throw new Error(data?.error ?? "Could not load this conversation");
        }
        const data = (await response.json()) as {
          conversation: RawConversation;
        };
        setConversation(data.conversation);
        setMessages(data.conversation.messages ?? []);
        setError(null);
      } catch (loadError) {
        setError(
          loadError instanceof Error ? loadError.message : "Could not load chat",
        );
      } finally {
        setLoading(false);
      }
    },
    [conversationId],
  );

  const markLatestRead = useCallback(async () => {
    if (!user || readInFlight.current) return;
    if (document.visibilityState !== "visible") return;
    const latestPeerMessage = [...messagesRef.current]
      .reverse()
      .find(
        (message) =>
          message.senderId !== user.id && !message.pending && !message.failed,
      );
    if (!latestPeerMessage) return;
    if (lastReadRef.current === latestPeerMessage.id) return;
    lastReadRef.current = latestPeerMessage.id;
    readInFlight.current = true;
    try {
      await fetch(`/api/conversations/${conversationId}/read`, {
        method: "PATCH",
      });
      socketSend({ type: "message:read", conversationId });
      window.dispatchEvent(new Event("mess:conversations-updated"));
    } catch {
      lastReadRef.current = null;
    } finally {
      readInFlight.current = false;
    }
  }, [conversationId, socketSend, user]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (!loading && messages.length > 0) void markLatestRead();
  }, [messages, loading, markLatestRead]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") void markLatestRead();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [markLatestRead]);

  useEffect(() => {
    const unsubscribe = subscribe((event) => {
      if (event.type === "message:new" && event.conversationId === conversationId) {
        setMessages((current) => {
          if (current.some((message) => message.id === event.message.id)) {
            return current;
          }
          const withoutTemp = current.filter(
            (message) =>
              !message.pending || message.body !== event.message.body,
          );
          return [...withoutTemp, { ...event.message }];
        });
        window.dispatchEvent(new Event("mess:conversations-updated"));
        if (document.visibilityState !== "visible") {
          toast.info(
            "New message",
            event.message.body.length > 80
              ? `${event.message.body.slice(0, 80)}…`
              : event.message.body,
          );
        } else {
          void markLatestRead();
        }
      }

      if (
        event.type === "typing" &&
        event.conversationId === conversationId &&
        event.userId !== user?.id
      ) {
        const timers = typingPeersRef.current;
        const existing = timers.get(event.userId);
        if (existing) clearTimeout(existing);
        if (event.typing) {
          setTypingNames((current) =>
            current.includes(event.name) ? current : [...current, event.name],
          );
          timers.set(
            event.userId,
            setTimeout(() => {
              setTypingNames((current) =>
                current.filter((name) => name !== event.name),
              );
              timers.delete(event.userId);
            }, 3600),
          );
        } else {
          setTypingNames((current) =>
            current.filter((name) => name !== event.name),
          );
          timers.delete(event.userId);
        }
      }

      if (
        event.type === "message:read" &&
        event.conversationId === conversationId &&
        event.readerId !== user?.id
      ) {
        const readAt = event.readAt;
        setMessages((current) =>
          current.map((message) =>
            message.senderId === user?.id && message.status !== "read"
              ? { ...message, status: "read", readAt }
              : message,
          ),
        );
      }
    });

    return () => {
      unsubscribe();
      typingPeersRef.current.forEach((timer) => clearTimeout(timer));
      typingPeersRef.current.clear();
    };
  }, [conversationId, markLatestRead, subscribe, user?.id]);

  useEffect(() => {
    if (connected && !wasConnected.current) {
      void refresh(true);
    }
    wasConnected.current = connected;
  }, [connected, refresh]);

  const send = useCallback(
    async (body: string) => {
      const text = body.trim();
      if (!text || !user) return false;
      const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const optimistic: Message = {
        id: tempId,
        conversationId,
        senderId: user.id,
        body: text,
        status: "sent",
        createdAt: new Date().toISOString(),
        pending: true,
      };
      setMessages((current) => [...current, optimistic]);

      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      socketSend({ type: "typing", conversationId, typing: false });

      try {
        const response = await fetch("/api/messages", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ conversationId, body: text }),
        });
        if (!response.ok) {
          const data = (await response.json().catch(() => null)) as {
            error?: string;
          } | null;
          throw new Error(data?.error ?? "Message could not be sent");
        }
        const data = (await response.json()) as { message: Message };
        const message = { ...data.message, pending: false, failed: false };
        setMessages((current) =>
          current.map((item) => (item.id === tempId ? message : item)),
        );
        socketSend({
          type: "message:new",
          conversationId,
          messageId: message.id,
        });
        window.dispatchEvent(new Event("mess:conversations-updated"));
        return true;
      } catch (sendError) {
        setMessages((current) =>
          current.map((item) =>
            item.id === tempId
              ? { ...item, pending: false, failed: true }
              : item,
          ),
        );
        toast.error(
          "Message not sent",
          sendError instanceof Error ? sendError.message : undefined,
        );
        return false;
      }
    },
    [conversationId, socketSend, user],
  );

  const notifyTyping = useCallback(() => {
    const now = Date.now();
    if (now - typingSentAtRef.current > 1800) {
      socketSend({ type: "typing", conversationId, typing: true });
      typingSentAtRef.current = now;
    }
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      socketSend({ type: "typing", conversationId, typing: false });
      typingSentAtRef.current = 0;
    }, 2600);
  }, [conversationId, socketSend]);

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      socketSend({ type: "typing", conversationId, typing: false });
    };
  }, [conversationId, socketSend]);

  const peer = useMemo<PublicUser | null>(() => {
    if (!conversation || !user) return null;
    return (
      conversation.members.find((member) => member.user.id !== user.id)?.user ??
      null
    );
  }, [conversation, user]);

  return {
    conversation,
    peer,
    messages,
    loading,
    error,
    typingNames,
    refresh,
    send,
    notifyTyping,
  };
}
