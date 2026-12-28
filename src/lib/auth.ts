import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import crypto from "node:crypto";
import { prisma } from "./prisma";
import type { MemberRole } from "@prisma/client";

const SESSION_COOKIE = "pharmadarpan_session";

function getSecretKey() {
  const secret =
    process.env.AUTH_SECRET || "dev-only-pharmadarpan-secret-change-in-production";
  return new TextEncoder().encode(secret);
}

export interface SessionPayload {
  userId: string;
  email: string;
}

export function hashOtp(code: string): string {
  return crypto.createHash("sha256").update(code).digest("hex");
}

export function generateOtpCode(): string {
  return String(crypto.randomInt(100000, 999999));
}

export async function createSessionCookie(payload: SessionPayload) {
  const token = await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("14d")
    .sign(getSecretKey());

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: Boolean(process.env.NEXT_PUBLIC_APP_URL?.startsWith("https://")),
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export async function getSession(): Promise<SessionPayload | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE)?.value;
    if (!token) return null;

    const { payload } = await jwtVerify(token, getSecretKey());
    if (typeof payload.userId !== "string" || typeof payload.email !== "string") {
      return null;
    }
    return { userId: payload.userId, email: payload.email };
  } catch {
    return null;
  }
}

export async function getCurrentUserWithPharmacy() {
  const session = await getSession();
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    include: {
      memberships: {
        include: { pharmacy: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!user) return null;
  return user;
}

export async function requirePharmacyMember(
  pharmacyId: string,
  allowedRoles: MemberRole[] = ["OWNER", "STAFF"]
) {
  const session = await getSession();
  if (!session) {
    throw new Error("UNAUTHORIZED");
  }

  const membership = await prisma.membership.findUnique({
    where: {
      userId_pharmacyId: {
        userId: session.userId,
        pharmacyId,
      },
    },
    include: { user: true, pharmacy: true },
  });

  if (!membership || !allowedRoles.includes(membership.role)) {
    throw new Error("FORBIDDEN");
  }

  return membership;
}
