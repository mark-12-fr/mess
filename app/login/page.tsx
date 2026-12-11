import Link from "next/link";
import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Sign in",
};

export default function LoginPage() {
  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Sign in to mess"
      description="Pick up right where you left off. Your people and conversations are exactly where you left them."
      footer={
        <>
          New here?{" "}
          <Link
            href="/register"
            className="font-semibold text-foreground underline decoration-line-strong decoration-2 underline-offset-4 transition hover:decoration-[#dc2743]"
          >
            Create an account
          </Link>
        </>
      }
    >
      <LoginForm />
    </AuthShell>
  );
}
