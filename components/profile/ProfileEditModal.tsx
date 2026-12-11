"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, AtSign, Check, UserRound } from "lucide-react";
import type { z } from "zod";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { useAuth } from "@/hooks/useAuth";
import { profileSchema } from "@/lib/validations";
import { toast } from "@/store/useAppStore";
import type { AuthUser } from "@/types";

type ProfileInput = z.input<typeof profileSchema>;
type ProfileValues = z.output<typeof profileSchema>;

export function ProfileEditModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { user, setUser } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<ProfileInput, unknown, ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name ?? "",
      username: user?.username ?? "",
      bio: user?.bio ?? "",
    },
    mode: "onBlur",
  });

  useEffect(() => {
    if (!open || !user) return;
    setServerError(null);
    form.reset({
      name: user.name,
      username: user.username,
      bio: user.bio ?? "",
    });
  }, [form, open, user]);

  const bio = form.watch("bio") ?? "";

  const onSubmit = form.handleSubmit(async (values) => {
    setServerError(null);
    try {
      const response = await fetch("/api/users/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = (await response.json().catch(() => null)) as {
        user?: AuthUser;
        error?: string;
      } | null;
      if (!response.ok || !data?.user) {
        throw new Error(data?.error ?? "Could not update your profile");
      }
      setUser(data.user);
      toast.success("Profile updated", "Your details are saved.");
      onClose();
    } catch (error) {
      setServerError(
        error instanceof Error ? error.message : "Could not update your profile",
      );
    }
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Edit profile"
      description="How you show up across conversations, friends and calls."
      size="md"
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Input
          label="Display name"
          autoComplete="name"
          placeholder="Your name"
          leftIcon={<UserRound className="h-4 w-4" />}
          error={form.formState.errors.name?.message}
          {...form.register("name")}
        />

        <Input
          label="Username"
          autoComplete="username"
          placeholder="your.username"
          leftIcon={<AtSign className="h-4 w-4" />}
          error={form.formState.errors.username?.message}
          {...form.register("username")}
        />

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="profile-bio"
              className="block text-[13px] font-medium text-muted"
            >
              Bio
            </label>
            <span className="text-[10px] tabular-nums text-faint">
              {bio.length} / 160
            </span>
          </div>
          <textarea
            id="profile-bio"
            rows={3}
            maxLength={160}
            placeholder="A short line about you…"
            aria-invalid={Boolean(form.formState.errors.bio)}
            className="w-full resize-none rounded-2xl border border-line bg-surface-2/70 px-4 py-3 text-[13.5px] leading-relaxed text-foreground placeholder:text-faint transition focus:border-line-strong focus:bg-surface-2 focus:outline-none"
            {...form.register("bio")}
          />
          {form.formState.errors.bio?.message ? (
            <p className="text-xs text-danger">
              {form.formState.errors.bio.message}
            </p>
          ) : null}
        </div>

        {serverError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-500/20 bg-rose-500/10 px-3.5 py-2.5 text-[12px] leading-relaxed text-rose-300"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {serverError}
          </div>
        ) : null}

        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <Button variant="ghost" onClick={onClose} type="button">
            Cancel
          </Button>
          <Button
            type="submit"
            loading={form.formState.isSubmitting}
            leftIcon={<Check className="h-4 w-4" />}
          >
            Save changes
          </Button>
        </div>
      </form>
    </Modal>
  );
}
