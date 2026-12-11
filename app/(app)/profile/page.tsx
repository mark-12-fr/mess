"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AtSign,
  CalendarDays,
  Check,
  Copy,
  Inbox,
  LogOut,
  Mail,
  MessageCircle,
  Pencil,
  Phone,
  ShieldCheck,
  Sparkles,
  UserRound,
  Users,
  Video,
} from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { PageHeader } from "@/components/layout/PageHeader";
import { ProfileEditModal } from "@/components/profile/ProfileEditModal";
import { ThemePicker } from "@/components/profile/ThemePicker";
import { useAuth } from "@/hooks/useAuth";
import { usePresence } from "@/hooks/useWebSocket";
import { lastSeenLabel } from "@/lib/utils";
import { toast } from "@/store/useAppStore";

type Stats = {
  friends: number;
  conversations: number;
  calls: number;
  incomingRequests: number;
};

type ProfileResponse = {
  stats: Stats;
  user: { lastSeenAt: string; createdAt: string };
};

function joinedLabel(value?: string) {
  if (!value) return "Recently joined";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently joined";
  return new Intl.DateTimeFormat(undefined, {
    month: "long",
    year: "numeric",
  }).format(date);
}

export default function ProfilePage() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const status = usePresence(user?.id, user?.status ?? "offline");
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/users/me", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load profile");
        return (await response.json()) as ProfileResponse;
      })
      .then((data) => {
        if (!cancelled) setStats(data.stats);
      })
      .catch(() => {
        if (!cancelled) setStats(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!user) return null;

  const username = user.username;

  async function copyUsername() {
    try {
      await navigator.clipboard.writeText(`@${username}`);
      toast.success("Username copied", `@${username}`);
    } catch {
      toast.error("Could not copy", "Your browser blocked clipboard access.");
    }
  }

  async function signOut() {
    setSigningOut(true);
    try {
      await logout();
      toast.success("Signed out", "See you soon.");
      router.replace("/login");
    } finally {
      setSigningOut(false);
    }
  }

  const statCards = [
    {
      label: "Friends",
      value: stats?.friends,
      icon: Users,
      tint: "text-emerald-400 bg-emerald-500/10",
    },
    {
      label: "Conversations",
      value: stats?.conversations,
      icon: MessageCircle,
      tint: "text-sky-400 bg-sky-500/10",
    },
    {
      label: "Calls",
      value: stats?.calls,
      icon: Phone,
      tint: "text-amber-400 bg-amber-500/10",
    },
    {
      label: "Requests",
      value: stats?.incomingRequests,
      icon: Inbox,
      tint: "text-rose-400 bg-rose-500/10",
    },
  ];

  return (
    <div className="mx-auto w-full max-w-5xl pb-10">
      <PageHeader
        eyebrow="Account"
        title="Profile"
        description="Your identity across mess — and the details only you can change."
        actions={
          <Button
            size="sm"
            variant="secondary"
            leftIcon={<Pencil className="h-3.5 w-3.5" />}
            onClick={() => setEditOpen(true)}
          >
            Edit profile
          </Button>
        }
      />

      <div className="px-5 md:px-8">
        <Card className="relative overflow-hidden bg-surface/45">
          <div className="relative h-32 overflow-hidden sm:h-40">
            <div className="ig-gradient-soft absolute inset-0" />
            <div
              aria-hidden="true"
              className="ig-gradient absolute -right-10 -top-20 h-64 w-64 rounded-full opacity-[0.15] blur-[70px]"
            />
            <div
              aria-hidden="true"
              className="absolute -bottom-20 left-1/4 h-56 w-56 rounded-full bg-[#bc1888] opacity-[0.1] blur-[80px]"
            />
            <div aria-hidden="true" className="dot-grid absolute inset-0 opacity-[0.18]" />
            <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-surface/80 to-transparent" />
          </div>

          <div className="relative px-5 pb-6 sm:px-7">
            <div className="-mt-14 flex flex-col gap-4 sm:-mt-16 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex items-end gap-4">
                <Avatar
                  name={user.name}
                  username={user.username}
                  src={user.avatarUrl}
                  size="2xl"
                  status={status}
                  showStatus
                  ring
                  className="shadow-glass"
                />
                <div className="pb-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-[24px] font-semibold tracking-[-0.04em]">
                      {user.name}
                    </h1>
                    {status === "online" ? (
                      <Badge variant="success" dot>
                        Live
                      </Badge>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => void copyUsername()}
                    className="mt-0.5 flex items-center gap-1 text-[12px] text-faint transition hover:text-foreground"
                    title="Copy username"
                  >
                    @{user.username}
                    <Copy className="h-3 w-3" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pb-1">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2/60 px-3 py-1.5 text-[10.5px] font-medium text-muted">
                  <CalendarDays className="h-3 w-3" />
                  Joined {joinedLabel(user.createdAt)}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2/60 px-3 py-1.5 text-[10.5px] font-medium text-muted">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      status === "online"
                        ? "bg-emerald-400"
                        : status === "away"
                          ? "bg-amber-400"
                          : "bg-zinc-500"
                    }`}
                  />
                  {lastSeenLabel(status, user.lastSeenAt)}
                </span>
              </div>
            </div>

            <p className="mt-4 max-w-2xl text-[13px] leading-relaxed text-muted">
              {user.bio?.trim()
                ? user.bio
                : "No bio yet. Add a line about yourself so friends know what you're about."}
            </p>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-3 px-5 pt-4 md:grid-cols-4 md:px-8">
        {statCards.map(({ label, value, icon: Icon, tint }) => (
          <Card key={label} className="bg-surface/45 p-4">
            <span
              className={`grid h-8 w-8 place-items-center rounded-xl border border-line ${tint}`}
            >
              <Icon className="h-3.5 w-3.5" />
            </span>
            <p className="mt-2.5 text-[9px] font-semibold tracking-[0.14em] text-faint uppercase">
              {label}
            </p>
            {loading ? (
              <Skeleton className="mt-1 h-6 w-10" />
            ) : (
              <p className="mt-0.5 text-xl font-semibold tabular-nums tracking-[-0.03em]">
                {value ?? 0}
              </p>
            )}
          </Card>
        ))}
      </div>

      <div className="mt-5 grid gap-4 px-5 md:grid-cols-2 md:px-8">
        <Card className="bg-surface/45 p-5">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-xl border border-line bg-surface-2 text-muted">
              <UserRound className="h-3.5 w-3.5" />
            </span>
            <div>
              <h2 className="text-[13.5px] font-semibold">About you</h2>
              <p className="text-[10px] text-faint">The basics of your account</p>
            </div>
          </div>
          <dl className="mt-4 space-y-3">
            <div className="flex items-start justify-between gap-4 border-b border-line pb-3">
              <dt className="flex items-center gap-2 text-[11px] text-faint">
                <UserRound className="h-3 w-3" /> Name
              </dt>
              <dd className="text-right text-[12px] font-medium">{user.name}</dd>
            </div>
            <div className="flex items-start justify-between gap-4 border-b border-line pb-3">
              <dt className="flex items-center gap-2 text-[11px] text-faint">
                <AtSign className="h-3 w-3" /> Username
              </dt>
              <dd className="text-right text-[12px] font-medium">@{user.username}</dd>
            </div>
            <div className="flex items-start justify-between gap-4 border-b border-line pb-3">
              <dt className="flex items-center gap-2 text-[11px] text-faint">
                <Mail className="h-3 w-3" /> Email
              </dt>
              <dd className="max-w-[220px] truncate text-right text-[12px] font-medium">
                {user.email}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-4">
              <dt className="flex items-center gap-2 text-[11px] text-faint">
                <CalendarDays className="h-3 w-3" /> Joined
              </dt>
              <dd className="text-right text-[12px] font-medium">
                {joinedLabel(user.createdAt)}
              </dd>
            </div>
          </dl>
          <Button
            size="sm"
            variant="secondary"
            fullWidth
            leftIcon={<Pencil className="h-3.5 w-3.5" />}
            className="mt-4"
            onClick={() => setEditOpen(true)}
          >
            Edit details
          </Button>
        </Card>

        <Card className="bg-surface/45 p-5">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-xl border border-line bg-surface-2 text-muted">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
            <div>
              <h2 className="text-[13.5px] font-semibold">Appearance</h2>
              <p className="text-[10px] text-faint">Pick the light you like</p>
            </div>
          </div>
          <div className="mt-4">
            <ThemePicker />
          </div>
          <p className="mt-3 text-[10px] leading-relaxed text-faint">
            Your choice is saved on this device. Dark is the default; system
            follows your OS setting.
          </p>
        </Card>

        <Card className="bg-surface/45 p-5">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-xl border border-line bg-surface-2 text-muted">
              <ShieldCheck className="h-3.5 w-3.5" />
            </span>
            <div>
              <h2 className="text-[13.5px] font-semibold">Privacy</h2>
              <p className="text-[10px] text-faint">How mess keeps things yours</p>
            </div>
          </div>
          <ul className="mt-4 space-y-2.5">
            {[
              "Session cookies are HTTP-only and expire after 7 days.",
              "Passwords are hashed with bcrypt before they touch the database.",
              "Calls are peer-to-peer; the server only relays signaling.",
            ].map((line) => (
              <li key={line} className="flex items-start gap-2 text-[11px] leading-relaxed text-muted">
                <Check className="mt-0.5 h-3 w-3 shrink-0 text-emerald-400" />
                {line}
              </li>
            ))}
          </ul>
          <div className="mt-4 flex gap-2">
            <span className="flex items-center gap-1.5 rounded-full border border-line bg-surface-2/60 px-2.5 py-1 text-[9.5px] font-medium text-muted">
              <Phone className="h-3 w-3" /> Voice
            </span>
            <span className="flex items-center gap-1.5 rounded-full border border-line bg-surface-2/60 px-2.5 py-1 text-[9.5px] font-medium text-muted">
              <Video className="h-3 w-3" /> Video
            </span>
            <span className="flex items-center gap-1.5 rounded-full border border-line bg-surface-2/60 px-2.5 py-1 text-[9.5px] font-medium text-muted">
              <MessageCircle className="h-3 w-3" /> Chat
            </span>
          </div>
        </Card>

        <Card className="flex flex-col justify-between bg-surface/45 p-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-xl border border-line bg-surface-2 text-muted">
                <LogOut className="h-3.5 w-3.5" />
              </span>
              <div>
                <h2 className="text-[13.5px] font-semibold">Session</h2>
                <p className="text-[10px] text-faint">Leave when you&apos;re done</p>
              </div>
            </div>
            <p className="mt-4 text-[11px] leading-relaxed text-muted">
              Signing out clears your session cookie on this device. Your
              messages and friends stay exactly where they are.
            </p>
          </div>
          <Button
            variant="danger"
            fullWidth
            loading={signingOut}
            leftIcon={<LogOut className="h-4 w-4" />}
            className="mt-5"
            onClick={() => void signOut()}
          >
            Sign out
          </Button>
        </Card>
      </div>

      <ProfileEditModal open={editOpen} onClose={() => setEditOpen(false)} />
    </div>
  );
}
