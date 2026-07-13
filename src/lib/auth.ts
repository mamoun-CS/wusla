import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
export type Session = { id: string; name: string; role: "ADMIN" | "EMPLOYEE" };
export const SESSION_COOKIE = "internet_service_session";
const secret = new TextEncoder().encode(
  process.env.AUTH_SECRET || "development-only-change-me",
);
export async function signSession(s: Session) {
  return new SignJWT(s)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(secret);
}
export async function session() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    return (await jwtVerify(token, secret)).payload as unknown as Session;
  } catch {
    return null;
  }
}
export async function requireUser(role?: "ADMIN") {
  const s = await session();
  if (!s || (role && s.role !== role)) throw new Error("UNAUTHORIZED");
  return s;
}
