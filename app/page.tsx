import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";

export const instant = false;

export default async function Home() {
  const user = await getSessionUser();
  redirect(user ? "/dashboard" : "/login");
}
