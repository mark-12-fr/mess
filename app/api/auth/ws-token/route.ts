import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { createSocketToken } from "@/lib/ws-token";

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const token = await createSocketToken({
    id: session.id,
    name: session.name,
    username: session.username,
  });
  return NextResponse.json({ token });
}
