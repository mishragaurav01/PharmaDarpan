"use client";

import { useState, useEffect } from "react";
import { BRAND_NAME, formatIstDateTime, getAccentPreset, getDaysSince } from "@/lib/theme";

interface PublicMedicine {
  id: string;
  name: string;
  saltOrBrand: string | null;
  manufacturer: string | null;
  isAvailable: boolean;
}

interface PublicPharmacyProps {
  slug: string;
  name: string;
  address: string;
  phone: string;
  whatsapp: string | null;
  hours: string | null;
  logoUrl: string | null;
  accentColor: string;
  licenceNumber: string | null;
  licenceCategory: string | null;
  licenceHolder: string | null;
  licenceValidUpto: string | null;
  pharmacistName: string | null;
  pharmacistQual: string | null;
  pharmacistRegNo: string | null;
  pharmacistPhotoUrl: string | null;
  lastStockPublishedAt: string | null;
  totalAvailableCount: number;
  initialMedicines: PublicMedicine[];
}

const I18N = {
  en: {
    stockUpdated: "Stock Updated:",
    updatedDaysAgo: (d: number) => `Updated ${d} days ago`,
    staleTitle: "Stock list not updated recently",
    staleBody: (dt: string, d: number) =>
      `Last updated on ${dt} (${d} days ago). Please call or WhatsApp the pharmacy to confirm availability before visiting.`,
    directions: "Directions",
    callBtn: "Call",
    whatsappBtn: "WhatsApp",
    searchPlaceholder: "Search medicine or salt name...",
    tabLicence: "Store & Licence",
    tabStock: (n: number) => `Medicine Stock (${n.toLocaleString("en-IN")})`,
    pharmacistTitle: "Registered Pharmacist",
    inCharge: "In-Charge",
    regNoLabel: "Registration Number",
    licenceTitle: "Drug Licence Details",
    licNoLabel: "Licence Number",
    licCatLabel: "Licence Category",
    licHolderLabel: "Licence Holder Name",
    licValidLabel: "Valid Up To",
    suppliedBy: "Details supplied by pharmacy",
    available: "Available",
    noMatchTitle: "No medicine found",
    noMatchBody: (q: string) =>
      `"${q}" is not listed in the current online stock. It may still be available at the counter or on order.`,
    askWhatsapp: "Ask on WhatsApp",
    disclaimer: "Stock availability may change during the day. Please confirm at the counter.",
  },
  hi: {
    stockUpdated: "स्टॉक अपडेट:",
    updatedDaysAgo: (d: number) => `${d} दिन पहले अपडेट`,
    staleTitle: "स्टॉक सूची हाल ही में अपडेट नहीं हुई है",
    staleBody: (dt: string, d: number) =>
      `अंतिम अपडेट ${dt} (${d} दिन पहले)। आने से पहले कृपया कॉल या व्हाट्सएप पर पुष्टि करें।`,
    directions: "रास्ता देखें",
    callBtn: "कॉल करें",
    whatsappBtn: "व्हाट्सएप",
    searchPlaceholder: "दवा या सॉल्ट का नाम खोजें...",
    tabLicence: "दुकान और लाइसेंस",
    tabStock: (n: number) => `दवा स्टॉक (${n.toLocaleString("en-IN")})`,
    pharmacistTitle: "पंजीकृत फार्मासिस्ट",
    inCharge: "प्रभारी",
    regNoLabel: "पंजीकरण संख्या",
    licenceTitle: "ड्रग लाइसेंस विवरण",
    licNoLabel: "लाइसेंस संख्या",
    licCatLabel: "लाइसेंस श्रेणी",
    licHolderLabel: "लाइसेंस धारक का नाम",
    licValidLabel: "वैधता तिथि",
    suppliedBy: "विवरण फार्मेसी द्वारा प्रदान किया गया",
    available: "उपलब्ध",
    noMatchTitle: "कोई दवा नहीं मिली",
    noMatchBody: (q: string) =>
      `"${q}" वर्तमान ऑनलाइन स्टॉक में नहीं है। यह काउंटर पर या ऑर्डर पर उपलब्ध हो सकती है।`,
    askWhatsapp: "व्हाट्सएप पर पूछें",
    disclaimer: "दिन के दौरान स्टॉक बदल सकता है। कृपया काउंटर पर पुष्टि करें।",
  },
};

