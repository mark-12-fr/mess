import { AppRuntime } from "@/components/layout/AppRuntime";

export default function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <AppRuntime>{children}</AppRuntime>;
}
