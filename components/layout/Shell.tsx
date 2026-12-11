"use client";

import { usePathname } from "next/navigation";
import { BottomNav } from "@/components/layout/BottomNav";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { cn } from "@/lib/utils";

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isChat = pathname.startsWith("/chat/");

  return (
    <div className="relative flex h-dvh overflow-hidden bg-background">
      <Sidebar />
      <div className="relative flex h-dvh min-w-0 flex-1 flex-col">
        <div className={cn(isChat && "hidden md:block")}>
          <TopBar />
        </div>
        <main
          className={cn(
            "relative min-h-0 flex-1",
            isChat
              ? "overflow-hidden"
              : "overflow-y-auto pb-[calc(76px+env(safe-area-inset-bottom))] md:pb-0",
          )}
        >
          {children}
        </main>
        <BottomNav />
      </div>
    </div>
  );
}
