import { redirect } from "next/navigation";

export default async function FriendsPage({
  searchParams,
}: {
  searchParams: Promise<{
    tab?: string | string[];
    q?: string | string[];
  }>;
}) {
  const params = await searchParams;
  const tab = Array.isArray(params.tab) ? params.tab[0] : params.tab;
  const q = Array.isArray(params.q) ? params.q[0] : params.q;

  const target = new URLSearchParams();
  target.set("tab", tab === "requests" || tab === "discover" ? tab : "friends");
  if (q) target.set("q", q);

  redirect(`/dashboard?${target.toString()}`);
}
