"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ArrowRight, Eye, EyeOff, UserRound } from "lucide-react";
import type { z } from "zod";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/hooks/useAuth";
import { registerSchema } from "@/lib/validations";
import { toast } from "@/store/useAppStore";

type RegisterValues = z.infer<typeof registerSchema>;

export function RegisterForm() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", username: "", email: "", password: "" },
    mode: "onBlur",
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setServerError(null);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!response.ok) {
        throw new Error(data?.error ?? "Could not create your account");
      }
      await refresh();
      toast.success("Account created", "Welcome to mess.");
      router.replace("/dashboard");
      router.refresh();
    } catch (error) {
      setServerError(
        error instanceof Error ? error.message : "Could not create your account",
      );
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-3.5" noValidate>
      <div className="grid gap-3.5 sm:grid-cols-2">
        <Input
          label="Name"
          autoComplete="name"
          placeholder="Aria Chen"
          leftIcon={<UserRound className="h-4 w-4" />}
          error={form.formState.errors.name?.message}
          {...form.register("name")}
        />
        <Input
          label="Username"
          autoComplete="username"
          placeholder="aria.chen"
          leftIcon={<span className="text-[13px] font-semibold">@</span>}
          error={form.formState.errors.username?.message}
          {...form.register("username")}
        />
      </div>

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
        autoComplete="new-password"
        placeholder="At least 8 characters"
        hint="Use 8–72 characters. Passwords are hashed before storage."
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
        {form.formState.isSubmitting ? "Creating account…" : "Create account"}
      </Button>

      <p className="text-center text-[10.5px] leading-relaxed text-faint">
        By continuing you agree to be a decent human in the group chat.
      </p>
    </form>
  );
}
