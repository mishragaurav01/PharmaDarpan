import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePharmacyMember } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const pharmacyId = searchParams.get("pharmacyId") || "";
    const q = (searchParams.get("q") || "").trim();
    const page = Math.max(1, Number(searchParams.get("page") || 1));
    const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") || 25)));

    if (!pharmacyId) {
      return NextResponse.json({ error: "pharmacyId is required" }, { status: 400 });
    }

    await requirePharmacyMember(pharmacyId, ["OWNER", "STAFF"]);

    const where = {
      pharmacyId,
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" as const } },
              { saltOrBrand: { contains: q, mode: "insensitive" as const } },
              { manufacturer: { contains: q, mode: "insensitive" as const } },
            ],
          }
        : {}),
    };

    const [items, total, dirtyCount, pharmacy] = await Promise.all([
      prisma.medicineDraft.findMany({
        where,
        orderBy: [{ isDirty: "desc" }, { name: "asc" }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.medicineDraft.count({ where }),
      prisma.medicineDraft.count({ where: { pharmacyId, isDirty: true } }),
      prisma.pharmacy.findUnique({
        where: { id: pharmacyId },
        select: {
          hasUnpublishedStockChanges: true,
          columnMapping: true,
          lastStockPublishedAt: true,
        },
      }),
    ]);

    return NextResponse.json({
      items,
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      dirtyCount,
      hasUnpublishedStockChanges: pharmacy?.hasUnpublishedStockChanges ?? false,
      columnMapping: pharmacy?.columnMapping ?? null,
      lastStockPublishedAt: pharmacy?.lastStockPublishedAt ?? null,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to load stock" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const pharmacyId = String(body.pharmacyId || "");
    const name = String(body.name || "").trim();
    const saltOrBrand = body.saltOrBrand ? String(body.saltOrBrand).trim() : null;
    const manufacturer = body.manufacturer ? String(body.manufacturer).trim() : null;
    const isAvailable = body.isAvailable !== false;

    if (!pharmacyId || !name) {
      return NextResponse.json(
        { error: "pharmacyId and medicine name are required." },
        { status: 400 }
      );
    }

    const membership = await requirePharmacyMember(pharmacyId, ["OWNER", "STAFF"]);

    const item = await prisma.medicineDraft.upsert({
      where: { pharmacyId_name: { pharmacyId, name } },
      update: { saltOrBrand, manufacturer, isAvailable, isDirty: true },
      create: { pharmacyId, name, saltOrBrand, manufacturer, isAvailable, isDirty: true },
    });

    await prisma.pharmacy.update({
      where: { id: pharmacyId },
      data: { hasUnpublishedStockChanges: true },
    });

    await prisma.auditLog.create({
      data: {
        pharmacyId,
        actorUserId: membership.userId,
        actorEmail: membership.user.email,
        action: "STOCK_DRAFT_ADD_EDIT",
        details: { name, isAvailable },
      },
    });

    return NextResponse.json({ ok: true, item });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to save medicine" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const pharmacyId = String(body.pharmacyId || "");
    const medicineId = String(body.medicineId || "");
    const isAvailable = Boolean(body.isAvailable);

    if (!pharmacyId || !medicineId) {
      return NextResponse.json({ error: "Missing parameters" }, { status: 400 });
    }

    await requirePharmacyMember(pharmacyId, ["OWNER", "STAFF"]);

    const existing = await prisma.medicineDraft.findUnique({ where: { id: medicineId } });
    if (!existing || existing.pharmacyId !== pharmacyId) {
      return NextResponse.json({ error: "Medicine not found" }, { status: 404 });
    }

    const updated = await prisma.medicineDraft.update({
      where: { id: medicineId },
      data: { isAvailable, isDirty: true },
    });

    await prisma.pharmacy.update({
      where: { id: pharmacyId },
      data: { hasUnpublishedStockChanges: true },
    });

    return NextResponse.json({ ok: true, item: updated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to update medicine" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const pharmacyId = searchParams.get("pharmacyId") || "";
    if (!pharmacyId) {
      return NextResponse.json({ error: "pharmacyId is required" }, { status: 400 });
    }

    const membership = await requirePharmacyMember(pharmacyId, ["OWNER", "STAFF"]);

    // Discard draft stock changes by restoring from MedicinePublished
    const published = await prisma.medicinePublished.findMany({
      where: { pharmacyId },
    });

    await prisma.$transaction([
      prisma.medicineDraft.deleteMany({ where: { pharmacyId } }),
      ...(published.length > 0
        ? [
            prisma.medicineDraft.createMany({
              data: published.map((m) => ({
                pharmacyId,
                name: m.name,
                saltOrBrand: m.saltOrBrand,
                manufacturer: m.manufacturer,
                isAvailable: m.isAvailable,
                isDirty: false,
              })),
            }),
          ]
        : []),
      prisma.pharmacy.update({
        where: { id: pharmacyId },
        data: { hasUnpublishedStockChanges: false },
      }),
      prisma.auditLog.create({
        data: {
          pharmacyId,
          actorUserId: membership.userId,
          actorEmail: membership.user.email,
          action: "STOCK_DRAFT_DISCARDED",
        },
      }),
    ]);

    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ error: "Failed to discard draft" }, { status: 500 });
  }
}
