import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const kind = String(formData.get("kind") || "image");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    if (file.size > 3 * 1024 * 1024) {
      return NextResponse.json(
        { error: "File too large. Maximum 3 MB allowed." },
        { status: 400 }
      );
    }

    if (kind === "licence") {
      // Private licence doc: store metadata/key safely (not exposed on public page)
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      return NextResponse.json({
        ok: true,
        key: `private/licences/${session.userId}/${Date.now()}-${safeName}`,
        fileName: file.name,
      });
    }

    // For images (shop logo / pharmacist photo), encode as compact base64 data URI
    // so it works seamlessly on Vercel/Neon without external S3 setup required on Day 1.
    const bytes = await file.arrayBuffer();
    const base64 = Buffer.from(bytes).toString("base64");
    const mime = file.type || "image/jpeg";
    const dataUrl = `data:${mime};base64,${base64}`;

    return NextResponse.json({ ok: true, url: dataUrl, fileName: file.name });
  } catch (err) {
    console.error("Upload error:", err);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
