"use client";

import { Check, Monitor, Moon, Sun } from "lucide-react";
import { useTheme, type ThemeMode } from "@/hooks/useTheme";
import { cn } from "@/lib/utils";

const options: Array<{
  id: ThemeMode;
  label: string;
  description: string;
  icon: typeof Moon;
}> = [
  { id: "dark", label: "Dark", description: "After-hours energy", icon: Moon },
  { id: "light", label: "Light", description: "Crisp and bright", icon: Sun },
  {
    id: "system",
    label: "System",
    description: "Follow your device",
    icon: Monitor,
  },
];

export function ThemePicker() {
  const { mode, setMode } = useTheme();

  return (
    <div className="grid gap-2.5 sm:grid-cols-3">
      {options.map(({ id, label, description, icon: Icon }) => {
        const active = mode === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => setMode(id)}
            aria-pressed={active}
            className={cn(
              "group relative overflow-hidden rounded-2xl border p-3 text-left transition-all duration-200",
              active
                ? "border-line-strong bg-surface-2 shadow-soft"
                : "border-line bg-surface-2/30 hover:border-line-strong hover:bg-surface-2/60",
            )}
          >
            <div
              className={cn(
                "mb-2.5 h-12 overflow-hidden rounded-xl border border-line",
                id === "dark" && "bg-[#0a0a0a]",
                id === "light" && "bg-[#f7f7f8]",
                id === "system" &&
                  "bg-[linear-gradient(110deg,#0a0a0a_0%,#0a0a0a_48%,#f7f7f8_52%,#f7f7f8_100%)]",
              )}
            >
              <div className="flex h-full items-end gap-1 px-2 py-1.5">
                <span
                  className={cn(
                    "h-1.5 w-6 rounded-full",
                    id === "light" ? "bg-black/15" : "bg-white/20",
                  )}
                />
                <span
                  className={cn(
                    "h-1.5 w-3 rounded-full",
                    id === "light" ? "bg-black/10" : "bg-white/10",
                  )}
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Icon className="h-3.5 w-3.5 text-muted" />
              <span className="text-[12px] font-semibold">{label}</span>
              {active ? (
                <span className="ig-gradient ml-auto grid h-4 w-4 place-items-center rounded-full text-white">
                  <Check className="h-2.5 w-2.5" strokeWidth={3} />
                </span>
              ) : null}
            </div>
            <p className="mt-0.5 text-[10px] text-faint">{description}</p>
          </button>
        );
      })}
    </div>
  );
}
