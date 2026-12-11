import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { publicUserSelect } from "@/lib/selects";
import { callCreateSchema } from "@/lib/validations";

export async function GET(request: NextRequest) {
  const session = await getSessionUser(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const calls = await prisma.callLog.findMany({
    where: {
      OR: [{ callerId: session.id }, { receiverId: session.id }],
    },
    include: {
      caller: { select: publicUserSelect },
      receiver: { select: publicUserSelect },
    },
    orderBy: { startedAt: "desc" },
    take: 60,
  });

  return NextResponse.json({ calls });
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

  const parsed = callCreateSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid call" }, { status: 400 });
  }
  if (parsed.data.receiverId === session.id) {
    return NextResponse.json(
      { error: "You can't call yourself" },
      { status: 400 },
    );
  }

  const friendship = await prisma.friendship.findFirst({
    where: {
      status: "accepted",
      OR: [
        { requesterId: session.id, addresseeId: parsed.data.receiverId },
        { requesterId: parsed.data.receiverId, addresseeId: session.id },
      ],
    },
    select: { id: true },
  });
  if (!friendship) {
    return NextResponse.json(
      { error: "You can only call friends" },
      { status: 403 },
    );
  }

  const call = await prisma.callLog.create({
    data: {
      callerId: session.id,
      receiverId: parsed.data.receiverId,
      type: parsed.data.type,
      status: "ringing",
      participants: {
        create: [
          { userId: session.id },
          { userId: parsed.data.receiverId },
        ],
      },
    },
    include: {
      caller: { select: publicUserSelect },
      receiver: { select: publicUserSelect },
    },
  });

  return NextResponse.json({ call }, { status: 201 });
}
