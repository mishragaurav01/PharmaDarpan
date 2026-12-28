"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { OwnerShell } from "@/components/OwnerShell";
import { BRAND_NAME, getAccentPreset } from "@/lib/theme";

interface PharmacyQrData {
  slug: string;
  draftName: string;
  draftAddress: string;
  draftAccentColor: string;
  draftLogoUrl: string | null;
}

export default function QrPosterPage() {
  const router = useRouter();
  const [pharmacy, setPharmacy] = useState<PharmacyQrData | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [publicUrl, setPublicUrl] = useState("");

  useEffect(() => {
    fetch("/api/pharmacy")
      .then((r) => {
        if (r.status === 401) router.push("/login");
        return r.json();
      })
      .then(async (data) => {
        if (!data?.pharmacy) {
          router.push("/setup");
          return;
        }
        setPharmacy(data.pharmacy);
        const url = `${window.location.origin}/p/${data.pharmacy.slug}`;
        setPublicUrl(url);
        const qr = await QRCode.toDataURL(url, {
          width: 400,
          margin: 2,
          color: { dark: "#191C1E", light: "#FFFFFF" },
        });
        setQrDataUrl(qr);
      });
  }, [router]);

  if (!pharmacy) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9FB] text-[#444653] text-[14px]">
        Loading QR poster...
      </div>
    );
  }

  const preset = getAccentPreset(pharmacy.draftAccentColor);

  return (
    <OwnerShell storeName={pharmacy.draftName}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
        {/* Left: Controls & Download */}
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <span className="text-[12px] font-semibold" style={{ color: preset.primary }}>
              Permanent Counter Standee
            </span>
            <h1 className="font-headline font-bold text-[26px] text-[#191C1E] leading-tight">
              QR Code &amp; Printable Counter Poster
            </h1>
            <p className="text-[14px] text-[#444653]">
              Print and place this poster at your billing counter. Your QR code never changes—even
              when you update your stock or pharmacist details.
            </p>
          </div>

          <div className="bg-white border border-[#C4C5D5] rounded-xl p-5 flex flex-col gap-3">
            <h2 className="font-semibold text-[16px] text-[#191C1E]">Download Files</h2>
            <a
              href={`/api/qr/${pharmacy.slug}?format=pdf`}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg text-white font-semibold text-[14px] hover:opacity-95"
              style={{ backgroundColor: preset.primary }}
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                download
              </span>
              <span>Download Print Poster (PDF)</span>
            </a>
            <a
              href={`/api/qr/${pharmacy.slug}?format=png`}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg border border-[#C4C5D5] bg-white text-[#191C1E] hover:bg-[#F2F4F6] font-semibold text-[14px]"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                qr_code_2
              </span>
              <span>Download QR Only (PNG)</span>
            </a>
          </div>
        </div>

        {/* Right: Live A4/A5 Poster Preview */}
        <article
          className="bg-white border-2 rounded-xl overflow-hidden flex flex-col max-w-md mx-auto w-full"
          style={{ borderColor: preset.primary }}
        >
          <div
            className="text-white px-6 py-6 flex flex-col items-center text-center gap-2"
            style={{ backgroundColor: preset.primary }}
          >
            {pharmacy.draftLogoUrl ? (
              <img
                src={pharmacy.draftLogoUrl}
                alt={pharmacy.draftName}
                className="w-12 h-12 rounded-full object-cover bg-white p-0.5"
              />
            ) : (
              <div
                className="w-12 h-12 rounded-full bg-white flex items-center justify-center"
                style={{ color: preset.primary }}
              >
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  local_pharmacy
                </span>
              </div>
            )}
            <h2 className="font-headline font-bold text-[20px]">{pharmacy.draftName}</h2>
            <p className="text-[13px] opacity-90">{pharmacy.draftAddress}</p>
          </div>

          <div className="p-8 flex flex-col items-center text-center gap-5">
            <div className="p-3 bg-white border border-[#C4C5D5] rounded-xl">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`QR code for ${pharmacy.draftName}`}
                  className="w-44 h-44"
                />
              ) : (
                <div className="w-44 h-44 bg-[#EDEEF0]" />
              )}
            </div>

            <div className="flex flex-col gap-1">
              <p className="font-semibold text-[15px] text-[#191C1E]">
                Scan to view store details, pharmacist &amp; medicine availability
              </p>
              <p className="font-mono text-[12px] break-all" style={{ color: preset.primary }}>
                {publicUrl}
              </p>
            </div>

            <div className="w-full pt-3 border-t border-[#C4C5D5]">
              <span className="text-[12px] font-medium text-[#444653]">
                Powered by {BRAND_NAME}
              </span>
            </div>
          </div>
        </article>
      </div>
    </OwnerShell>
  );
}