const LETTERS = ["All", "A", "B", "C", "D", "E", "G", "M", "P", "R", "S", "T"];

export function PublicPharmacyClient(props: PublicPharmacyProps) {
  const [lang, setLang] = useState<"en" | "hi">("en");
  const [activeTab, setActiveTab] = useState<"licence" | "stock">("licence");
  const [searchQ, setSearchQ] = useState("");
  const [letter, setLetter] = useState("All");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(
    Math.max(1, Math.ceil(props.totalAvailableCount / 20))
  );
  const [totalMatched, setTotalMatched] = useState(props.totalAvailableCount);
  const [medicines, setMedicines] = useState<PublicMedicine[]>(props.initialMedicines);
  const [loadingStock, setLoadingStock] = useState(false);

  const t = I18N[lang];
  const preset = getAccentPreset(props.accentColor);
  const daysSince = getDaysSince(props.lastStockPublishedAt);
  const isStale = daysSince !== null && daysSince > 7;
  const formattedDate = formatIstDateTime(props.lastStockPublishedAt);

  const waDigits = (props.whatsapp || props.phone).replace(/[^0-9]/g, "");
  const waNumber = waDigits.length === 10 ? `91${waDigits}` : waDigits;

  useEffect(() => {
    // Only fetch when searching, changing letter, or paging
    if (!searchQ && letter === "All" && page === 1) {
      setMedicines(props.initialMedicines);
      setTotalMatched(props.totalAvailableCount);
      setTotalPages(Math.max(1, Math.ceil(props.totalAvailableCount / 20)));
      return;
    }

    const controller = new AbortController();
    setLoadingStock(true);
    fetch(
      `/api/public/${encodeURIComponent(props.slug)}/stock?q=${encodeURIComponent(
        searchQ
      )}&letter=${encodeURIComponent(letter)}&page=${page}`,
      { signal: controller.signal }
    )
      .then((r) => r.json())
      .then((data) => {
        if (data.items) {
          setMedicines(data.items);
          setTotalMatched(data.total);
          setTotalPages(data.totalPages);
        }
      })
      .catch(() => {})
      .finally(() => setLoadingStock(false));

    return () => controller.abort();
  }, [props.slug, props.initialMedicines, props.totalAvailableCount, searchQ, letter, page]);

  const showSearchMode = searchQ.trim().length > 0;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FB]">
      {/* Top Bar */}
      <header className="bg-white border-b border-[#C4C5D5]">
        <div className="max-w-5xl mx-auto px-4 md:px-6 py-2.5 flex items-center justify-between gap-2">
          <div
            className="inline-flex items-center bg-[#EDEEF0] rounded-full p-1 border border-[#C4C5D5]"
            role="group"
            aria-label="Language toggle"
          >
            <button
              type="button"
              onClick={() => setLang("en")}
              className={`px-2.5 py-0.5 rounded-full text-[12px] font-medium ${
                lang === "en" ? "bg-white border border-[#C4C5D5]" : "text-[#444653]"
              }`}
              style={lang === "en" ? { color: preset.primary } : undefined}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang("hi")}
              className={`px-2.5 py-0.5 rounded-full text-[12px] font-medium ${
                lang === "hi" ? "bg-white border border-[#C4C5D5]" : "text-[#444653]"
              }`}
              style={lang === "hi" ? { color: preset.primary } : undefined}
            >
              हिंदी
            </button>
          </div>

          <span
            role="status"
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[12px] font-medium tabular-nums ${
              isStale
                ? "bg-[#FEF3C7] text-[#78350F]"
                : "bg-[#EDEEF0] text-[#444653] border border-[#C4C5D5]"
            }`}
          >
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              {isStale ? "warning" : "schedule"}
            </span>
            <span>
              {isStale && daysSince !== null
                ? t.updatedDaysAgo(daysSince)
                : `${t.stockUpdated} ${formattedDate}`}
            </span>
          </span>
        </div>
      </header>

      {/* Compact Store Header */}
      <section className="bg-white border-b border-[#C4C5D5]">
        <div className="max-w-5xl mx-auto px-4 md:px-6 py-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-start gap-3">
            {props.logoUrl && (
              <img
                src={props.logoUrl}
                alt={props.name}
                className="w-12 h-12 rounded-lg object-cover border border-[#C4C5D5] shrink-0"
              />
            )}
            <div className="flex flex-col gap-1">
              {props.hours && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#14532D] text-[12px] font-medium self-start">
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                    check_circle
                  </span>
                  <span>{props.hours}</span>
                </span>
              )}
              <h1 className="font-headline font-bold text-[22px] md:text-[26px] text-[#191C1E] leading-tight">
                {props.name}
              </h1>
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-[14px] text-[#444653]">{props.address}</p>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    `${props.name}, ${props.address}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[13px] font-semibold hover:underline"
                  style={{ color: preset.primary }}
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    directions
                  </span>
                  <span>{t.directions}</span>
                </a>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 md:flex items-center gap-2 shrink-0">
            <a
              href={`tel:${props.phone}`}
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-lg text-white font-semibold text-[14px] hover:opacity-95"
              style={{ backgroundColor: preset.primary }}
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                call
              </span>
              <span>{t.callBtn}</span>
            </a>
            <a
              href={`https://wa.me/${waNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#15803D] text-white font-semibold text-[14px] hover:opacity-90"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                chat
              </span>
              <span>{t.whatsappBtn}</span>
            </a>
          </div>
        </div>
      </section>

      {/* Stale Stock Warning Banner */}
      {isStale && daysSince !== null && (
        <div className="max-w-5xl w-full mx-auto px-4 md:px-6 pt-4">
          <div
            role="alert"
            className="bg-[#FEF3C7] border border-[#B45309] rounded-xl p-4 flex items-start gap-3"
          >
            <span className="material-symbols-outlined text-[#78350F] text-[20px] shrink-0 mt-0.5">
              warning
            </span>
            <div className="flex flex-col gap-0.5">
              <h2 className="font-semibold text-[14px] text-[#78350F]">{t.staleTitle}</h2>
              <p className="text-[13px] text-[#78350F] tabular-nums">
                {t.staleBody(formattedDate, daysSince)}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Sticky Search & 2-Tab Navigation */}
      <div className="sticky top-0 z-20 bg-[#F8F9FB] border-b border-[#C4C5D5] mt-2">
        <div className="max-w-5xl mx-auto px-4 md:px-6 py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <form
            role="search"
            onSubmit={(e) => e.preventDefault()}
            className="relative flex items-center w-full md:max-w-md bg-white border border-[#C4C5D5] rounded-lg focus-within:border-[#00288E] focus-within:ring-1 focus-within:ring-[#00288E]"
          >
            <span className="material-symbols-outlined text-[#444653] pl-3 text-[18px]" aria-hidden="true">
              search
            </span>
            <input
              type="search"
              value={searchQ}
              onChange={(e) => {
                setSearchQ(e.target.value);
                setPage(1);
              }}
              aria-label={t.searchPlaceholder}
              placeholder={t.searchPlaceholder}
              className="w-full bg-transparent border-0 py-2.5 px-2 text-[14px] text-[#191C1E] placeholder:text-[#444653] focus:ring-0 outline-none"
            />
            {searchQ && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setSearchQ("");
                  setPage(1);
                }}
                className="p-2 mr-1 text-[#444653] hover:text-[#191C1E]"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            )}
          </form>

          {!showSearchMode && (
            <div
              role="tablist"
              aria-label="Pharmacy sections"
              className="grid grid-cols-2 md:w-96 bg-[#EDEEF0] rounded-lg p-1 border border-[#C4C5D5] shrink-0"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "licence"}
                onClick={() => setActiveTab("licence")}
                className={`py-2 px-3 rounded text-[13px] font-semibold ${
                  activeTab === "licence"
                    ? "bg-white border border-[#C4C5D5]"
                    : "text-[#444653]"
                }`}
                style={activeTab === "licence" ? { color: preset.primary } : undefined}
              >
                {t.tabLicence}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "stock"}
                onClick={() => setActiveTab("stock")}
                className={`py-2 px-3 rounded text-[13px] font-semibold tabular-nums ${
                  activeTab === "stock"
                    ? "bg-white border border-[#C4C5D5]"
                    : "text-[#444653]"
                }`}
                style={activeTab === "stock" ? { color: preset.primary } : undefined}
              >
                {t.tabStock(props.totalAvailableCount)}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 md:px-6 py-6">
        {!showSearchMode && activeTab === "licence" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
            {/* Registered Pharmacist Card */}
            <article className="bg-white border border-[#C4C5D5] rounded-xl p-5 flex flex-col justify-between gap-4">
              <div className="flex flex-col gap-4">
                <header className="flex items-center justify-between gap-2 border-b border-[#C4C5D5] pb-2.5">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="material-symbols-outlined text-[18px]"
                      style={{ color: preset.primary }}
                      aria-hidden="true"
                    >
                      badge
                    </span>
                    <h2 className="font-semibold text-[16px] text-[#191C1E]">
                      {t.pharmacistTitle}
                    </h2>
                  </div>
                  <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#EDEEF0] text-[#444653]">
                    {t.inCharge}
                  </span>
                </header>

                <div className="flex items-center gap-4">
                  {props.pharmacistPhotoUrl ? (
                    <img
                      src={props.pharmacistPhotoUrl}
                      alt={props.pharmacistName || "Registered Pharmacist"}
                      className="w-16 h-16 rounded-xl object-cover border border-[#C4C5D5] shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-xl bg-[#EDEEF0] border border-[#C4C5D5] flex items-center justify-center text-[#444653] shrink-0">
                      <span className="material-symbols-outlined text-[28px]">person</span>
                    </div>
                  )}
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <h3 className="font-headline font-bold text-[18px] text-[#191C1E]">
                      {props.pharmacistName || "Not provided"}
                    </h3>
                    {props.pharmacistQual && (
                      <p className="text-[13px] text-[#444653]">{props.pharmacistQual}</p>
                    )}
                    {props.pharmacistRegNo && (
                      <div className="flex flex-col pt-1">
                        <span className="text-[11px] font-medium text-[#444653]">
                          {t.regNoLabel}
                        </span>
                        <span className="font-mono text-[14px] font-semibold text-[#191C1E]">
                          {props.pharmacistRegNo}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </article>

            {/* Drug Licence Card */}
            <article className="bg-white border border-[#C4C5D5] rounded-xl p-5 flex flex-col justify-between gap-4">
              <div className="flex flex-col gap-4">
                <header className="flex items-center gap-1.5 border-b border-[#C4C5D5] pb-2.5">
                  <span
                    className="material-symbols-outlined text-[18px]"
                    style={{ color: preset.primary }}
                    aria-hidden="true"
                  >
                    verified_user
                  </span>
                  <h2 className="font-semibold text-[16px] text-[#191C1E]">{t.licenceTitle}</h2>
                </header>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[14px]">
                  <div className="sm:col-span-2">
                    <dt className="text-[11px] font-medium text-[#444653]">{t.licNoLabel}</dt>
                    <dd className="font-mono font-semibold text-[#191C1E]">
                      {props.licenceNumber || "Not provided"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-medium text-[#444653]">{t.licCatLabel}</dt>
                    <dd className="text-[#191C1E]">{props.licenceCategory || "Retail"}</dd>
                  </div>
                  {props.licenceValidUpto && (
                    <div>
                      <dt className="text-[11px] font-medium text-[#444653]">{t.licValidLabel}</dt>
                      <dd className="text-[#191C1E] tabular-nums">{props.licenceValidUpto}</dd>
                    </div>
                  )}
                  {props.licenceHolder && (
                    <div className="sm:col-span-2">
                      <dt className="text-[11px] font-medium text-[#444653]">{t.licHolderLabel}</dt>
                      <dd className="text-[#191C1E]">{props.licenceHolder}</dd>
                    </div>
                  )}
                </dl>
              </div>

              <footer className="pt-2.5 border-t border-[#C4C5D5] flex items-center gap-1 text-[#444653]">
                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                  info
                </span>
                <span className="text-[12px]">{t.suppliedBy}</span>
              </footer>
            </article>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {/* A-Z Quick Filter (when not searching) */}
            {!showSearchMode && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {LETTERS.map((ltr) => (
                  <button
                    key={ltr}
                    type="button"
                    onClick={() => {
                      setLetter(ltr);
                      setPage(1);
                    }}
                    className={`px-3 py-1 rounded-full text-[12px] font-semibold shrink-0 ${
                      letter === ltr
                        ? "text-white"
                        : "bg-white border border-[#C4C5D5] text-[#444653]"
                    }`}
                    style={letter === ltr ? { backgroundColor: preset.primary } : undefined}
                  >
                    {ltr}
                  </button>
                ))}
              </div>
            )}

            <p className="text-[12px] text-[#444653] tabular-nums">
              {loadingStock
                ? "Searching..."
                : showSearchMode
                  ? `${totalMatched} matching medicine(s) in stock for "${searchQ}"`
                  : `Showing ${medicines.length} of ${totalMatched.toLocaleString("en-IN")} medicines`}
            </p>

            {medicines.length === 0 ? (
              <div className="bg-white border border-[#C4C5D5] rounded-xl p-8 flex flex-col items-center text-center gap-3">
                <div className="w-12 h-12 rounded-full bg-[#EDEEF0] flex items-center justify-center text-[#444653]">
                  <span className="material-symbols-outlined text-[24px]">medication</span>
                </div>
                <h3 className="font-headline font-bold text-[18px] text-[#191C1E]">
                  {t.noMatchTitle}
                </h3>
                <p className="text-[14px] text-[#444653] max-w-md">
                  {showSearchMode
                    ? t.noMatchBody(searchQ)
                    : "No medicines published in this list yet."}
                </p>
                <a
                  href={`https://wa.me/${waNumber}?text=${encodeURIComponent(
                    showSearchMode ? `Hello, is ${searchQ} available?` : "Hello, I want to check medicine availability."
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#15803D] text-white font-semibold text-[14px]"
                >
                  <span className="material-symbols-outlined text-[18px]">chat</span>
                  <span>{t.askWhatsapp}</span>
                </a>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {medicines.map((med) => (
                  <article
                    key={med.id}
                    className="bg-white border border-[#C4C5D5] rounded-xl p-4 flex items-center justify-between gap-3"
                  >
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <h2 className="font-semibold text-[15px] text-[#191C1E] truncate">
                        {med.name}
                      </h2>
                      <p className="text-[12px] text-[#444653] truncate">
                        {[med.saltOrBrand, med.manufacturer].filter(Boolean).join(" • ") ||
                          "Retail Pharmacy Stock"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#14532D]">
                        {t.available}
                      </span>
                      <a
                        href={`https://wa.me/${waNumber}?text=${encodeURIComponent(
                          `Hello, please confirm availability of ${med.name}.`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Inquire about ${med.name} on WhatsApp`}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[#C4C5D5] bg-white text-[#006A61] hover:bg-[#F2F4F6]"
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          chat
                        </span>
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {totalPages > 1 && (
              <nav
                aria-label="Medicine stock pagination"
                className="flex items-center justify-between pt-3 border-t border-[#C4C5D5]"
              >
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-lg border border-[#C4C5D5] bg-white text-[13px] font-semibold disabled:opacity-50"
                  style={page > 1 ? { color: preset.primary } : undefined}
                >
                  <span className="material-symbols-outlined text-[16px]">chevron_left</span>
                  <span>Previous</span>
                </button>
                <span className="text-[13px] font-semibold tabular-nums">
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-lg border border-[#C4C5D5] bg-white text-[13px] font-semibold disabled:opacity-50"
                  style={page < totalPages ? { color: preset.primary } : undefined}
                >
                  <span>Next</span>
                  <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                </button>
              </nav>
            )}
          </div>
        )}
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-[#C4C5D5] bg-[#F2F4F6]">
        <div className="max-w-5xl mx-auto px-4 md:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-center">
          <p className="text-[12px] text-[#444653]">{t.disclaimer}</p>
          <p className="text-[12px] font-medium text-[#444653]">Powered by {BRAND_NAME}</p>
        </div>
      </footer>
    </div>
  );
}
