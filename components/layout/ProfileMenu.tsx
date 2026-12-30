"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronRight,
  LogOut,
  Moon,
  Phone,
  Sun,
  UserRound,
  Users,
} from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { useAuth } from "@/hooks/useAuth";
import { usePresence } from "@/hooks/useWebSocket";
import { useTheme } from "@/hooks/useTheme";
import { toast } from "@/store/useAppStore";

export function ProfileMenu() {
  const { user, logout } = useAuth();
  const { resolvedTheme, toggle } = useTheme();
  const status = usePresence(user?.id, user?.status ?? "offline");
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const router = useRouter();
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handlePointer = (event: MouseEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  async function signOut() {
    setSigningOut(true);
    await logout();
    toast.success("Signed out", "See you soon.");
    router.replace("/login");
  }

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label="Open profile menu"
        aria-expanded={open}
        className="group relative rounded-full p-0.5 transition-transform duration-200 hover:scale-[1.03] active:scale-95"
      >
        <Avatar
          name={user?.name ?? "You"}
          username={user?.username}
          src={user?.avatarUrl}
          size="sm"
          status={status}
          showStatus
          ring
        />
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className="glass-strong absolute right-0 top-[calc(100%+10px)] z-[60] w-[264px] origin-top-right overflow-hidden rounded-[20px] border border-line shadow-glass"
          >
            <div className="px-4 pb-3 pt-4">
              <div className="flex items-center gap-3">
                <Avatar
                  name={user?.name ?? "You"}
                  username={user?.username}
                  src={user?.avatarUrl}
                  size="md"
                  status={status}
                  showStatus
                  ring
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold">
                    {user?.name}
                  </p>
                  <p className="truncate text-[11px] text-faint">
                    @{user?.username}
                  </p>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-1.5 rounded-lg border border-line bg-surface-2/50 px-2.5 py-1.5">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    status === "online"
                      ? "bg-emerald-400"
                      : status === "away"
                        ? "bg-amber-400"
                        : "bg-zinc-500"
                  }`}
                />
                <span className="text-[10px] font-medium text-muted">
                  {status === "online"
                    ? "Active now"
                    : status === "away"
                      ? "Away"
                      : "Offline"}
                </span>
              </div>
            </div>

            <div className="border-t border-line p-1.5">
              <Link
                href="/profile"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium text-muted transition hover:bg-surface-2 hover:text-foreground"
              >
                <UserRound className="h-4 w-4" /> Your profile
                <ChevronRight className="ml-auto h-3.5 w-3.5 text-faint" />
              </Link>
              <Link
                href="/dashboard?tab=friends"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium text-muted transition hover:bg-surface-2 hover:text-foreground"
              >
                <Users className="h-4 w-4" /> Friends
                <ChevronRight className="ml-auto h-3.5 w-3.5 text-faint" />
              </Link>
              <Link
                href="/calls"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium text-muted transition hover:bg-surface-2 hover:text-foreground"
              >
                <Phone className="h-4 w-4" /> Call history
                <ChevronRight className="ml-auto h-3.5 w-3.5 text-faint" />
              </Link>
            </div>

            <div className="border-t border-line p-1.5">
              <button
                type="button"
                onClick={toggle}
                className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13px] font-medium text-muted transition hover:bg-surface-2 hover:text-foreground"
              >
                {resolvedTheme === "dark" ? (
                  <Moon className="h-4 w-4" />
                ) : (
                  <Sun className="h-4 w-4" />
                )}
                {resolvedTheme === "dark" ? "Dark mode" : "Light mode"}
                <span
                  className={`ml-auto flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${
                    resolvedTheme === "dark" ? "ig-gradient" : "bg-surface-3"
                  }`}
                >
                  <span
                    className={`h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
                      resolvedTheme === "dark"
                        ? "translate-x-4"
                        : "translate-x-0"
                    }`}
                  />
                </span>
              </button>
            </div>

            <div className="border-t border-line p-1.5">
              <button
                type="button"
                onClick={() => void signOut()}
                disabled={signingOut}
                className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13px] font-medium text-rose-400 transition hover:bg-rose-500/10 disabled:opacity-60"
              >
                <LogOut className="h-4 w-4" />
                {signingOut ? "Signing out…" : "Log out"}
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
