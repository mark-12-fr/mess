"use client";

import { Check, Clock3, MessageCircle, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { SearchUser } from "@/types";

export function AddFriendButton({
  user,
  busy,
  onAdd,
  onAccept,
  onMessage,
}: {
  user: SearchUser;
  busy: boolean;
  onAdd: (userId: string) => void;
  onAccept: (friendshipId: string) => void;
  onMessage: (userId: string) => void;
}) {
  if (user.relation?.status === "accepted") {
    return (
      <Button
        size="sm"
        variant="secondary"
        loading={busy}
        leftIcon={<MessageCircle className="h-3.5 w-3.5" />}
        onClick={() => onMessage(user.id)}
      >
        Message
      </Button>
    );
  }

  if (user.relation?.status === "pending") {
    if (user.relation.direction === "incoming") {
      return (
        <Button
          size="sm"
          loading={busy}
          leftIcon={<Check className="h-3.5 w-3.5" />}
          onClick={() => onAccept(user.relation!.id)}
        >
          Accept
        </Button>
      );
    }
    return (
      <Button
        size="sm"
        variant="secondary"
        disabled
        leftIcon={<Clock3 className="h-3.5 w-3.5" />}
      >
        Requested
      </Button>
    );
  }

  return (
    <Button
      size="sm"
      loading={busy}
      leftIcon={<UserPlus className="h-3.5 w-3.5" />}
      onClick={() => onAdd(user.id)}
    >
      Add friend
    </Button>
  );
}
