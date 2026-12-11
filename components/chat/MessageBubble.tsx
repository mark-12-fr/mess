"use client";

import { AlertCircle, Check, CheckCheck, Clock3, RotateCw } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { cn, formatTime } from "@/lib/utils";
import type { Message, PublicUser } from "@/types";

export function MessageBubble({
  message,
  own,
  peer,
  showAvatar,
  showTail,
  onRetry,
}: {
  message: Message;
  own: boolean;
  peer: PublicUser | null;
  showAvatar: boolean;
  showTail: boolean;
  onRetry?: (body: string) => void;
}) {
  const failed = message.failed;
  const pending = message.pending;

  return (
    <div
      className={cn(
        "flex items-end gap-2",
        own ? "justify-end" : "justify-start",
        showTail ? "mt-3" : "mt-0.5",
      )}
    >
      {!own ? (
        showAvatar ? (
          <Avatar
            name={peer?.name ?? "Someone"}
            username={peer?.username}
            src={peer?.avatarUrl}
            size="xs"
            className="mb-0.5"
          />
        ) : (
          <span className="w-7 shrink-0" aria-hidden="true" />
        )
      ) : null}

      <div
        className={cn(
          "group relative max-w-[82%] px-3.5 py-2.5 text-[13.5px] leading-relaxed shadow-sm sm:max-w-[74%]",
          own
            ? "bg-foreground text-background"
            : "border border-line bg-surface-2 text-foreground",
          showTail
            ? own
              ? "rounded-3xl rounded-br-md"
              : "rounded-3xl rounded-bl-md"
            : "rounded-3xl",
          pending && "opacity-70",
          failed && "border border-rose-500/40 bg-rose-500/10 text-foreground",
        )}
      >
        <p className="whitespace-pre-wrap break-words">{message.body}</p>
        <div
          className={cn(
            "mt-1 flex items-center justify-end gap-1 text-[9.5px] tabular-nums",
            own && !failed ? "text-background/55" : "text-faint",
            failed && "text-rose-300",
          )}
        >
          {failed ? (
            <>
              <AlertCircle className="h-3 w-3" />
              Not sent
              {onRetry ? (
                <button
                  type="button"
                  onClick={() => onRetry(message.body)}
                  className="ml-1 inline-flex items-center gap-0.5 rounded-full px-1 py-0.5 font-semibold text-rose-300 underline decoration-rose-400/40 underline-offset-2 transition hover:text-rose-200"
                >
                  <RotateCw className="h-2.5 w-2.5" />
                  Retry
                </button>
              ) : null}
            </>
          ) : (
            <>
              <span>{formatTime(message.createdAt)}</span>
              {own ? (
                pending ? (
                  <Clock3 className="h-3 w-3" aria-label="Sending" />
                ) : message.status === "read" ? (
                  <CheckCheck className="h-3.5 w-3.5 text-sky-400" aria-label="Read" />
                ) : message.status === "delivered" ? (
                  <CheckCheck className="h-3.5 w-3.5" aria-label="Delivered" />
                ) : (
                  <Check className="h-3.5 w-3.5" aria-label="Sent" />
                )
              ) : null}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
