import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { prisma } from "@/lib/prisma";
import { BRAND_NAME } from "@/lib/theme";

const PDF_COLORS: Record<string, [number, number, number]> = {
  indigo: [0 / 255, 40 / 255, 142 / 255],
  teal: [0 / 255, 106 / 255, 97 / 255],
  green: [21 / 255, 128 / 255, 61 / 255],
  terracotta: [97 / 255, 30 / 255, 0 / 255],
};

export async function GET(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const { searchParams } = new URL(req.url);
  const format = searchParams.get("format") || "png";

  const pharmacy = await prisma.pharmacy.findUnique({
    where: { slug },
    select: {
      slug: true,
      draftName: true,
      draftAddress: true,
      draftAccentColor: true,
      publishedName: true,
      publishedAddress: true,
      publishedAccentColor: true,
      isPublished: true,
    },
  });

  if (!pharmacy) {
    return NextResponse.json({ error: "Pharmacy not found" }, { status: 404 });
  }

  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/+$/, "") ||
    new URL(req.url).origin;
  const publicUrl = `${baseUrl}/p/${pharmacy.slug}`;

  const storeName = pharmacy.isPublished && pharmacy.publishedName
    ? pharmacy.publishedName
    : pharmacy.draftName;
  const storeAddress = pharmacy.isPublished && pharmacy.publishedAddress
    ? pharmacy.publishedAddress
    : pharmacy.draftAddress;
  const colorKey = pharmacy.isPublished
    ? pharmacy.publishedAccentColor
    : pharmacy.draftAccentColor;

  if (format === "png") {
    const pngBuffer = await QRCode.toBuffer(publicUrl, {
      width: 600,
      margin: 2,
      color: { dark: "#191C1E", light: "#FFFFFF" },
    });

    return new NextResponse(new Uint8Array(pngBuffer), {
      headers: {
        "Content-Type": "image/png",
        "Content-Disposition": `attachment; filename="${pharmacy.slug}-qr.png"`,
      },
    });
  }

  // Generate A4 Print-Ready Counter Poster PDF
  const qrPng = await QRCode.toBuffer(publicUrl, {
    width: 600,
    margin: 2,
    color: { dark: "#191C1E", light: "#FFFFFF" },
  });

  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]); // A4
  const { width, height } = page.getSize();
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontReg = await pdfDoc.embedFont(StandardFonts.Helvetica);

  const [r, g, b] = PDF_COLORS[colorKey] || PDF_COLORS.indigo;
  const accent = rgb(r, g, b);

  // Header band
  page.drawRectangle({
    x: 40,
    y: height - 190,
    width: width - 80,
    height: 150,
    color: accent,
  });

  // Outer frame
  page.drawRectangle({
    x: 40,
    y: 40,
    width: width - 80,
    height: height - 80,
    borderColor: accent,
    borderWidth: 2,
  });

  // Store Name centered in header
  const titleSize = storeName.length > 28 ? 20 : 24;
  const titleWidth = fontBold.widthOfTextAtSize(storeName, titleSize);
  page.drawText(storeName, {
    x: Math.max(56, (width - titleWidth) / 2),
    y: height - 105,
    size: titleSize,
    font: fontBold,
    color: rgb(1, 1, 1),
  });

  const addrLine = storeAddress.slice(0, 70);
  const addrWidth = fontReg.widthOfTextAtSize(addrLine, 12);
  page.drawText(addrLine, {
    x: Math.max(56, (width - addrWidth) / 2),
    y: height - 135,
    size: 12,
    font: fontReg,
    color: rgb(0.95, 0.95, 0.95),
  });

  // Embed QR
  const qrImage = await pdfDoc.embedPng(qrPng);
  const qrSize = 270;
  page.drawImage(qrImage, {
    x: (width - qrSize) / 2,
    y: height - 510,
    width: qrSize,
    height: qrSize,
  });

  // Callout text
  const callout = "Scan to view store details, pharmacist & medicine availability";
  const calloutWidth = fontBold.widthOfTextAtSize(callout, 14);
  page.drawText(callout, {
    x: (width - calloutWidth) / 2,
    y: height - 560,
    size: 14,
    font: fontBold,
    color: rgb(0.1, 0.11, 0.12),
  });

  // Public URL
  const urlWidth = fontReg.widthOfTextAtSize(publicUrl, 12);
  page.drawText(publicUrl, {
    x: (width - urlWidth) / 2,
    y: height - 590,
    size: 12,
    font: fontReg,
    color: accent,
  });

  // Neutral footer (no government claims)
  const footerText = `Powered by ${BRAND_NAME}`;
  const footerWidth = fontReg.widthOfTextAtSize(footerText, 11);
  page.drawText(footerText, {
    x: (width - footerWidth) / 2,
    y: 68,
    size: 11,
    font: fontReg,
    color: rgb(0.35, 0.36, 0.4),
  });

  const pdfBytes = await pdfDoc.save();

  return new NextResponse(new Uint8Array(pdfBytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${pharmacy.slug}-poster.pdf"`,
    },
  });
}
