import { SignJWT, jwtVerify } from "jose";
import { authSecret } from "@/lib/secret";

export type SocketUser = {
  id: string;
  name: string;
  username: string;
};

export async function createSocketToken(user: SocketUser) {
  return new SignJWT({ name: user.name, username: user.username })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("2m")
    .setSubject(user.id)
    .setAudience("mess-socket")
    .sign(authSecret());
}

export async function verifySocketToken(
  token: string,
): Promise<SocketUser | null> {
  try {
    const { payload } = await jwtVerify(token, authSecret(), {
      audience: "mess-socket",
    });
    if (typeof payload.sub !== "string") return null;
    return {
      id: payload.sub,
      name: typeof payload.name === "string" ? payload.name : "",
      username: typeof payload.username === "string" ? payload.username : "",
    };
  } catch {
    return null;
  }
}
