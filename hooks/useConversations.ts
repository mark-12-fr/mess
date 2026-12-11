"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useSocket } from "@/contexts/SocketContext";
import type { ConversationSummary, Message, PublicUser } from "@/types";

type RawConversation = {
  id: string;
  updatedAt: string;
  members: Array<{ id: string; user: PublicUser; lastReadAt?: string | null }>;
  messages: Message[];
  _count?: { messages: number };
};

export function useConversations() {
  const { user } = useAuth();
  const { subscribe, connected } = useSocket();
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wasConnected = useRef(connected);

  const refresh = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const response = await fetch("/api/conversations", {
          cache: "no-store",
        });
        if (!response.ok) throw new Error("Could not load conversations");
        const data = (await response.json()) as {
          conversations: RawConversation[];
        };
        const mapped: ConversationSummary[] = data.conversations
          .map((conversation): ConversationSummary | null => {
            const peer = conversation.members.find(
              (member) => member.user.id !== user?.id,
            )?.user;
            if (!peer) return null;
            const lastMessage: Message | null = conversation.messages[0] ?? null;
            return {
              id: conversation.id,
              updatedAt: conversation.updatedAt,
              peer,
              lastMessage,
              unreadCount: conversation._count?.messages ?? 0,
            };
          })
          .filter((item): item is ConversationSummary => item !== null);
        setConversations(mapped);
        setError(null);
      } catch (loadError) {
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Could not load conversations",
        );
      } finally {
        setLoading(false);
      }
    },
    [user?.id],
  );

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const scheduleRefresh = useCallback(() => {
    if (refreshTimer.current) clearTimeout(refreshTimer.current);
    refreshTimer.current = setTimeout(() => {
      void refresh(true);
    }, 250);
  }, [refresh]);

  useEffect(() => {
    const unsubscribe = subscribe((event) => {
      if (event.type === "message:new" || event.type === "message:read") {
        scheduleRefresh();
      }
    });
    const onUpdated = () => scheduleRefresh();
    window.addEventListener("mess:conversations-updated", onUpdated);
    return () => {
      unsubscribe();
      window.removeEventListener("mess:conversations-updated", onUpdated);
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
    };
  }, [subscribe, scheduleRefresh]);

  useEffect(() => {
    if (connected && !wasConnected.current) {
      void refresh(true);
    }
    wasConnected.current = connected;
  }, [connected, refresh]);

  return { conversations, loading, error, refresh };
}
