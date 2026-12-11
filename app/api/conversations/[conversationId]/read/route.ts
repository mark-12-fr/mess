import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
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

  const readAt = new Date();
  const [updated] = await Promise.all([
    prisma.message.updateMany({
      where: {
        conversationId,
        senderId: { not: session.id },
        status: { not: "read" },
      },
      data: { status: "read", readAt },
    }),
    prisma.conversationMember.update({
      where: { id: member.id },
      data: { lastReadAt: readAt },
    }),
  ]);

  return NextResponse.json({
    ok: true,
    readAt: readAt.toISOString(),
    count: updated.count,
  });
}
