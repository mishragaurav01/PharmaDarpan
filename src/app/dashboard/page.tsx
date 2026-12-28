"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { OwnerShell } from "@/components/OwnerShell";
import { formatIstDateTime, getDaysSince } from "@/lib/theme";

interface Publication {
  id: string;
  sourceType: string;
  sourceFileName: string | null;
  totalAvailable: number;
  publishedByName: string;
  createdAt: string;
}

interface PharmacyData {
  id: string;
  slug: string;
  isPublished: boolean;
  hasUnpublishedProfileChanges: boolean;
  hasUnpublishedStockChanges: boolean;
  lastStockPublishedAt: string | null;
  draftName: string;
  publishedName: string | null;
  publications: Publication[];
}

export default function DashboardHomePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pharmacy, setPharmacy] = useState<PharmacyData | null>(null);
  const [publishedCount, setPublishedCount] = useState(0);

  const loadData = useCallback(async () => {
    try {
      const res = await fetch("/api/pharmacy");
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      const data = await res.json();
      if (!data.pharmacy) {
        router.push("/setup");
        return;
      }
      setPharmacy(data.pharmacy);
      setPublishedCount(data.publishedAvailableCount || 0);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handlePublishAll() {
    if (!pharmacy) return;
    setPublishing(true);
    try {
      const res = await fetch("/api/pharmacy/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pharmacyId: pharmacy.id,
          sourceType: pharmacy.hasUnpublishedStockChanges ? "QUICK_EDIT" : "PROFILE_PUBLISH",
        }),
      });
      if (res.ok) {
        await loadData();
      }
    } finally {
      setPublishing(false);
    }
  }

  function handleCopyLink() {
    if (!pharmacy) return;
    const url = `${window.location.origin}/p/${pharmacy.slug}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (loading || !pharmacy) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9FB] text-[#444653] text-[14px]">
        Loading dashboard...
      </div>
    );
  }

  const hasPending =
    !pharmacy.isPublished ||
    pharmacy.hasUnpublishedProfileChanges ||
    pharmacy.hasUnpublishedStockChanges;
  const daysSince = getDaysSince(pharmacy.lastStockPublishedAt);

  return (
    <OwnerShell storeName={pharmacy.draftName}>
      <div className="flex flex-col gap-6">
        {hasPending && (
          <div
            role="status"
            className="bg-[#FEF3C7] border border-[#B45309] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-start gap-3">
              <span
                className="material-symbols-outlined text-[#78350F] text-[22px] mt-0.5"
                aria-hidden="true"
              >
                edit_note
              </span>
              <div className="flex flex-col">
                <span className="font-semibold text-[15px] text-[#78350F]">
                  Unpublished Changes
                </span>
                <span className="text-[13px] text-[#78350F]">
                  Your edits are saved in draft. Customers still see your previous live page until
                  you publish.
                </span>
              </div>
            </div>
            <button
              type="button"
              disabled={publishing}
              onClick={handlePublishAll}
              className="px-4 py-2 rounded-lg bg-[#B45309] text-white font-semibold text-[13px] hover:opacity-90 disabled:opacity-60 shrink-0"
            >
              {publishing ? "Publishing..." : "Review & Publish"}
            </button>
          </div>
        )}

        {/* Top Grid: Live Status + Primary Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <section className="bg-white border border-[#C4C5D5] rounded-xl p-5 flex flex-col justify-between gap-4">
            <div className="flex flex-col gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] font-semibold self-start ${
                  pharmacy.isPublished
                    ? "bg-[#DCFCE7] text-[#14532D]"
                    : "bg-[#EDEEF0] text-[#444653]"
                }`}
              >
                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                  {pharmacy.isPublished ? "check_circle" : "pending"}
                </span>
                <span>{pharmacy.isPublished ? "Public Page: LIVE" : "Not Published Yet"}</span>
              </span>
              <p className="text-[13px] text-[#444653] tabular-nums">
                Last Stock Published: {formatIstDateTime(pharmacy.lastStockPublishedAt)}
              </p>
              {daysSince !== null && daysSince > 7 && (
                <p className="text-[12px] font-medium text-[#B45309]">
                  Updated {daysSince} days ago — consider refreshing stock.
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Link
                href={`/p/${pharmacy.slug}`}
                target="_blank"
                className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-[#C4C5D5] bg-[#F2F4F6] text-[#00288E] font-semibold text-[13px]"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  open_in_new
                </span>
                <span>View Page</span>
              </Link>
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-[#C4C5D5] bg-[#F2F4F6] text-[#191C1E] font-semibold text-[13px]"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  content_copy
                </span>
                <span>{copied ? "Copied!" : "Copy Link"}</span>
              </button>
            </div>
          </section>

          <Link
            href="/dashboard/stock"
            className="bg-[#00288E] text-white rounded-xl p-5 flex flex-col justify-between gap-4 hover:bg-[#1E40AF] transition-colors"
          >
            <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
              inventory_2
            </span>
            <div className="flex flex-col gap-0.5">
              <h2 className="font-headline font-bold text-[18px]">Update Stock</h2>
              <p className="text-[13px] opacity-90">Upload Excel/CSV or toggle availability</p>
            </div>
          </Link>

          <Link
            href="/dashboard/qr"
            className="bg-[#006A61] text-white rounded-xl p-5 flex flex-col justify-between gap-4 hover:opacity-95 transition-opacity"
          >
            <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
              qr_code_2
            </span>
            <div className="flex flex-col gap-0.5">
              <h2 className="font-headline font-bold text-[18px]">QR &amp; Counter Poster</h2>
              <p className="text-[13px] opacity-90">Download A4/A5 printable standee</p>
            </div>
          </Link>
        </div>

        {/* Bottom Grid: Summary + Publication History */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
          <section className="bg-white border border-[#C4C5D5] rounded-xl p-5 flex flex-col gap-1">
            <span className="text-[12px] font-semibold text-[#444653]">Active Public Stock</span>
            <span className="font-headline font-bold text-[26px] text-[#191C1E] tabular-nums">
              {publishedCount.toLocaleString("en-IN")} Available
            </span>
            <p className="text-[12px] text-[#444653] pt-1">
              Exact quantities are internal only. Customers see Available / Out of Stock.
            </p>
          </section>

          <section className="md:col-span-2 bg-white border border-[#C4C5D5] rounded-xl p-5 flex flex-col gap-3">
            <h2 className="font-semibold text-[16px] text-[#191C1E]">
              Recent Publication History
            </h2>
            {pharmacy.publications.length === 0 ? (
              <p className="text-[13px] text-[#444653]">No publications recorded yet.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-[#C4C5D5]">
                {pharmacy.publications.map((pub) => (
                  <li key={pub.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="flex flex-col min-w-0">
                      <span className="text-[14px] text-[#191C1E] truncate">
                        {pub.sourceType === "EXCEL_SNAPSHOT"
                          ? `Excel Snapshot (${pub.sourceFileName || "upload"})`
                          : pub.sourceType === "EXCEL_ADD_UPDATE"
                            ? `Excel Update (${pub.sourceFileName || "upload"})`
                            : pub.sourceType === "PROFILE_PUBLISH"
                              ? "Store Profile & Licence Update"
                              : "Quick Stock Edit"}
                      </span>
                      <span className="text-[12px] text-[#444653] tabular-nums">
                        {formatIstDateTime(pub.createdAt)} • {pub.totalAvailable} Available •{" "}
                        {pub.publishedByName}
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold text-[#14532D] bg-[#DCFCE7] px-2.5 py-0.5 rounded-full shrink-0">
                      Published
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </OwnerShell>
  );
}
