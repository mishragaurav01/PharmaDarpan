import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSessionCookie, hashOtp } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = String(body.email || "")
      .trim()
      .toLowerCase();
    const code = String(body.code || "").trim();

    if (!email || !/^\d{6}$/.test(code)) {
      return NextResponse.json(
        { error: "Enter your email and the 6-digit verification code." },
        { status: 400 }
      );
    }

    const token = await prisma.otpToken.findFirst({
      where: {
        email,
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!token || token.codeHash !== hashOtp(code)) {
      return NextResponse.json(
        { error: "Invalid or expired verification code." },
        { status: 401 }
      );
    }

    await prisma.otpToken.update({
      where: { id: token.id },
      data: { usedAt: new Date() },
    });

    const user = await prisma.user.upsert({
      where: { email },
      update: {},
      create: { email },
      include: { memberships: true },
    });

    await createSessionCookie({ userId: user.id, email: user.email });

    return NextResponse.json({
      ok: true,
      hasPharmacy: user.memberships.length > 0,
    });
  } catch (err) {
    console.error("verify-otp error:", err);
    return NextResponse.json(
      { error: "Verification failed. Please try again." },
      { status: 500 }
    );
  }
}
