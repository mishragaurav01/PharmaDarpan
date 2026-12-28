import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePharmacyMember } from "@/lib/auth";
import type { PublicationSource } from "@prisma/client";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const pharmacyId = String(body.pharmacyId || "");
    const sourceType = (body.sourceType || "QUICK_EDIT") as PublicationSource;
    const sourceFileName = body.sourceFileName ? String(body.sourceFileName) : null;

    if (!pharmacyId) {
      return NextResponse.json({ error: "pharmacyId is required." }, { status: 400 });
    }

    const membership = await requirePharmacyMember(pharmacyId, ["OWNER", "STAFF"]);
    const pharmacy = membership.pharmacy;

    // Staff can publish stock, but only Owner can publish profile/licence changes
    const publishProfile =
      membership.role === "OWNER" &&
      (!pharmacy.isPublished || pharmacy.hasUnpublishedProfileChanges);

    const drafts = await prisma.medicineDraft.findMany({
      where: { pharmacyId },
    });

    const totalAvailable = drafts.filter((d) => d.isAvailable).length;
    const totalOutOfStock = drafts.filter((d) => !d.isAvailable).length;
    const now = new Date();

    await prisma.$transaction(async (tx) => {
      // Replace MedicinePublished with clean public-only fields (no internalQty)
      await tx.medicinePublished.deleteMany({ where: { pharmacyId } });

      if (drafts.length > 0) {
        await tx.medicinePublished.createMany({
          data: drafts.map((d) => ({
            pharmacyId,
            name: d.name,
            saltOrBrand: d.saltOrBrand,
            manufacturer: d.manufacturer,
            isAvailable: d.isAvailable,
          })),
        });
      }

      await tx.medicineDraft.updateMany({
        where: { pharmacyId, isDirty: true },
        data: { isDirty: false },
      });

      await tx.pharmacy.update({
        where: { id: pharmacyId },
        data: {
          isPublished: true,
          hasUnpublishedStockChanges: false,
          lastStockPublishedAt: drafts.length > 0 ? now : pharmacy.lastStockPublishedAt,
          ...(publishProfile
            ? {
                hasUnpublishedProfileChanges: false,
                publishedName: pharmacy.draftName,
                publishedAddress: pharmacy.draftAddress,
                publishedPhone: pharmacy.draftPhone,
                publishedWhatsapp: pharmacy.draftWhatsapp,
                publishedHours: pharmacy.draftHours,
                publishedLogoUrl: pharmacy.draftLogoUrl,
                publishedAccentColor: pharmacy.draftAccentColor,
                publishedLicenceNumber: pharmacy.draftLicenceNumber,
                publishedLicenceCategory: pharmacy.draftLicenceCategory,
                publishedLicenceHolder: pharmacy.draftLicenceHolder,
                publishedLicenceValidUpto: pharmacy.draftLicenceValidUpto,
                publishedPharmacistName: pharmacy.draftPharmacistName,
                publishedPharmacistQual: pharmacy.draftPharmacistQual,
                publishedPharmacistRegNo: pharmacy.draftPharmacistRegNo,
                publishedPharmacistPhotoUrl: pharmacy.draftPharmacistPhotoUrl,
              }
            : {}),
        },
      });

      await tx.stockPublication.create({
        data: {
          pharmacyId,
          publishedByUserId: membership.userId,
          publishedByName: membership.staffName || membership.user.email.split("@")[0],
          sourceType,
          sourceFileName,
          totalAvailable,
          totalOutOfStock,
        },
      });

      await tx.auditLog.create({
        data: {
          pharmacyId,
          actorUserId: membership.userId,
          actorEmail: membership.user.email,
          action: "PHARMACY_PUBLISHED",
          details: { sourceType, totalAvailable, totalOutOfStock, publishProfile },
        },
      });
    });

    return NextResponse.json({
      ok: true,
      totalAvailable,
      totalOutOfStock,
      publishedAt: now.toISOString(),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    console.error("POST /api/pharmacy/publish error:", err);
    return NextResponse.json({ error: "Failed to publish changes." }, { status: 500 });
  }
}
