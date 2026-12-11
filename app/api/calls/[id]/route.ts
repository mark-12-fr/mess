import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { callUpdateSchema } from "@/lib/validations";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getSessionUser(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = callUpdateSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const call = await prisma.callLog.findUnique({ where: { id } });
  if (
    !call ||
    (call.callerId !== session.id && call.receiverId !== session.id)
  ) {
    return NextResponse.json({ error: "Call not found" }, { status: 404 });
  }

  const status = parsed.data.status;
  const now = new Date();
  const answeredAt =
    status === "answered"
      ? now
      : call.answeredAt ??
        (status === "ended" ? call.startedAt : undefined);
  const endedAt =
    status === "ended" || status === "declined" || status === "missed" || status === "cancelled"
      ? now
      : undefined;
  const duration =
    endedAt && answeredAt
      ? Math.max(
          0,
          Math.round((endedAt.getTime() - answeredAt.getTime()) / 1000),
        )
      : undefined;

  const updated = await prisma.callLog.update({
    where: { id },
    data: {
      status,
      ...(status === "answered" ? { answeredAt: now } : {}),
      ...(endedAt ? { endedAt } : {}),
      ...(duration !== undefined ? { duration } : {}),
    },
  });

  return NextResponse.json({ call: updated });
}
