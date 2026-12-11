import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { publicUserSelect } from "@/lib/selects";
import { friendRequestSchema } from "@/lib/validations";

export async function GET(request: NextRequest) {
  const session = await getSessionUser(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const friendships = await prisma.friendship.findMany({
    where: {
      OR: [{ requesterId: session.id }, { addresseeId: session.id }],
    },
    include: {
      requester: { select: publicUserSelect },
      addressee: { select: publicUserSelect },
    },
    orderBy: { updatedAt: "desc" },
  });

  const friends = friendships
    .filter((friendship) => friendship.status === "accepted")
    .map((friendship) => {
      const user =
        friendship.requesterId === session.id
          ? friendship.addressee
          : friendship.requester;
      return {
        friendshipId: friendship.id,
        user,
        online: user.status === "online",
      };
    })
    .sort((a, b) => {
      if (a.online !== b.online) return a.online ? -1 : 1;
      return a.user.name.localeCompare(b.user.name);
    });

  const incoming = friendships
    .filter(
      (friendship) =>
        friendship.status === "pending" &&
        friendship.addresseeId === session.id,
    )
    .map((friendship) => ({
      id: friendship.id,
      createdAt: friendship.createdAt.toISOString(),
      user: friendship.requester,
    }));

  const outgoing = friendships
    .filter(
      (friendship) =>
        friendship.status === "pending" &&
        friendship.requesterId === session.id,
    )
    .map((friendship) => ({
      id: friendship.id,
      createdAt: friendship.createdAt.toISOString(),
      user: friendship.addressee,
    }));

  return NextResponse.json({ friends, incoming, outgoing });
}

export async function POST(request: NextRequest) {
  const session = await getSessionUser(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = friendRequestSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ error: "Choose a person" }, { status: 400 });
  }
  if (parsed.data.userId === session.id) {
    return NextResponse.json(
      { error: "You cannot add yourself" },
      { status: 400 },
    );
  }

  const target = await prisma.user.findUnique({
    where: { id: parsed.data.userId },
    select: { id: true },
  });
  if (!target) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const existing = await prisma.friendship.findFirst({
    where: {
      OR: [
        { requesterId: session.id, addresseeId: target.id },
        { requesterId: target.id, addresseeId: session.id },
      ],
    },
  });

  if (existing) {
    if (existing.status === "accepted") {
      return NextResponse.json(
        { error: "You're already friends", accepted: true },
        { status: 409 },
      );
    }
    if (existing.addresseeId === session.id) {
      const accepted = await prisma.friendship.update({
        where: { id: existing.id },
        data: { status: "accepted" },
      });
      return NextResponse.json({ friendship: accepted, status: "accepted" });
    }
    return NextResponse.json(
      { error: "Friend request already sent", status: "pending" },
      { status: 409 },
    );
  }

  const friendship = await prisma.friendship.create({
    data: { requesterId: session.id, addresseeId: target.id },
  });

  return NextResponse.json(
    { friendship, status: "pending" },
    { status: 201 },
  );
}
