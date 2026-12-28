import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();
  const letter = (searchParams.get("letter") || "").trim();
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const limit = 20;

  const pharmacy = await prisma.pharmacy.findUnique({
    where: { slug },
    select: { id: true, isPublished: true },
  });

  if (!pharmacy || !pharmacy.isPublished) {
    return NextResponse.json({ error: "Pharmacy not found" }, { status: 404 });
  }

  const where = {
    pharmacyId: pharmacy.id,
    isAvailable: true,
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" as const } },
            { saltOrBrand: { contains: q, mode: "insensitive" as const } },
            { manufacturer: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
    ...(!q && letter && letter !== "All"
      ? { name: { startsWith: letter, mode: "insensitive" as const } }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.medicinePublished.findMany({
      where,
      select: {
        id: true,
        name: true,
        saltOrBrand: true,
        manufacturer: true,
        isAvailable: true,
      },
      orderBy: { name: "asc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.medicinePublished.count({ where }),
  ]);

  return NextResponse.json({
    items,
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  });
}
