"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/store/useAppStore";
import type { PresenceStatus } from "@/types";
import type { ClientEvent, ServerEvent } from "@/types/ws";

export type SocketStatus = "connecting" | "open" | "reconnecting" | "closed";

type SocketContextValue = {
  status: SocketStatus;
  connected: boolean;
  presence: Record<string, PresenceStatus>;
  send: (event: ClientEvent) => boolean;
  subscribe: (listener: (event: ServerEvent) => void) => () => void;
};

const SocketContext = createContext<SocketContextValue | null>(null);

function resolveSocketUrl() {
  const configured = process.env.NEXT_PUBLIC_WS_URL;
  if (configured) return configured.replace(/\/$/, "");
  if (typeof window === "undefined") return "";
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.hostname}:3001`;
}

async function fetchToken(): Promise<string | null> {
  try {
    const response = await fetch("/api/auth/ws-token", {
      cache: "no-store",
      credentials: "same-origin",
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { token?: string };
    return data.token ?? null;
  } catch {
    return null;
  }
}

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id;
  const [status, setStatus] = useState<SocketStatus>("connecting");
  const [presence, setPresence] = useState<Record<string, PresenceStatus>>({});
  const socketRef = useRef<WebSocket | null>(null);
  const listenersRef = useRef(new Set<(event: ServerEvent) => void>());
  const lastPongRef = useRef(Date.now());
  const disposedRef = useRef(false);

  useEffect(() => {
    if (!userId) {
      setStatus("closed");
      return;
    }

    disposedRef.current = false;
    let attempt = 0;
    let hasConnected = false;
    let reconnectTimer: number | undefined;
    let heartbeat: number | undefined;
    setStatus("connecting");
    setPresence({});

    const clearTimers = () => {
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      if (heartbeat) window.clearInterval(heartbeat);
      reconnectTimer = undefined;
      heartbeat = undefined;
    };

    const scheduleReconnect = () => {
      if (disposedRef.current) return;
      const base = Math.min(30_000, 800 * 2 ** attempt);
      const jitter = Math.floor(Math.random() * 350);
      attempt += 1;
      setStatus(hasConnected ? "reconnecting" : "connecting");
      reconnectTimer = window.setTimeout(() => {
        void connect();
      }, base + jitter);
    };

    const connect = async () => {
      if (disposedRef.current) return;
      const token = await fetchToken();
      if (!token || disposedRef.current) {
        scheduleReconnect();
        return;
      }
      const base = resolveSocketUrl();
      if (!base) {
        scheduleReconnect();
        return;
      }

      let socket: WebSocket;
      try {
        socket = new WebSocket(`${base}?token=${encodeURIComponent(token)}`);
      } catch {
        scheduleReconnect();
        return;
      }
      socketRef.current = socket;

      socket.onopen = () => {
        if (disposedRef.current) {
          socket.close();
          return;
        }
        hasConnected = true;
        attempt = 0;
        lastPongRef.current = Date.now();
        setStatus("open");
        const hidden = document.visibilityState === "hidden";
        socket.send(
          JSON.stringify({
            type: "presence:set",
            status: hidden ? "away" : "online",
          } satisfies ClientEvent),
        );
        heartbeat = window.setInterval(() => {
          if (Date.now() - lastPongRef.current > 45_000) {
            socket.close();
            return;
          }
          if (socket.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify({ type: "ping" } satisfies ClientEvent));
          }
        }, 20_000);
      };

      socket.onmessage = (message) => {
        if (typeof message.data !== "string") return;
        let event: ServerEvent;
        try {
          const parsed = JSON.parse(message.data) as unknown;
          if (!parsed || typeof parsed !== "object") return;
          if (typeof (parsed as { type?: unknown }).type !== "string") return;
          event = parsed as ServerEvent;
        } catch {
          return;
        }

        if (event.type === "pong") {
          lastPongRef.current = Date.now();
          return;
        }
        if (event.type === "presence:snapshot") {
          setPresence((current) => {
            const next = { ...current };
            for (const id of event.userIds) next[id] = "online";
            return next;
          });
          return;
        }
        if (event.type === "presence") {
          setPresence((current) => ({
            ...current,
            [event.userId]: event.status,
          }));
          return;
        }
        if (event.type === "error") {
          toast.error("Connection issue", event.message);
        }

        listenersRef.current.forEach((listener) => {
          try {
            listener(event);
          } catch {
            // A failing listener must not break the socket loop.
          }
        });
      };

      socket.onclose = () => {
        if (socketRef.current === socket) socketRef.current = null;
        if (heartbeat) {
          window.clearInterval(heartbeat);
          heartbeat = undefined;
        }
        if (disposedRef.current) return;
        scheduleReconnect();
      };

      socket.onerror = () => {
        socket.close();
      };
    };

    const handleVisibility = () => {
      const socket = socketRef.current;
      if (!socket || socket.readyState !== WebSocket.OPEN) return;
      socket.send(
        JSON.stringify({
          type: "presence:set",
          status: document.visibilityState === "hidden" ? "away" : "online",
        } satisfies ClientEvent),
      );
    };

    const handleOnline = () => {
      if (socketRef.current?.readyState !== WebSocket.OPEN) {
        if (reconnectTimer) window.clearTimeout(reconnectTimer);
        attempt = 0;
        void connect();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("online", handleOnline);
    void connect();

    return () => {
      disposedRef.current = true;
      clearTimers();
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("online", handleOnline);
      const socket = socketRef.current;
      socketRef.current = null;
      if (socket) {
        socket.onclose = null;
        socket.onerror = null;
        socket.close(1000, "client-unmount");
      }
      setStatus("closed");
    };
  }, [userId]);

  const send = useCallback((event: ClientEvent) => {
    const socket = socketRef.current;
    if (!socket || socket.readyState !== WebSocket.OPEN) return false;
    socket.send(JSON.stringify(event));
    return true;
  }, []);

  const subscribe = useCallback((listener: (event: ServerEvent) => void) => {
    listenersRef.current.add(listener);
    return () => {
      listenersRef.current.delete(listener);
    };
  }, []);

  const value = useMemo(
    () => ({ status, connected: status === "open", presence, send, subscribe }),
    [status, presence, send, subscribe],
  );

  return (
    <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
  );
}

export function useSocket() {
  const context = useContext(SocketContext);
  if (!context) throw new Error("useSocket must be used within SocketProvider");
  return context;
}

export function usePresence(
  userId?: string,
  fallback: PresenceStatus = "offline",
): PresenceStatus {
  const { presence } = useSocket();
  if (!userId) return fallback;
  return presence[userId] ?? fallback;
}
