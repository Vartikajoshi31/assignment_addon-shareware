import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

const SESSION_COOKIE_NAME = "eventflow_session";

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("JWT_SECRET environment variable must be set in production.");
    }
    return new TextEncoder().encode(
      "dev-fallback-secret-change-in-production-32chars"
    );
  }
  return new TextEncoder().encode(secret);
}

export interface OrgSessionPayload {
  orgId: string;
  email: string;
  name: string;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSessionToken(
  payload: OrgSessionPayload
): Promise<string> {
  return new SignJWT({
    orgId: payload.orgId,
    email: payload.email,
    name: payload.name,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecret());
}

export async function verifySessionToken(
  token: string
): Promise<OrgSessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (
      typeof payload.orgId === "string" &&
      typeof payload.email === "string" &&
      typeof payload.name === "string"
    ) {
      return {
        orgId: payload.orgId,
        email: payload.email,
        name: payload.name,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function setSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getSessionOrg(): Promise<OrgSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

/**
 * Verifies the authenticated organization exists in DB and returns it.
 * Used in server components and API routes to enforce tenant isolation.
 */
export async function requireOrganization() {
  const session = await getSessionOrg();
  if (!session) return null;

  const org = await prisma.organization.findUnique({
    where: { id: session.orgId },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      logoUrl: true,
      description: true,
      createdAt: true,
    },
  });

  return org;
}

/**
 * Verifies an event belongs to the currently authenticated organization.
 * Returns null when unauthenticated, not found, or owned by another org.
 */
export async function requireOwnedEvent(eventId: string) {
  const org = await requireOrganization();
  if (!org) return { org: null, event: null };

  const event = await prisma.event.findFirst({
    where: {
      id: eventId,
      organizationId: org.id,
    },
  });

  return { org, event };
}
