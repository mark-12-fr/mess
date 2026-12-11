"use client";

import { Suspense, use } from "react";
import { notFound } from "next/navigation";
import { ConversationList } from "@/components/chat/ConversationList";
import { ConversationView } from "@/components/chat/ConversationView";

export default function ChatPage({
  params,
}: {
  params: Promise<{ conversationId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="chat-canvas grid h-full place-items-center">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-line border-t-[#dc2743]" />
        </div>
      }
    >
      <ChatContent params={params} />
    </Suspense>
  );
}

function ChatContent({
  params,
}: {
  params: Promise<{ conversationId: string }>;
}) {
  const { conversationId } = use(params);
  if (!conversationId) notFound();

  return (
    <div className="flex h-full min-h-0">
      <aside className="hidden w-[340px] shrink-0 flex-col border-r border-line bg-surface/25 backdrop-blur-xl lg:flex xl:w-[372px]">
        <div className="border-b border-line px-4 pb-3 pt-5">
          <p className="text-[10px] font-semibold tracking-[0.18em] text-faint uppercase">
            Inbox
          </p>
          <h1 className="mt-1 text-lg font-semibold tracking-[-0.03em]">
            Conversations
          </h1>
        </div>
        <ConversationList activeId={conversationId} className="pt-3" />
      </aside>
      <div className="min-w-0 flex-1">
        <ConversationView conversationId={conversationId} />
      </div>
    </div>
  );
}
