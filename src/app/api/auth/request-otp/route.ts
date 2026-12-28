import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateOtpCode, hashOtp } from "@/lib/auth";
import { sendOtpEmail } from "@/lib/mailer";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = String(body.email || "")
      .trim()
      .toLowerCase();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    // Simple rate limit: max 1 OTP per 30 seconds per email
    const recent = await prisma.otpToken.findFirst({
      where: {
        email,
        createdAt: { gt: new Date(Date.now() - 30 * 1000) },
      },
      orderBy: { createdAt: "desc" },
    });

    if (recent) {
      return NextResponse.json(
        { error: "Please wait 30 seconds before requesting another code." },
        { status: 429 }
      );
    }

    const code = generateOtpCode();
    const codeHash = hashOtp(code);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await prisma.otpToken.create({
      data: { email, codeHash, expiresAt },
    });

    await sendOtpEmail(email, code);

    const hasMailer = Boolean(
      process.env.RESEND_API_KEY || (process.env.SMTP_USER && process.env.SMTP_PASS)
    );

    return NextResponse.json({
      ok: true,
      message: "6-digit OTP sent to your email.",
      ...(process.env.NODE_ENV !== "production" && !hasMailer ? { devCode: code } : {}),
    });
  } catch (err) {
    console.error("request-otp error:", err);
    return NextResponse.json(
      { error: "Failed to send OTP. Please try again." },
      { status: 500 }
    );
  }
}
