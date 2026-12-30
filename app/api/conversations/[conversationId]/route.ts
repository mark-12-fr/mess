import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { publicUserSelect } from "@/lib/selects";
import { decryptText } from "@/lib/crypto";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ conversationId: string }> },
) {
  const session = await getSessionUser(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { conversationId } = await context.params;
  const member = await prisma.conversationMember.findUnique({
    where: {
      conversationId_userId: { conversationId, userId: session.id },
    },
  });
  if (!member) {
    return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
  }

  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    include: {
      members: { include: { user: { select: publicUserSelect } } },
      messages: {
        orderBy: { createdAt: "desc" },
        take: 150,
        select: {
          id: true,
          conversationId: true,
          senderId: true,
          body: true,
          status: true,
          readAt: true,
          createdAt: true,
        },
      },
    },
  });

  if (!conversation) {
    return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
  }

  return NextResponse.json({
    conversation: {
      ...conversation,
      messages: [...conversation.messages]
        .reverse()
        .map((message) => ({ ...message, body: decryptText(message.body) })),
    },
  });
}
