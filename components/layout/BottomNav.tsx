"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { MessageCircle, Phone, UserRound, Users } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/dashboard", label: "Chats", icon: MessageCircle, match: ["/dashboard", "/chat"] },
  { href: "/friends", label: "Friends", icon: Users, match: ["/friends"] },
  { href: "/calls", label: "Calls", icon: Phone, match: ["/calls"] },
  { href: "/profile", label: "Profile", icon: UserRound, match: ["/profile"] },
];

export function BottomNav() {
  const pathname = usePathname();
  if (pathname.startsWith("/chat/")) return null;

  return (
    <nav
      aria-label="Main navigation"
      className="glass-strong safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line md:hidden"
    >
      <div className="mx-auto flex h-[68px] max-w-md items-stretch justify-around px-3">
        {items.map(({ href, label, icon: Icon, match }) => {
          const active = match.some(
            (path) => pathname === path || pathname.startsWith(`${path}/`),
          );
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className="relative flex flex-1 flex-col items-center justify-center gap-1 pt-1"
            >
              {active ? (
                <motion.span
                  layoutId="bottom-nav-indicator"
                  className="ig-gradient absolute top-0 h-[2.5px] w-8 rounded-b-full"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                />
              ) : null}
              <Icon
                className={cn(
                  "h-[21px] w-[21px] transition-all duration-200",
                  active
                    ? "text-foreground"
                    : "text-faint",
                )}
                strokeWidth={active ? 2.2 : 1.8}
              />
              <span
                className={cn(
                  "text-[10px] font-medium tracking-[0.01em] transition-colors",
                  active ? "text-foreground" : "text-faint",
                )}
              >
                {label}
              </span>
              {active ? (
                <span
                  aria-hidden="true"
                  className="ig-gradient absolute inset-x-[30%] bottom-1 h-[3px] rounded-full opacity-0"
                />
              ) : null}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
