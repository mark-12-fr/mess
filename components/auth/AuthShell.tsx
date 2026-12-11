import Link from "next/link";
import {
  Check,
  LockKeyhole,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
  Video,
} from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Logo } from "@/components/ui/Logo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

const currentYear = new Date().getFullYear();

const features = [
  {
    icon: MessageCircle,
    title: "Real-time 1:1 chat",
    description: "Typing indicators, read receipts and presence, instantly.",
  },
  {
    icon: Video,
    title: "Peer-to-peer calls",
    description: "Voice and video over WebRTC. No middleman recording.",
  },
  {
    icon: ShieldCheck,
    title: "Self-hosted",
    description: "Your data, your database, your server. Full stop.",
  },
];

export function AuthShell({
  eyebrow,
  title,
  description,
  children,
  footer,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <main className="auth-canvas relative flex min-h-dvh flex-col overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 top-1/4 h-96 w-96 rounded-full bg-[#f09433] opacity-[0.07] blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 bottom-0 h-[420px] w-[420px] rounded-full bg-[#bc1888] opacity-[0.09] blur-[130px]"
      />
      <div aria-hidden="true" className="dot-grid absolute inset-0 opacity-[0.12]" />

      <header className="relative z-10 flex items-center justify-between px-5 py-5 sm:px-8 sm:py-6">
        <Link
          href="/"
          aria-label="mess home"
          className="transition-transform duration-200 hover:scale-[1.02] active:scale-95"
        >
          <Logo size="md" showWordmark />
        </Link>
        <div className="flex items-center gap-2.5">
          <span className="hidden items-center gap-1.5 rounded-full border border-line bg-surface-2/50 px-3 py-1.5 text-[10px] font-medium tracking-[0.06em] text-faint sm:flex">
            <LockKeyhole className="h-3 w-3" />
            Self-hosted
          </span>
          <ThemeToggle />
        </div>
      </header>

      <div className="relative z-10 mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-5 pb-10 pt-2 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
        <section className="hidden min-w-0 lg:block">
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface-2/50 px-3 py-1.5 text-[10px] font-semibold tracking-[0.16em] text-muted uppercase">
            <Sparkles className="h-3 w-3 text-[#e6683c]" />
            Private by design
          </span>
          <h1 className="mt-6 max-w-lg text-balance text-[46px] font-semibold leading-[1.02] tracking-[-0.05em]">
            Closer than a text.
            <br />
            <span className="text-muted">Lighter than a feed.</span>
          </h1>
          <p className="mt-5 max-w-md text-[14px] leading-relaxed text-muted">
            mess is a calm, focused place for the people who matter. Chat in
            real time, see who&apos;s around, and jump into a call without
            leaving the conversation.
          </p>

          <div className="relative mt-10 max-w-md">
            <div className="ig-gradient absolute -inset-3 rounded-[30px] opacity-[0.11] blur-2xl" />
            <div className="glass-strong relative overflow-hidden rounded-[26px] border border-line p-4 shadow-glass">
              <div className="flex items-center gap-3 border-b border-line pb-3.5">
                <Avatar
                  name="Noah Brooks"
                  username="noah.brooks"
                  size="md"
                  status="online"
                  showStatus
                  ring
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold">Noah Brooks</p>
                  <p className="flex items-center gap-1.5 text-[11px] text-emerald-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    Active now
                  </p>
                </div>
                <span className="grid h-9 w-9 place-items-center rounded-full border border-line bg-surface-2/70 text-muted">
                  <Phone className="h-3.5 w-3.5" />
                </span>
                <span className="grid h-9 w-9 place-items-center rounded-full border border-line bg-surface-2/70 text-muted">
                  <Video className="h-3.5 w-3.5" />
                </span>
              </div>
              <div className="space-y-2.5 pt-4">
                <div className="flex">
                  <div className="max-w-[80%] rounded-2xl rounded-bl-md border border-line bg-surface-2 px-3.5 py-2 text-[12px] leading-relaxed text-foreground">
                    The new build is live. Call in five?
                  </div>
                </div>
                <div className="flex justify-end">
                  <div className="max-w-[80%] rounded-2xl rounded-br-md bg-foreground px-3.5 py-2 text-[12px] leading-relaxed text-background">
                    Already here. Sending the link now.
                    <span className="mt-1 flex items-center justify-end gap-1 text-[9px] opacity-55">
                      10:42 <Check className="h-3 w-3" />
                      <Check className="-ml-2 h-3 w-3" />
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 pt-0.5 text-[10px] text-faint">
                  <span className="flex gap-1">
                    <span className="animate-typing-dot h-1.5 w-1.5 rounded-full bg-faint" />
                    <span
                      className="animate-typing-dot h-1.5 w-1.5 rounded-full bg-faint"
                      style={{ animationDelay: "160ms" }}
                    />
                    <span
                      className="animate-typing-dot h-1.5 w-1.5 rounded-full bg-faint"
                      style={{ animationDelay: "320ms" }}
                    />
                  </span>
                  Noah is typing…
                </div>
              </div>
            </div>

            <div className="glass-strong absolute -bottom-8 -right-5 flex items-center gap-3 rounded-2xl border border-line px-4 py-3 shadow-glass">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-500/12 text-emerald-400">
                <Phone className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[11px] font-semibold">Incoming call</p>
                <p className="text-[10px] text-faint">Peer-to-peer · 00:14</p>
              </div>
            </div>
          </div>

          <div className="mt-16 grid gap-4 sm:grid-cols-3">
            {features.map(({ icon: Icon, title: featureTitle, description: copy }) => (
              <div key={featureTitle} className="min-w-0">
                <span className="grid h-9 w-9 place-items-center rounded-xl border border-line bg-surface-2/60 text-muted">
                  <Icon className="h-4 w-4" />
                </span>
                <p className="mt-3 text-[12px] font-semibold">{featureTitle}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-faint">{copy}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto w-full max-w-[440px] lg:mx-0">
          <div className="glass-strong relative overflow-hidden rounded-[30px] border border-line p-6 shadow-glass sm:p-8">
            <div
              aria-hidden="true"
              className="ig-gradient absolute inset-x-0 top-0 h-[2.5px] opacity-90"
            />
            <div
              aria-hidden="true"
              className="ig-gradient pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full opacity-[0.08] blur-3xl"
            />
            <p className="relative text-[10px] font-semibold tracking-[0.18em] text-faint uppercase">
              {eyebrow}
            </p>
            <h2 className="relative mt-2 text-balance text-[28px] font-semibold leading-tight tracking-[-0.04em]">
              {title}
            </h2>
            <p className="relative mt-2 text-[13px] leading-relaxed text-muted">
              {description}
            </p>
            <div className="relative mt-7">{children}</div>
            {footer ? (
              <div className="relative mt-6 border-t border-line pt-5 text-center text-[12.5px] text-muted">
                {footer}
              </div>
            ) : null}
          </div>
          <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-[10.5px] text-faint">
            <ShieldCheck className="h-3 w-3" />
            Session cookies, hashed passwords, and peer-to-peer media.
          </p>
        </section>
      </div>

      <footer className="relative z-10 flex flex-col items-center justify-between gap-2 px-5 pb-5 text-[10px] text-faint sm:flex-row sm:px-8">
        <span>© {currentYear} mess. Built for the people you keep close.</span>
        <span className="hidden items-center gap-1.5 sm:flex">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          Signaling ready
        </span>
      </footer>
    </main>
  );
}
