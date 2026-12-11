import { NextResponse } from "next/server";
import { clearSessionCookie, getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST() {
  const session = await getSessionUser();
  if (session) {
    await prisma.user
      .update({
        where: { id: session.id },
        data: { status: "offline", lastSeenAt: new Date() },
      })
      .catch(() => undefined);
  }
  const response = NextResponse.json({ ok: true });
  clearSessionCookie(response);
  return response;
}
