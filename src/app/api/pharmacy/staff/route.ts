import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePharmacyMember } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const pharmacyId = String(body.pharmacyId || "");
    const email = String(body.email || "")
      .trim()
      .toLowerCase();
    const staffName = String(body.staffName || "").trim();

    if (!pharmacyId || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Valid pharmacyId and staff email are required." },
        { status: 400 }
      );
    }

    const ownerMembership = await requirePharmacyMember(pharmacyId, ["OWNER"]);

    const staffUser = await prisma.user.upsert({
      where: { email },
      update: {},
      create: { email, name: staffName || null },
    });

    const existing = await prisma.membership.findUnique({
      where: { userId_pharmacyId: { userId: staffUser.id, pharmacyId } },
    });

    if (existing) {
      return NextResponse.json(
        { error: "This user is already a member of your pharmacy." },
        { status: 409 }
      );
    }

    const membership = await prisma.membership.create({
      data: {
        userId: staffUser.id,
        pharmacyId,
        role: "STAFF",
        staffName: staffName || email.split("@")[0],
      },
      include: { user: { select: { id: true, email: true, name: true } } },
    });

    await prisma.auditLog.create({
      data: {
        pharmacyId,
        actorUserId: ownerMembership.userId,
        actorEmail: ownerMembership.user.email,
        action: "STAFF_ADDED",
        details: { staffEmail: email, staffName },
      },
    });

    return NextResponse.json({ ok: true, membership });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Owner access required" }, { status: 403 });
    console.error("POST /api/pharmacy/staff error:", err);
    return NextResponse.json({ error: "Failed to add staff member." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const pharmacyId = searchParams.get("pharmacyId") || "";
    const membershipId = searchParams.get("membershipId") || "";

    if (!pharmacyId || !membershipId) {
      return NextResponse.json({ error: "Missing parameters" }, { status: 400 });
    }

    const ownerMembership = await requirePharmacyMember(pharmacyId, ["OWNER"]);

    const target = await prisma.membership.findUnique({ where: { id: membershipId } });
    if (!target || target.pharmacyId !== pharmacyId || target.role === "OWNER") {
      return NextResponse.json({ error: "Cannot remove this member." }, { status: 400 });
    }

    await prisma.membership.delete({ where: { id: membershipId } });

    await prisma.auditLog.create({
      data: {
        pharmacyId,
        actorUserId: ownerMembership.userId,
        actorEmail: ownerMembership.user.email,
        action: "STAFF_REMOVED",
        details: { membershipId },
      },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Owner access required" }, { status: 403 });
    return NextResponse.json({ error: "Failed to remove staff." }, { status: 500 });
  }
}
