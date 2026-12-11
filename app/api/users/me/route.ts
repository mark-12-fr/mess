import { NextRequest, NextResponse } from "next/server";
import { createSessionToken, getSessionUser, setSessionCookie } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { selfUserSelect } from "@/lib/selects";
import { profileSchema } from "@/lib/validations";

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.id },
    select: selfUserSelect,
  });
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [friends, conversations, calls, incomingRequests] = await Promise.all([
    prisma.friendship.count({
      where: {
        status: "accepted",
        OR: [{ requesterId: session.id }, { addresseeId: session.id }],
      },
    }),
    prisma.conversationMember.count({ where: { userId: session.id } }),
    prisma.callLog.count({
      where: { OR: [{ callerId: session.id }, { receiverId: session.id }] },
    }),
    prisma.friendship.count({
      where: { addresseeId: session.id, status: "pending" },
    }),
  ]);

  return NextResponse.json({
    user: {
      ...user,
      createdAt: user.createdAt.toISOString(),
      lastSeenAt: user.lastSeenAt.toISOString(),
    },
    stats: { friends, conversations, calls, incomingRequests },
  });
}

export async function PATCH(request: NextRequest) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = profileSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid profile" },
      { status: 400 },
    );
  }

  const username = parsed.data.username.toLowerCase();
  const conflict = await prisma.user.findFirst({
    where: { username, id: { not: session.id } },
    select: { id: true },
  });
  if (conflict) {
    return NextResponse.json(
      { error: "That username is already taken" },
      { status: 409 },
    );
  }

  const user = await prisma.user.update({
    where: { id: session.id },
    data: {
      name: parsed.data.name,
      username,
      bio: parsed.data.bio || null,
    },
    select: selfUserSelect,
  });

  const response = NextResponse.json({
    user: {
      ...user,
      createdAt: user.createdAt.toISOString(),
      lastSeenAt: user.lastSeenAt.toISOString(),
    },
  });

  // Keep the session JWT's display fields in sync with the profile.
  const token = await createSessionToken({
    id: user.id,
    name: user.name,
    username: user.username,
    email: user.email,
  });
  setSessionCookie(response, token);
  return response;
}
