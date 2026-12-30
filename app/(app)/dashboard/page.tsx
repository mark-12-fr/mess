"use client";

import { Card } from "@/components/ui/Card";
import { ConversationList } from "@/components/chat/ConversationList";

export default function DashboardPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 md:px-8 md:py-8">
      <Card className="flex h-[560px] flex-col overflow-hidden bg-surface/45 md:h-[620px]">
        <ConversationList heading="Inbox" className="h-full pt-3" />
      </Card>
    </div>
  );
}
