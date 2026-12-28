import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession, requirePharmacyMember } from "@/lib/auth";
import { slugifyStoreName } from "@/lib/theme";

async function generateUniqueSlug(name: string): Promise<string> {
  const base = slugifyStoreName(name);
  let candidate = base;
  let counter = 1;
  while (await prisma.pharmacy.findUnique({ where: { slug: candidate } })) {
    counter += 1;
    candidate = `${base}-${counter}`;
  }
  return candidate;
}

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const membership = await prisma.membership.findFirst({
    where: { userId: session.userId },
    include: {
      pharmacy: {
        include: {
          publications: { orderBy: { createdAt: "desc" }, take: 5 },
          memberships: {
            include: { user: { select: { id: true, email: true, name: true } } },
            orderBy: { createdAt: "asc" },
          },
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  if (!membership) {
    return NextResponse.json({ pharmacy: null });
  }

  const [draftAvailableCount, publishedAvailableCount] = await Promise.all([
    prisma.medicineDraft.count({
      where: { pharmacyId: membership.pharmacyId, isAvailable: true },
    }),
    prisma.medicinePublished.count({
      where: { pharmacyId: membership.pharmacyId, isAvailable: true },
    }),
  ]);

  return NextResponse.json({
    role: membership.role,
    pharmacy: membership.pharmacy,
    draftAvailableCount,
    publishedAvailableCount,
  });
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const draftName = String(body.draftName || "").trim();
    const draftAddress = String(body.draftAddress || "").trim();
    const draftPhone = String(body.draftPhone || "").trim();

    if (!draftName || !draftAddress || !draftPhone) {
      return NextResponse.json(
        { error: "Pharmacy name, address, and contact number are required." },
        { status: 400 }
      );
    }

    const slug = await generateUniqueSlug(draftName);

    const pharmacy = await prisma.pharmacy.create({
      data: {
        slug,
        hasUnpublishedProfileChanges: true,
        draftName,
        draftAddress,
        draftPhone,
        draftWhatsapp: body.draftWhatsapp ? String(body.draftWhatsapp).trim() : draftPhone,
        draftHours: body.draftHours ? String(body.draftHours).trim() : "9:00 AM – 10:00 PM",
        draftLogoUrl: body.draftLogoUrl || null,
        draftAccentColor: body.draftAccentColor || "indigo",
        draftLicenceNumber: body.draftLicenceNumber ? String(body.draftLicenceNumber).trim() : null,
        draftLicenceCategory: body.draftLicenceCategory
          ? String(body.draftLicenceCategory).trim()
          : "Form 20 & Form 21 (Retail)",
        draftLicenceHolder: body.draftLicenceHolder ? String(body.draftLicenceHolder).trim() : null,
        draftLicenceValidUpto: body.draftLicenceValidUpto
          ? String(body.draftLicenceValidUpto).trim()
          : null,
        draftLicenceDocKey: body.draftLicenceDocKey || null,
        draftPharmacistName: body.draftPharmacistName
          ? String(body.draftPharmacistName).trim()
          : null,
        draftPharmacistQual: body.draftPharmacistQual
          ? String(body.draftPharmacistQual).trim()
          : null,
        draftPharmacistRegNo: body.draftPharmacistRegNo
          ? String(body.draftPharmacistRegNo).trim()
          : null,
        draftPharmacistPhotoUrl: body.draftPharmacistPhotoUrl || null,
        draftPharmacistConsent: Boolean(body.draftPharmacistConsent),
        memberships: {
          create: {
            userId: session.userId,
            role: "OWNER",
          },
        },
        auditLogs: {
          create: {
            actorUserId: session.userId,
            actorEmail: session.email,
            action: "PHARMACY_CREATED",
            details: { slug, draftName },
          },
        },
      },
    });

    return NextResponse.json({ ok: true, pharmacy });
  } catch (err) {
    console.error("POST /api/pharmacy error:", err);
    return NextResponse.json({ error: "Failed to create pharmacy." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const pharmacyId = String(body.pharmacyId || "");
    if (!pharmacyId) {
      return NextResponse.json({ error: "pharmacyId is required." }, { status: 400 });
    }

    const membership = await requirePharmacyMember(pharmacyId, ["OWNER"]);

    const data: Record<string, unknown> = {
      hasUnpublishedProfileChanges: true,
    };

    const allowedFields = [
      "draftName",
      "draftAddress",
      "draftPhone",
      "draftWhatsapp",
      "draftHours",
      "draftLogoUrl",
      "draftAccentColor",
      "draftLicenceNumber",
      "draftLicenceCategory",
      "draftLicenceHolder",
      "draftLicenceValidUpto",
      "draftLicenceDocKey",
      "draftPharmacistName",
      "draftPharmacistQual",
      "draftPharmacistRegNo",
      "draftPharmacistPhotoUrl",
      "draftPharmacistConsent",
    ];

    for (const key of allowedFields) {
      if (key in body) {
        data[key] = body[key];
      }
    }

    const pharmacy = await prisma.pharmacy.update({
      where: { id: pharmacyId },
      data,
    });

    await prisma.auditLog.create({
      data: {
        pharmacyId,
        actorUserId: membership.userId,
        actorEmail: membership.user.email,
        action: "PROFILE_DRAFT_UPDATED",
        details: { updatedFields: Object.keys(data) },
      },
    });

    return NextResponse.json({ ok: true, pharmacy });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Owner access required" }, { status: 403 });
    console.error("PATCH /api/pharmacy error:", err);
    return NextResponse.json({ error: "Failed to update pharmacy." }, { status: 500 });
  }
}
