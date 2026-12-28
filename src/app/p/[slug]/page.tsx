import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { PublicPharmacyClient } from "@/components/PublicPharmacyClient";

async function PublicPharmacyLoader({
  paramsPromise,
}: {
  paramsPromise: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await paramsPromise;

  const pharmacy = await prisma.pharmacy.findUnique({
    where: { slug },
    select: {
      id: true,
      slug: true,
      isPublished: true,
      lastStockPublishedAt: true,
      publishedName: true,
      publishedAddress: true,
      publishedPhone: true,
      publishedWhatsapp: true,
      publishedHours: true,
      publishedLogoUrl: true,
      publishedAccentColor: true,
      publishedLicenceNumber: true,
      publishedLicenceCategory: true,
      publishedLicenceHolder: true,
      publishedLicenceValidUpto: true,
      publishedPharmacistName: true,
      publishedPharmacistQual: true,
      publishedPharmacistRegNo: true,
      publishedPharmacistPhotoUrl: true,
    },
  });

  if (!pharmacy || !pharmacy.isPublished || !pharmacy.publishedName) {
    notFound();
  }

  const [totalAvailableCount, initialMedicines] = await Promise.all([
    prisma.medicinePublished.count({
      where: { pharmacyId: pharmacy.id, isAvailable: true },
    }),
    prisma.medicinePublished.findMany({
      where: { pharmacyId: pharmacy.id, isAvailable: true },
      select: {
        id: true,
        name: true,
        saltOrBrand: true,
        manufacturer: true,
        isAvailable: true,
      },
      orderBy: { name: "asc" },
      take: 20,
    }),
  ]);

  return (
    <PublicPharmacyClient
      slug={pharmacy.slug}
      name={pharmacy.publishedName}
      address={pharmacy.publishedAddress || ""}
      phone={pharmacy.publishedPhone || ""}
      whatsapp={pharmacy.publishedWhatsapp}
      hours={pharmacy.publishedHours}
      logoUrl={pharmacy.publishedLogoUrl}
      accentColor={pharmacy.publishedAccentColor}
      licenceNumber={pharmacy.publishedLicenceNumber}
      licenceCategory={pharmacy.publishedLicenceCategory}
      licenceHolder={pharmacy.publishedLicenceHolder}
      licenceValidUpto={pharmacy.publishedLicenceValidUpto}
      pharmacistName={pharmacy.publishedPharmacistName}
      pharmacistQual={pharmacy.publishedPharmacistQual}
      pharmacistRegNo={pharmacy.publishedPharmacistRegNo}
      pharmacistPhotoUrl={pharmacy.publishedPharmacistPhotoUrl}
      lastStockPublishedAt={
        pharmacy.lastStockPublishedAt ? pharmacy.lastStockPublishedAt.toISOString() : null
      }
      totalAvailableCount={totalAvailableCount}
      initialMedicines={initialMedicines}
    />
  );
}

export default function PublicPharmacyPage(props: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#F8F9FB] text-[#444653] text-[14px]">
          Loading pharmacy page...
        </div>
      }
    >
      <PublicPharmacyLoader paramsPromise={props.params} />
    </Suspense>
  );
}
