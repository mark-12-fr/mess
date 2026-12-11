"use client";

import { CallProvider } from "@/contexts/CallContext";
import { SocketProvider } from "@/contexts/SocketContext";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { Shell } from "@/components/layout/Shell";
import { CallModal } from "@/components/calls/CallModal";

export function AppRuntime({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute>
      <SocketProvider>
        <CallProvider>
          <Shell>{children}</Shell>
          <CallModal />
        </CallProvider>
      </SocketProvider>
    </ProtectedRoute>
  );
}
