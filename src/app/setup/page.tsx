"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ACCENT_PRESETS, BRAND_NAME, type AccentColorKey } from "@/lib/theme";
import { OpeningHoursPicker } from "@/components/OpeningHoursPicker";

export default function SetupWizardPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Step 1: Shop & Licence
  const [draftName, setDraftName] = useState("");
  const [draftAddress, setDraftAddress] = useState("");
  const [draftPhone, setDraftPhone] = useState("");
  const [sameWhatsapp, setSameWhatsapp] = useState(true);
  const [draftWhatsapp, setDraftWhatsapp] = useState("");
  const [draftHours, setDraftHours] = useState("9:00 AM – 10:00 PM");
  const [draftAccentColor, setDraftAccentColor] = useState<AccentColorKey>("indigo");
  const [draftLogoUrl, setDraftLogoUrl] = useState("");
  const [draftLicenceNumber, setDraftLicenceNumber] = useState("");
  const [draftLicenceCategory, setDraftLicenceCategory] = useState(
    "Form 20 & Form 21 (Retail Allopathic)"
  );
  const [draftLicenceHolder, setDraftLicenceHolder] = useState("");
  const [draftLicenceValidUpto, setDraftLicenceValidUpto] = useState("");
  const [draftLicenceDocKey, setDraftLicenceDocKey] = useState("");
  const [licenceDocName, setLicenceDocName] = useState("");

  // Step 2: Pharmacist
  const [draftPharmacistName, setDraftPharmacistName] = useState("");
  const [draftPharmacistQual, setDraftPharmacistQual] = useState("B.Pharm • UP Pharmacy Council");
  const [draftPharmacistRegNo, setDraftPharmacistRegNo] = useState("");
  const [draftPharmacistPhotoUrl, setDraftPharmacistPhotoUrl] = useState("");
  const [draftPharmacistConsent, setDraftPharmacistConsent] = useState(false);

  // Step 3: Optional Stock
  const [stockFile, setStockFile] = useState<File | null>(null);

  useEffect(() => {
    fetch("/api/pharmacy")
      .then((r) => {
        if (r.status === 401) router.push("/login");
        return r.json();
      })
      .then((data) => {
        if (data?.pharmacy) router.push("/dashboard");
      })
      .catch(() => {});
  }, [router]);

  async function handleFileUpload(file: File, kind: "logo" | "pharmacist" | "licence") {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("kind", kind);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Upload failed");
      return;
    }
    if (kind === "logo") setDraftLogoUrl(data.url);
    if (kind === "pharmacist") setDraftPharmacistPhotoUrl(data.url);
    if (kind === "licence") {
      setDraftLicenceDocKey(data.key);
      setLicenceDocName(data.fileName);
    }
  }

  async function handleFinishAndPublish(skipStock = false) {
    setError("");
    if (!draftName || !draftAddress || !draftPhone) {
      setError("Please fill in Pharmacy Name, Address, and Contact Number.");
      setStep(1);
      return;
    }
    if (draftPharmacistName && !draftPharmacistConsent) {
      setError("Please confirm pharmacist consent before publishing.");
      setStep(2);
      return;
    }

    setLoading(true);
    try {
      const createRes = await fetch("/api/pharmacy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          draftName,
          draftAddress,
          draftPhone,
          draftWhatsapp: sameWhatsapp ? draftPhone : draftWhatsapp || draftPhone,
          draftHours,
          draftLogoUrl: draftLogoUrl || null,
          draftAccentColor,
          draftLicenceNumber,
          draftLicenceCategory,
          draftLicenceHolder,
          draftLicenceValidUpto,
          draftLicenceDocKey: draftLicenceDocKey || null,
          draftPharmacistName,
          draftPharmacistQual,
          draftPharmacistRegNo,
          draftPharmacistPhotoUrl: draftPharmacistPhotoUrl || null,
          draftPharmacistConsent,
        }),
      });
      const created = await createRes.json();
      if (!createRes.ok) {
        setError(created.error || "Could not create pharmacy.");
        return;
      }

      const pharmacyId = created.pharmacy.id;

      // Publish profile immediately
      await fetch("/api/pharmacy/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pharmacyId, sourceType: "PROFILE_PUBLISH" }),
      });

      if (!skipStock && stockFile) {
        router.push("/dashboard/stock");
      } else {
        router.push("/dashboard");
      }
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FB]">
      <header className="bg-white border-b border-[#C4C5D5] px-4 py-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[#00288E] text-[22px]" aria-hidden="true">
              local_pharmacy
            </span>
            <span className="font-headline font-bold text-[16px] text-[#191C1E]">
              {BRAND_NAME} — Store Setup
            </span>
          </div>
          <span className="text-[12px] font-medium text-[#444653]">Step {step} of 3</span>
        </div>
      </header>

      {/* 3-Step Indicator */}
      <nav aria-label="Setup steps" className="bg-white border-b border-[#C4C5D5] px-4 py-3">
        <div className="max-w-4xl mx-auto grid grid-cols-3 gap-2">
          {[
            { num: 1 as const, label: "1. Shop & Licence" },
            { num: 2 as const, label: "2. Pharmacist" },
            { num: 3 as const, label: "3. Stock (Opt.)" },
          ].map((s) => (
            <button
              key={s.num}
              type="button"
              onClick={() => setStep(s.num)}
              className={`py-2 px-3 rounded-lg text-[12px] md:text-[13px] font-semibold border transition-colors ${
                step === s.num
                  ? "bg-[#EDEEF0] border-[#00288E] text-[#00288E]"
                  : "bg-[#F2F4F6] border-[#C4C5D5] text-[#444653]"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </nav>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-6">
        {error && (
          <div className="mb-4 rounded-lg bg-[#FFDAD6] border border-[#BA1A1A] px-4 py-3 text-[13px] font-medium text-[#93000A]">
            {error}
          </div>
        )}

        {step === 1 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
            <div className="bg-white border border-[#C4C5D5] rounded-xl p-5 flex flex-col gap-4">
              <h1 className="font-headline font-bold text-[18px] text-[#191C1E]">Shop Identity</h1>

              <div className="flex flex-col gap-1">
                <label className="text-[12px] font-semibold text-[#191C1E]">Pharmacy Name *</label>
                <input
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  placeholder="e.g. Kashi Vishwanath Medical Hall"
                  className="w-full rounded-lg border border-[#C4C5D5] py-2 px-3 text-[14px]"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[12px] font-semibold text-[#191C1E]">
                  Licensed Address *
                </label>
                <textarea
                  rows={2}
                  value={draftAddress}
                  onChange={(e) => setDraftAddress(e.target.value)}
                  placeholder="Shop No. 14, Lanka Main Road, Varanasi, UP"
                  className="w-full rounded-lg border border-[#C4C5D5] py-2 px-3 text-[14px]"
                />
              </div>

              <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[12px] font-semibold text-[#191C1E]">
                    Call Number *
                  </label>
                  <input
                    type="tel"
                    value={draftPhone}
                    onChange={(e) => setDraftPhone(e.target.value)}
                    placeholder="+91 98390 12345"
                    className="w-full rounded-lg border border-[#C4C5D5] py-2 px-3 font-mono text-[13px]"
                  />
                  <label className="inline-flex items-center gap-2 text-[12px] text-[#444653] cursor-pointer pt-0.5">
                    <input
                      type="checkbox"
                      checked={sameWhatsapp}
                      onChange={(e) => setSameWhatsapp(e.target.checked)}
                      className="rounded border-[#757684] text-[#00288E]"
                    />
                    <span>Same number for WhatsApp</span>
                  </label>
                  {!sameWhatsapp && (
                    <div className="flex flex-col gap-1 pt-1">
                      <label className="text-[12px] font-semibold text-[#191C1E]">
                        WhatsApp Number
                      </label>
                      <input
                        type="tel"
                        value={draftWhatsapp}
                        onChange={(e) => setDraftWhatsapp(e.target.value)}
                        placeholder="+91 98390 12345"
                        className="w-full rounded-lg border border-[#C4C5D5] py-2 px-3 font-mono text-[13px]"
                      />
                    </div>
                  )}
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[12px] font-semibold text-[#191C1E]">Opening Hours</label>
                  <OpeningHoursPicker value={draftHours} onChange={setDraftHours} />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#C4C5D5]">
                <div className="flex flex-col">
                  <span className="text-[12px] font-semibold text-[#191C1E]">Shop Logo / Photo</span>
                  <span className="text-[12px] text-[#444653]">
                    {draftLogoUrl ? "Logo uploaded" : "Shown on poster & header"}
                  </span>
                </div>
                <label className="cursor-pointer inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#C4C5D5] bg-[#F2F4F6] text-[12px] font-semibold text-[#00288E]">
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    upload
                  </span>
                  <span>{draftLogoUrl ? "Change" : "Upload"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFileUpload(f, "logo");
                    }}
                  />
                </label>
              </div>

              <div className="flex flex-col gap-2 pt-2 border-t border-[#C4C5D5]">
                <span className="text-[12px] font-semibold text-[#191C1E]">
                  Page & Poster Accent Color
                </span>
                <div className="flex items-center gap-3">
                  {(Object.keys(ACCENT_PRESETS) as AccentColorKey[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      aria-label={ACCENT_PRESETS[key].label}
                      onClick={() => setDraftAccentColor(key)}
                      className={`w-7 h-7 rounded-full ${ACCENT_PRESETS[key].swatchClass} ${
                        draftAccentColor === key
                          ? "ring-2 ring-offset-2 ring-[#00288E]"
                          : "border border-[#C4C5D5]"
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-white border border-[#C4C5D5] rounded-xl p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h2 className="font-headline font-bold text-[18px] text-[#191C1E]">Drug Licence</h2>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EDEEF0] text-[#444653] text-[11px] font-semibold">
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                    lock
                  </span>
                  Private doc
                </span>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[12px] font-semibold text-[#191C1E]">
                  Drug Licence Number
                </label>
                <input
                  type="text"
                  value={draftLicenceNumber}
                  onChange={(e) => setDraftLicenceNumber(e.target.value)}
                  placeholder="UP-VNS-20-21/2023/4182"
                  className="w-full rounded-lg border border-[#C4C5D5] py-2 px-3 font-mono text-[14px]"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[12px] font-semibold text-[#191C1E]">Licence Category</label>
                <input
                  type="text"
                  value={draftLicenceCategory}
                  onChange={(e) => setDraftLicenceCategory(e.target.value)}
                  className="w-full rounded-lg border border-[#C4C5D5] py-2 px-3 text-[14px]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-[12px] font-semibold text-[#191C1E]">Holder Name</label>
                  <input
                    type="text"
                    value={draftLicenceHolder}
                    onChange={(e) => setDraftLicenceHolder(e.target.value)}
                    placeholder="Prop. H. Verma"
                    className="w-full rounded-lg border border-[#C4C5D5] py-2 px-3 text-[14px]"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[12px] font-semibold text-[#191C1E]">Valid Up To</label>
                  <input
                    type="text"
                    value={draftLicenceValidUpto}
                    onChange={(e) => setDraftLicenceValidUpto(e.target.value)}
                    placeholder="31 Dec 2028"
                    className="w-full rounded-lg border border-[#C4C5D5] py-2 px-3 text-[14px]"
                  />
                </div>
              </div>

              <div className="border border-dashed border-[#C4C5D5] rounded-lg p-3 bg-[#F2F4F6] flex items-center justify-between gap-2">
                <div className="flex flex-col min-w-0">
                  <span className="text-[12px] font-semibold text-[#191C1E] truncate">
                    {licenceDocName || "Upload Licence Copy (PDF/JPG)"}
                  </span>
                  <span className="text-[11px] text-[#444653]">
                    Private — not shown to public
                  </span>
                </div>
                <label className="cursor-pointer px-3 py-1.5 rounded-lg border border-[#C4C5D5] bg-white text-[12px] font-semibold text-[#00288E] shrink-0">
                  Choose File
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFileUpload(f, "licence");
                    }}
                  />
                </label>
              </div>

              <button
                type="button"
                onClick={() => setStep(2)}
                className="w-full py-3 px-4 rounded-lg bg-[#00288E] text-white font-semibold text-[14px] hover:bg-[#1E40AF]"
              >
                Continue to Pharmacist
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="max-w-xl mx-auto bg-white border border-[#C4C5D5] rounded-xl p-6 flex flex-col gap-4">
            <h2 className="font-headline font-bold text-[18px] text-[#191C1E]">
              Registered Pharmacist
            </h2>

            <div className="flex flex-col gap-1">
              <label className="text-[12px] font-semibold text-[#191C1E]">
                Pharmacist Full Name
              </label>
              <input
                type="text"
                value={draftPharmacistName}
                onChange={(e) => setDraftPharmacistName(e.target.value)}
                placeholder="e.g. Harishchandra Verma"
                className="w-full rounded-lg border border-[#C4C5D5] py-2 px-3 text-[14px]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-[12px] font-semibold text-[#191C1E]">
                  Registration Number
                </label>
                <input
                  type="text"
                  value={draftPharmacistRegNo}
                  onChange={(e) => setDraftPharmacistRegNo(e.target.value)}
                  placeholder="UPPC-39104"
                  className="w-full rounded-lg border border-[#C4C5D5] py-2 px-3 font-mono text-[14px]"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[12px] font-semibold text-[#191C1E]">Qualification</label>
                <input
                  type="text"
                  value={draftPharmacistQual}
                  onChange={(e) => setDraftPharmacistQual(e.target.value)}
                  className="w-full rounded-lg border border-[#C4C5D5] py-2 px-3 text-[14px]"
                />
              </div>
            </div>

            <div className="flex items-center gap-4 pt-1">
              {draftPharmacistPhotoUrl ? (
                <img
                  src={draftPharmacistPhotoUrl}
                  alt="Pharmacist preview"
                  className="w-14 h-14 rounded-lg object-cover border border-[#C4C5D5]"
                />
              ) : (
                <div className="w-14 h-14 rounded-lg bg-[#EDEEF0] border border-[#C4C5D5] flex items-center justify-center text-[#444653]">
                  <span className="material-symbols-outlined">person</span>
                </div>
              )}
              <label className="cursor-pointer px-3 py-2 rounded-lg border border-[#C4C5D5] bg-[#F2F4F6] text-[12px] font-semibold text-[#00288E]">
                {draftPharmacistPhotoUrl ? "Change Photo" : "Upload Photo"}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFileUpload(f, "pharmacist");
                  }}
                />
              </label>
            </div>

            <label className="flex items-start gap-2.5 pt-3 border-t border-[#C4C5D5] cursor-pointer">
              <input
                type="checkbox"
                checked={draftPharmacistConsent}
                onChange={(e) => setDraftPharmacistConsent(e.target.checked)}
                className="mt-0.5 rounded border-[#757684] text-[#00288E]"
              />
              <span className="text-[12px] text-[#191C1E]">
                I confirm the pharmacist above has consented to display their name, photo, and
                registration number on our public counter page.
              </span>
            </label>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="py-2.5 px-4 rounded-lg border border-[#C4C5D5] bg-white text-[#191C1E] font-semibold text-[14px]"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="py-2.5 px-4 rounded-lg bg-[#00288E] text-white font-semibold text-[14px]"
              >
                Next: Stock
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="max-w-xl mx-auto bg-white border border-[#C4C5D5] rounded-xl p-6 flex flex-col gap-5 text-center">
            <span
              className="material-symbols-outlined text-[#00288E] text-[36px] mx-auto"
              aria-hidden="true"
            >
              upload_file
            </span>
            <div className="flex flex-col gap-1">
              <h2 className="font-headline font-bold text-[18px] text-[#191C1E]">
                Upload Initial Medicine Stock (Optional)
              </h2>
              <p className="text-[14px] text-[#444653]">
                You can publish your store page right now and upload your CSV/Excel stock from the
                Stock Manager right after.
              </p>
            </div>

            <label className="cursor-pointer w-full py-3 px-4 rounded-lg border border-[#00288E] bg-[#F2F4F6] text-[#00288E] font-semibold text-[14px]">
              {stockFile ? `Selected: ${stockFile.name}` : "Select CSV / XLSX File (Optional)"}
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                className="hidden"
                onChange={(e) => setStockFile(e.target.files?.[0] || null)}
              />
            </label>

            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#C4C5D5]">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="py-2.5 px-4 rounded-lg border border-[#C4C5D5] bg-white text-[#191C1E] font-semibold text-[14px]"
              >
                Back
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleFinishAndPublish(!stockFile)}
                className="py-2.5 px-4 rounded-lg bg-[#15803D] text-white font-semibold text-[14px] disabled:opacity-60"
              >
                {loading ? "Publishing..." : "Publish Store Page"}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
