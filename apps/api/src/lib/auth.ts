import { SignJWT, jwtVerify } from "jose";
import type { Context, Next } from "hono";

const getSecret = () =>
  new TextEncoder().encode(
    process.env.JWT_SECRET ?? "finora-dev-secret-change-in-production-32ch"
  );

export interface AuthPayload {
  customerId: number;
  email: string;
  isDemo: boolean;
}

export async function signAuthToken(payload: AuthPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(process.env.JWT_EXPIRES_IN ?? "7d")
    .sign(getSecret());
}

export async function verifyAuthToken(token: string): Promise<AuthPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    if (typeof payload.customerId !== "number" || typeof payload.email !== "string") {
      return null;
    }
    return {
      customerId: payload.customerId,
      email: payload.email,
      isDemo: Boolean(payload.isDemo),
    };
  } catch {
    return null;
  }
}

export async function requireAuth(c: Context, next: Next) {
  const authHeader = c.req.header("Authorization");
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!token) {
    return c.json({ error: "Unauthorized: missing bearer token" }, 401);
  }
  const user = await verifyAuthToken(token);
  if (!user) {
    return c.json({ error: "Unauthorized: invalid or expired token" }, 401);
  }
  c.set("user", user);
  await next();
}
