"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/store/useAppStore";

export function useOpenConversation() {
  const router = useRouter();
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  const open = useCallback(
    async (userId: string) => {
      if (busyUserId) return;
      setBusyUserId(userId);
      try {
        const response = await fetch("/api/conversations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId }),
        });
        const data = (await response.json().catch(() => null)) as {
          conversation?: { id: string };
          error?: string;
        } | null;
        if (!response.ok || !data?.conversation) {
          throw new Error(data?.error ?? "Could not open this chat");
        }
        window.dispatchEvent(new Event("mess:conversations-updated"));
        router.push(`/chat/${data.conversation.id}`);
      } catch (error) {
        toast.error(
          "Could not open chat",
          error instanceof Error ? error.message : undefined,
        );
      } finally {
        setBusyUserId(null);
      }
    },
    [busyUserId, router],
  );

  return { open, busyUserId };
}
