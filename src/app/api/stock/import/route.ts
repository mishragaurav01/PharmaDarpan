import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { prisma } from "@/lib/prisma";
import { requirePharmacyMember } from "@/lib/auth";

export interface ColumnMapping {
  nameCol: string;
  saltCol?: string;
  manufacturerCol?: string;
  qtyCol?: string;
}

function parseAvailability(raw: unknown): { qty: number | null; isAvailable: boolean } {
  if (raw === null || raw === undefined || raw === "") {
    return { qty: null, isAvailable: true };
  }
  const str = String(raw).trim().toLowerCase();
  if (["out", "out of stock", "no", "false", "0", "unavailable"].includes(str)) {
    return { qty: 0, isAvailable: false };
  }
  if (["available", "in stock", "yes", "true"].includes(str)) {
    return { qty: null, isAvailable: true };
  }
  const num = Number(str.replace(/[^0-9.-]/g, ""));
  if (!Number.isNaN(num)) {
    return { qty: Math.round(num), isAvailable: num > 0 };
  }
  return { qty: null, isAvailable: true };
}

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const pharmacyId = String(formData.get("pharmacyId") || "");
    const file = formData.get("file");
    const mode = String(formData.get("mode") || "SNAPSHOT"); // SNAPSHOT | ADD_UPDATE
    const mappingJson = formData.get("mapping");
    const action = String(formData.get("action") || "import"); // inspect | import

    if (!pharmacyId || !(file instanceof File)) {
      return NextResponse.json(
        { error: "pharmacyId and CSV/XLSX file are required." },
        { status: 400 }
      );
    }

    const membership = await requirePharmacyMember(pharmacyId, ["OWNER", "STAFF"]);

    const buffer = Buffer.from(await file.arrayBuffer());
    const workbook = XLSX.read(buffer, { type: "buffer" });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      return NextResponse.json({ error: "Spreadsheet is empty." }, { status: 400 });
    }

    const sheet = workbook.Sheets[firstSheetName];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });

    if (rows.length === 0) {
      return NextResponse.json({ error: "No data rows found in file." }, { status: 400 });
    }

    const headers = Object.keys(rows[0]);

    if (action === "inspect") {
      return NextResponse.json({
        ok: true,
        fileName: file.name,
        headers,
        sampleRows: rows.slice(0, 3),
        totalRows: rows.length,
        savedMapping: membership.pharmacy.columnMapping,
      });
    }

    const mapping: ColumnMapping | null = mappingJson
      ? JSON.parse(String(mappingJson))
      : (membership.pharmacy.columnMapping as ColumnMapping | null);

    if (!mapping || !mapping.nameCol || !headers.includes(mapping.nameCol)) {
      return NextResponse.json(
        {
          error: "Column mapping required for Medicine Name.",
          needsMapping: true,
          headers,
          sampleRows: rows.slice(0, 3),
        },
        { status: 422 }
      );
    }

    const deduped = new Map<
      string,
      {
        name: string;
        saltOrBrand: string | null;
        manufacturer: string | null;
        internalQty: number | null;
        isAvailable: boolean;
      }
    >();
    const invalidRows: Array<{ rowNumber: number; reason: string; raw: Record<string, unknown> }> =
      [];

    rows.forEach((row, idx) => {
      const rawName = String(row[mapping.nameCol] ?? "").trim();
      if (!rawName) {
        invalidRows.push({
          rowNumber: idx + 2,
          reason: "Missing medicine name",
          raw: row,
        });
        return;
      }

      const saltOrBrand =
        mapping.saltCol && row[mapping.saltCol]
          ? String(row[mapping.saltCol]).trim()
          : null;
      const manufacturer =
        mapping.manufacturerCol && row[mapping.manufacturerCol]
          ? String(row[mapping.manufacturerCol]).trim()
          : null;
      const { qty, isAvailable } = mapping.qtyCol
        ? parseAvailability(row[mapping.qtyCol])
        : { qty: null, isAvailable: true };

      deduped.set(rawName.toLowerCase(), {
        name: rawName,
        saltOrBrand,
        manufacturer,
        internalQty: qty,
        isAvailable,
      });
    });

    const parsedItems = Array.from(deduped.values());
    const existingDrafts = await prisma.medicineDraft.findMany({
      where: { pharmacyId },
      select: { name: true },
    });
    const existingNames = new Set(existingDrafts.map((d) => d.name.toLowerCase()));

    let addedCount = 0;
    for (const item of parsedItems) {
      if (!existingNames.has(item.name.toLowerCase())) addedCount += 1;
    }

    await prisma.$transaction(async (tx) => {
      if (mode === "SNAPSHOT") {
        // Mark all existing items out of stock first, then upsert items from snapshot
        await tx.medicineDraft.updateMany({
          where: { pharmacyId },
          data: { isAvailable: false, isDirty: true },
        });
      }

      for (const item of parsedItems) {
        await tx.medicineDraft.upsert({
          where: { pharmacyId_name: { pharmacyId, name: item.name } },
          update: {
            saltOrBrand: item.saltOrBrand,
            manufacturer: item.manufacturer,
            internalQty: item.internalQty,
            isAvailable: item.isAvailable,
            isDirty: true,
          },
          create: {
            pharmacyId,
            name: item.name,
            saltOrBrand: item.saltOrBrand,
            manufacturer: item.manufacturer,
            internalQty: item.internalQty,
            isAvailable: item.isAvailable,
            isDirty: true,
          },
        });
      }

      await tx.pharmacy.update({
        where: { id: pharmacyId },
        data: {
          hasUnpublishedStockChanges: true,
          columnMapping: mapping as object,
        },
      });

      await tx.auditLog.create({
        data: {
          pharmacyId,
          actorUserId: membership.userId,
          actorEmail: membership.user.email,
          action: "STOCK_EXCEL_IMPORTED_TO_DRAFT",
          details: {
            fileName: file.name,
            mode,
            totalParsed: parsedItems.length,
            invalidCount: invalidRows.length,
          },
        },
      });
    });

    const [availableCount, outOfStockCount] = await Promise.all([
      prisma.medicineDraft.count({ where: { pharmacyId, isAvailable: true } }),
      prisma.medicineDraft.count({ where: { pharmacyId, isAvailable: false } }),
    ]);

    return NextResponse.json({
      ok: true,
      fileName: file.name,
      totalRows: rows.length,
      addedCount,
      availableCount,
      outOfStockCount,
      invalidRows: invalidRows.slice(0, 100),
      invalidCount: invalidRows.length,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (msg === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    console.error("POST /api/stock/import error:", err);
    return NextResponse.json({ error: "Failed to import spreadsheet." }, { status: 500 });
  }
}
