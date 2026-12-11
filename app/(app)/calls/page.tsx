"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Clock3,
  Phone,
  PhoneMissed,
  Plus,
  RefreshCw,
  Timer,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { PageHeader } from "@/components/layout/PageHeader";
import { CallLogItem } from "@/components/calls/CallLogItem";
import { CallPickerModal } from "@/components/calls/CallPickerModal";
import { useAuth } from "@/hooks/useAuth";
import { useCalls } from "@/hooks/useCalls";
import { cn, formatDateDivider, formatDuration } from "@/lib/utils";
import type { CallKind, CallRecord } from "@/types";

type Filter = "all" | "missed";

export default function CallsPage() {
  const { user } = useAuth();
  const { startCall } = useCalls();
  const [calls, setCalls] = useState<CallRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");

  async function load(silent = false) {
    if (!silent) setLoading(true);
    try {
      const response = await fetch("/api/calls", { cache: "no-store" });
      if (!response.ok) throw new Error("Could not load call history");
      const data = (await response.json()) as { calls: CallRecord[] };
      setCalls(data.calls);
      setError(null);
    } catch (loadError) {
      setError(
        loadError instanceof Error ? loadError.message : "Could not load calls",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  useEffect(() => {
    const onUpdated = () => void load(true);
    const onFocus = () => void load(true);
    window.addEventListener("mess:calls-updated", onUpdated);
    window.addEventListener("focus", onFocus);
    return () => {
      window.removeEventListener("mess:calls-updated", onUpdated);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  const filtered = useMemo(
    () =>
      filter === "missed"
        ? calls.filter((call) => call.status === "missed")
        : calls,
    [calls, filter],
  );

  const groups = useMemo(() => {
    const map = new Map<string, CallRecord[]>();
    filtered.forEach((call) => {
      const label = formatDateDivider(call.startedAt);
      const current = map.get(label);
      if (current) current.push(call);
      else map.set(label, [call]);
    });
    return [...map.entries()];
  }, [filtered]);

  const missedCount = calls.filter((call) => call.status === "missed").length;
  const talkTime = calls.reduce((total, call) => total + (call.duration ?? 0), 0);
  const answeredCount = calls.filter(
    (call) => call.status === "ended" || call.status === "answered",
  ).length;

  return (
    <div className="mx-auto w-full max-w-5xl pb-10">
      <PageHeader
        eyebrow="Realtime"
        title="Calls"
        description="Every voice and video call in one place. Tap a friend to call them back instantly."
        actions={
          <Button
            size="sm"
            leftIcon={<Plus className="h-3.5 w-3.5" />}
            onClick={() => setPickerOpen(true)}
          >
            New call
          </Button>
        }
      />

      <div className="grid gap-3 px-5 pb-6 sm:grid-cols-3 md:px-8">
        <Card className="flex items-center gap-3 bg-surface/45 p-4">
          <span className="grid h-10 w-10 place-items-center rounded-xl border border-line bg-surface-2 text-muted">
            <Phone className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[9px] font-semibold tracking-[0.14em] text-faint uppercase">
              Calls
            </p>
            <p className="mt-0.5 text-lg font-semibold tabular-nums tracking-[-0.03em]">
              {loading ? "—" : calls.length}
            </p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 bg-surface/45 p-4">
          <span className="grid h-10 w-10 place-items-center rounded-xl border border-line bg-rose-500/10 text-rose-400">
            <PhoneMissed className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[9px] font-semibold tracking-[0.14em] text-faint uppercase">
              Missed
            </p>
            <p className="mt-0.5 text-lg font-semibold tabular-nums tracking-[-0.03em]">
              {loading ? "—" : missedCount}
            </p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 bg-surface/45 p-4">
          <span className="grid h-10 w-10 place-items-center rounded-xl border border-line bg-emerald-500/10 text-emerald-400">
            <Timer className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[9px] font-semibold tracking-[0.14em] text-faint uppercase">
              Talk time
            </p>
            <p className="mt-0.5 text-lg font-semibold tabular-nums tracking-[-0.03em]">
              {loading ? "—" : formatDuration(talkTime)}
            </p>
          </div>
        </Card>
      </div>

      <div className="px-5 md:px-8">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="inline-flex rounded-full border border-line bg-surface-2/35 p-1">
            {(["all", "missed"] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setFilter(item)}
                aria-pressed={filter === item}
                className={cn(
                  "rounded-full px-4 py-1.5 text-[11.5px] font-semibold capitalize transition",
                  filter === item
                    ? "bg-surface text-foreground shadow-sm"
                    : "text-faint hover:text-foreground",
                )}
              >
                {item === "all" ? `All${calls.length ? ` · ${calls.length}` : ""}` : `Missed${missedCount ? ` · ${missedCount}` : ""}`}
              </button>
            ))}
          </div>
          {!loading && answeredCount > 0 ? (
            <span className="hidden items-center gap-1.5 text-[10px] text-faint sm:flex">
              <Clock3 className="h-3 w-3" />
              {answeredCount} connected
            </span>
          ) : null}
        </div>

        <Card className="overflow-hidden bg-surface/45">
          {loading ? (
            <div className="space-y-1 p-3">
              {[0, 1, 2, 3, 4].map((row) => (
                <div key={row} className="flex items-center gap-3 px-2 py-3">
                  <Skeleton className="h-11 w-11" circle />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3 w-32" />
                    <Skeleton className="h-2.5 w-40 opacity-70" />
                  </div>
                  <Skeleton className="h-8 w-8 rounded-full" />
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="px-6 py-14 text-center">
              <p className="text-sm font-medium">Could not load call history</p>
              <p className="mt-1 text-xs text-faint">{error}</p>
              <Button
                size="sm"
                variant="secondary"
                className="mt-4"
                leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                onClick={() => void load()}
              >
                Try again
              </Button>
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={filter === "missed" ? <PhoneMissed className="h-6 w-6" /> : <Phone className="h-6 w-6" />}
              title={filter === "missed" ? "No missed calls" : "No calls yet"}
              description={
                filter === "missed"
                  ? "You're all caught up — no missed calls in your history."
                  : "Calls you make and receive will appear here with duration and direction."
              }
              action={
                filter === "all" ? (
                  <Button
                    size="sm"
                    leftIcon={<Plus className="h-3.5 w-3.5" />}
                    onClick={() => setPickerOpen(true)}
                  >
                    Start a call
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setFilter("all")}
                  >
                    Show all calls
                  </Button>
                )
              }
            />
          ) : (
            <div className="p-2 sm:p-3">
              {groups.map(([label, group]) => (
                <section key={label} className="mb-4 last:mb-0">
                  <h2 className="px-3 pb-1.5 pt-2 text-[9.5px] font-semibold tracking-[0.16em] text-faint uppercase">
                    {label}
                  </h2>
                  <div className="space-y-0.5">
                    {group.map((call) => (
                      <CallLogItem
                        key={call.id}
                        call={call}
                        onCall={(kind: CallKind) => {
                          const outgoing = call.callerId === user?.id;
                          const peer = outgoing ? call.receiver : call.caller;
                          void startCall(peer, kind);
                        }}
                      />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </Card>
      </div>

      <CallPickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
      />
    </div>
  );
}
