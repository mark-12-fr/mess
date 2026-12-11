"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "@/store/useAppStore";
import type { FriendEntry, FriendRequest } from "@/types";

type FriendsResponse = {
  friends: FriendEntry[];
  incoming: FriendRequest[];
  outgoing: FriendRequest[];
};

export function useFriends() {
  const [friends, setFriends] = useState<FriendEntry[]>([]);
  const [incoming, setIncoming] = useState<FriendRequest[]>([]);
  const [outgoing, setOutgoing] = useState<FriendRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const refresh = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const response = await fetch("/api/friends", { cache: "no-store" });
      if (!response.ok) throw new Error("Could not load friends");
      const data = (await response.json()) as FriendsResponse;
      if (!mountedRef.current) return;
      setFriends(data.friends);
      setIncoming(data.incoming);
      setOutgoing(data.outgoing);
      setError(null);
    } catch (loadError) {
      if (!mountedRef.current) return;
      setError(
        loadError instanceof Error ? loadError.message : "Could not load friends",
      );
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const announce = useCallback(() => {
    window.dispatchEvent(new Event("mess:friends-updated"));
  }, []);

  const addFriend = useCallback(
    async (userId: string) => {
      setBusyId(userId);
      try {
        const response = await fetch("/api/friends", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId }),
        });
        const data = (await response.json().catch(() => null)) as {
          error?: string;
          status?: string;
          accepted?: boolean;
        } | null;
        if (!response.ok) {
          if (data?.status === "accepted" || data?.accepted) {
            toast.info("Already friends");
            await refresh(true);
            return true;
          }
          throw new Error(data?.error ?? "Could not send request");
        }
        if (data?.status === "accepted") {
          toast.success("Friend request accepted", "You're now connected.");
        } else {
          toast.success("Request sent");
        }
        await refresh(true);
        announce();
        return true;
      } catch (actionError) {
        toast.error(
          "Request failed",
          actionError instanceof Error ? actionError.message : undefined,
        );
        return false;
      } finally {
        setBusyId(null);
      }
    },
    [announce, refresh],
  );

  const acceptRequest = useCallback(
    async (friendshipId: string) => {
      setBusyId(friendshipId);
      try {
        const response = await fetch(`/api/friends/${friendshipId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "accept" }),
        });
        if (!response.ok) {
          const data = (await response.json().catch(() => null)) as {
            error?: string;
          } | null;
          throw new Error(data?.error ?? "Could not accept request");
        }
        toast.success("Friend added", "You can start a conversation now.");
        await refresh(true);
        announce();
        return true;
      } catch (actionError) {
        toast.error(
          "Could not accept",
          actionError instanceof Error ? actionError.message : undefined,
        );
        return false;
      } finally {
        setBusyId(null);
      }
    },
    [announce, refresh],
  );

  const rejectRequest = useCallback(
    async (friendshipId: string) => {
      setBusyId(friendshipId);
      try {
        const response = await fetch(`/api/friends/${friendshipId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "reject" }),
        });
        if (!response.ok) throw new Error("Could not reject request");
        await refresh(true);
        announce();
        return true;
      } catch (actionError) {
        toast.error(
          "Could not reject",
          actionError instanceof Error ? actionError.message : undefined,
        );
        return false;
      } finally {
        setBusyId(null);
      }
    },
    [announce, refresh],
  );

  const cancelRequest = useCallback(
    async (friendshipId: string) => {
      setBusyId(friendshipId);
      try {
        const response = await fetch(`/api/friends/${friendshipId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "cancel" }),
        });
        if (!response.ok) throw new Error("Could not cancel request");
        toast.info("Request cancelled");
        await refresh(true);
        announce();
        return true;
      } catch (actionError) {
        toast.error(
          "Could not cancel",
          actionError instanceof Error ? actionError.message : undefined,
        );
        return false;
      } finally {
        setBusyId(null);
      }
    },
    [announce, refresh],
  );

  const removeFriend = useCallback(
    async (friendshipId: string) => {
      setBusyId(friendshipId);
      try {
        const response = await fetch(`/api/friends/${friendshipId}`, {
          method: "DELETE",
        });
        if (!response.ok) throw new Error("Could not remove friend");
        toast.success("Friend removed");
        await refresh(true);
        announce();
        return true;
      } catch (actionError) {
        toast.error(
          "Could not remove friend",
          actionError instanceof Error ? actionError.message : undefined,
        );
        return false;
      } finally {
        setBusyId(null);
      }
    },
    [announce, refresh],
  );

  return {
    friends,
    incoming,
    outgoing,
    loading,
    error,
    busyId,
    refresh,
    addFriend,
    acceptRequest,
    rejectRequest,
    cancelRequest,
    removeFriend,
  };
}
