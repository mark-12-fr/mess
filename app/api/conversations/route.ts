import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { publicUserSelect } from "@/lib/selects";
import { conversationCreateSchema } from "@/lib/validations";
import { decryptText } from "@/lib/crypto";

export async function GET(request: NextRequest) {
  const session = await getSessionUser(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const conversations = await prisma.conversation.findMany({
    where: { members: { some: { userId: session.id } } },
    include: {
      members: { include: { user: { select: publicUserSelect } } },
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,
        include: {
          sender: { select: publicUserSelect },
        },
      },
      _count: {
        select: {
          messages: {
            where: {
              senderId: { not: session.id },
              status: { not: "read" },
            },
          },
        },
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  return NextResponse.json({
    conversations: conversations.map((conversation) => ({
      ...conversation,
      messages: conversation.messages.map((message) => ({
        ...message,
        body: decryptText(message.body),
      })),
    })),
  });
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

  const parsed = conversationCreateSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ error: "Choose a person" }, { status: 400 });
  }
  if (parsed.data.userId === session.id) {
    return NextResponse.json(
      { error: "You can't message yourself" },
      { status: 400 },
    );
  }

  const friendship = await prisma.friendship.findFirst({
    where: {
      status: "accepted",
      OR: [
        { requesterId: session.id, addresseeId: parsed.data.userId },
        { requesterId: parsed.data.userId, addresseeId: session.id },
      ],
    },
  });
  if (!friendship) {
    return NextResponse.json(
      { error: "Add each other as friends before chatting" },
      { status: 403 },
    );
  }

  const existing = await prisma.conversation.findFirst({
    where: {
      AND: [
        { members: { some: { userId: session.id } } },
        { members: { some: { userId: parsed.data.userId } } },
        { members: { every: { userId: { in: [session.id, parsed.data.userId] } } } },
      ],
    },
    include: {
      members: { include: { user: { select: publicUserSelect } } },
    },
  });
  if (existing) {
    return NextResponse.json({ conversation: existing });
  }

  const conversation = await prisma.conversation.create({
    data: {
      members: {
        create: [{ userId: session.id }, { userId: parsed.data.userId }],
      },
    },
    include: {
      members: { include: { user: { select: publicUserSelect } } },
    },
  });

  return NextResponse.json({ conversation }, { status: 201 });
}
