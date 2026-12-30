import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { publicUserSelect } from "@/lib/selects";

export async function GET(request: NextRequest) {
  const session = await getSessionUser(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const query = (request.nextUrl.searchParams.get("q") ?? "").trim();
  if (query.length < 1) {
    return NextResponse.json({ users: [] });
  }
  if (query.length > 40) {
    return NextResponse.json({ users: [] });
  }

  const users = await prisma.user.findMany({
    where: {
      id: { not: session.id },
      OR: [
        { username: { contains: query, mode: "insensitive" } },
        { name: { contains: query, mode: "insensitive" } },
      ],
      // Hide accounts that already blocked you. This app has no block model.
    },
    take: 20,
    select: publicUserSelect,
    orderBy: { username: "asc" },
  });

  const ids = users.map((user) => user.id);
  const friendships =
    ids.length > 0
      ? await prisma.friendship.findMany({
          where: {
            OR: [
              { requesterId: session.id, addresseeId: { in: ids } },
              { requesterId: { in: ids }, addresseeId: session.id },
            ],
          },
        })
      : [];

  const byOtherId = new Map(
    friendships.map((friendship) => {
      const otherId =
        friendship.requesterId === session.id
          ? friendship.addresseeId
          : friendship.requesterId;
      return [otherId, friendship] as const;
    }),
  );

  return NextResponse.json({
    users: users.map((user) => {
      const friendship = byOtherId.get(user.id);
      if (!friendship) return { ...user, relation: null };
      if (friendship.status === "accepted") {
        return {
          ...user,
          relation: {
            id: friendship.id,
            status: "accepted" as const,
            direction: "none" as const,
          },
        };
      }
      return {
        ...user,
        relation: {
          id: friendship.id,
          status: "pending" as const,
          direction:
            friendship.requesterId === session.id
              ? ("outgoing" as const)
              : ("incoming" as const),
        },
      };
    }),
  });
}
