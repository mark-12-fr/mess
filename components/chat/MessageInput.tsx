"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function MessageInput({
  peerName,
  disabled = false,
  onSend,
  onTyping,
  onBlur,
}: {
  peerName?: string;
  disabled?: boolean;
  onSend: (body: string) => Promise<boolean>;
  onTyping: () => void;
  onBlur?: () => void;
}) {
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "0px";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 148)}px`;
  }, [body]);

  async function submit() {
    const text = body.trim();
    if (!text || sending || disabled) return;
    setSending(true);
    try {
      const sent = await onSend(text);
      if (sent) setBody("");
    } finally {
      setSending(false);
      textareaRef.current?.focus();
    }
  }

  return (
    <div className="px-3 pb-3 pt-2 sm:px-5 sm:pb-5">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-end gap-2 rounded-[22px] border border-line bg-surface-2/70 p-1.5 pl-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] transition focus-within:border-line-strong focus-within:bg-surface-2">
          <textarea
            ref={textareaRef}
            value={body}
            rows={1}
            maxLength={4000}
            disabled={disabled}
            placeholder={peerName ? `Message ${peerName}` : "Write a message"}
            aria-label="Message"
            onChange={(event) => {
              setBody(event.target.value);
              if (event.target.value.trim()) onTyping();
            }}
            onBlur={onBlur}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void submit();
              }
            }}
            className="max-h-[148px] min-h-[40px] flex-1 resize-none bg-transparent py-2.5 text-[14px] leading-relaxed text-foreground placeholder:text-faint focus:outline-none disabled:opacity-50"
          />
          <button
            type="button"
            onClick={() => void submit()}
            disabled={!body.trim() || sending || disabled}
            aria-label="Send message"
            title="Send message"
            className={cn(
              "ig-gradient mb-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-full text-white shadow-[0_8px_22px_-10px_rgba(220,39,67,0.75)] transition-all duration-200",
              "hover:brightness-110 active:scale-95 disabled:pointer-events-none disabled:opacity-35",
            )}
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowUp className="h-4.5 w-4.5" strokeWidth={2.4} />
            )}
          </button>
        </div>
        <div className="mt-1.5 flex items-center justify-between px-2 text-[9.5px] text-faint">
          <span className="hidden sm:inline">
            Enter to send · Shift + Enter for a new line
          </span>
          <span className={cn(body.length > 3600 && "font-semibold text-amber-400")}>
            {body.length > 0 ? `${body.length} / 4000` : "\u00a0"}
          </span>
        </div>
      </div>
    </div>
  );
}
