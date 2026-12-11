"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CircleAlert, CircleCheck, Info, X } from "lucide-react";
import { useAppStore, type ToastItem } from "@/store/useAppStore";
import { cn } from "@/lib/utils";

const styles = {
  success: {
    icon: CircleCheck,
    iconClass: "text-emerald-400",
    glow: "bg-emerald-500/20",
    bar: "bg-emerald-400/70",
  },
  error: {
    icon: CircleAlert,
    iconClass: "text-rose-400",
    glow: "bg-rose-500/20",
    bar: "bg-rose-400/70",
  },
  info: {
    icon: Info,
    iconClass: "text-sky-400",
    glow: "bg-sky-500/20",
    bar: "bg-sky-400/70",
  },
};

function ToastCard({ item }: { item: ToastItem }) {
  const dismissToast = useAppStore((state) => state.dismissToast);
  const config = styles[item.kind];
  const Icon = config.icon;

  useEffect(() => {
    const timer = window.setTimeout(() => dismissToast(item.id), 4600);
    return () => window.clearTimeout(timer);
  }, [item.id, dismissToast]);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 24, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 12, scale: 0.97 }}
      transition={{ type: "spring", stiffness: 420, damping: 32 }}
      className="glass-strong pointer-events-auto relative w-full overflow-hidden rounded-2xl border border-line shadow-glass sm:w-[360px]"
      role="status"
    >
      <div className="flex items-start gap-3 p-4">
        <span
          className={cn(
            "relative grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-line bg-surface-2",
            config.iconClass,
          )}
        >
          <span
            aria-hidden="true"
            className={cn("absolute inset-0 rounded-xl blur-md", config.glow)}
          />
          <Icon className="relative h-4.5 w-4.5" />
        </span>
        <div className="min-w-0 flex-1 pt-0.5">
          <p className="text-[13px] font-semibold leading-tight">{item.title}</p>
          {item.description ? (
            <p className="mt-1 text-xs leading-relaxed text-muted">
              {item.description}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => dismissToast(item.id)}
          className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-faint transition hover:bg-surface-2 hover:text-foreground"
          aria-label="Dismiss notification"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <motion.div
        initial={{ width: "100%" }}
        animate={{ width: "0%" }}
        transition={{ duration: 4.6, ease: "linear" }}
        className={cn("h-[2px] opacity-60", config.bar)}
      />
    </motion.div>
  );
}

export function ToastViewport() {
  const toasts = useAppStore((state) => state.toasts);
  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-24 z-[120] flex flex-col items-center gap-2 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:items-end">
      <AnimatePresence mode="popLayout">
        {toasts.map((item) => (
          <ToastCard key={item.id} item={item} />
        ))}
      </AnimatePresence>
    </div>
  );
}
