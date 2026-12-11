import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { createSessionToken, setSessionCookie } from "@/lib/auth";
import { registerSchema } from "@/lib/validations";

export async function POST(request: NextRequest) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = registerSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid details" },
      { status: 400 },
    );
  }

  const email = parsed.data.email.toLowerCase();
  const username = parsed.data.username.toLowerCase();

  const exists = await prisma.user.findFirst({
    where: { OR: [{ email }, { username }] },
    select: { email: true, username: true },
  });
  if (exists) {
    return NextResponse.json(
      {
        error:
          exists.email === email
            ? "An account with this email already exists"
            : "That username is already taken",
      },
      { status: 409 },
    );
  }

  const user = await prisma.user.create({
    data: {
      name: parsed.data.name.trim(),
      username,
      email,
      passwordHash: await hashPassword(parsed.data.password),
      status: "online",
      lastSeenAt: new Date(),
    },
  });

  const token = await createSessionToken({
    id: user.id,
    name: user.name,
    username: user.username,
    email: user.email,
  });

  const response = NextResponse.json(
    {
      user: {
        id: user.id,
        name: user.name,
        username: user.username,
        email: user.email,
        avatarUrl: user.avatarUrl,
        bio: user.bio,
        status: "online",
        createdAt: user.createdAt.toISOString(),
      },
    },
    { status: 201 },
  );
  setSessionCookie(response, token);
  return response;
}
