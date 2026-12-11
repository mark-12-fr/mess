"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ArrowRight, Eye, EyeOff, Sparkles } from "lucide-react";
import type { z } from "zod";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/hooks/useAuth";
import { loginSchema } from "@/lib/validations";
import { toast } from "@/store/useAppStore";

type LoginValues = z.infer<typeof loginSchema>;

export function LoginForm() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
    mode: "onBlur",
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setServerError(null);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!response.ok) {
        throw new Error(data?.error ?? "Could not sign you in");
      }
      await refresh();
      toast.success("Welcome back", "Your conversations are waiting.");
      router.replace("/dashboard");
      router.refresh();
    } catch (error) {
      setServerError(
        error instanceof Error ? error.message : "Could not sign you in",
      );
    }
  });

  function fillDemo() {
    form.setValue("email", "aria@mess.app", { shouldValidate: true });
    form.setValue("password", "demo1234", { shouldValidate: true });
    setServerError(null);
    toast.info("Demo account filled", "Press Sign in to explore mess.");
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <Input
        label="Email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        leftIcon={<span className="text-[13px] font-semibold">@</span>}
        error={form.formState.errors.email?.message}
        {...form.register("email")}
      />

      <Input
        label="Password"
        type={showPassword ? "text" : "password"}
        autoComplete="current-password"
        placeholder="Your password"
        leftIcon={<span className="text-[13px]">•••</span>}
        error={form.formState.errors.password?.message}
        rightSlot={
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="grid h-9 w-9 place-items-center rounded-xl text-faint transition hover:bg-surface-3 hover:text-foreground"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        }
        {...form.register("password")}
      />

      {serverError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-500/20 bg-rose-500/10 px-3.5 py-2.5 text-[12px] leading-relaxed text-rose-300"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {serverError}
        </div>
      ) : null}

      <Button
        type="submit"
        size="lg"
        fullWidth
        loading={form.formState.isSubmitting}
        rightIcon={<ArrowRight className="h-4 w-4" />}
        className="mt-1"
      >
        {form.formState.isSubmitting ? "Signing in…" : "Sign in"}
      </Button>

      <button
        type="button"
        onClick={fillDemo}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-line-strong bg-surface-2/30 px-4 py-2.5 text-[11.5px] font-medium text-muted transition hover:border-line-strong hover:bg-surface-2/70 hover:text-foreground"
      >
        <Sparkles className="h-3.5 w-3.5 text-[#e6683c]" />
        Try the demo account
        <span className="text-faint">aria@mess.app · demo1234</span>
      </button>
    </form>
  );
}
