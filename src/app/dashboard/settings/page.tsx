"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { OwnerShell } from "@/components/OwnerShell";
import { ACCENT_PRESETS, type AccentColorKey } from "@/lib/theme";
import { OpeningHoursPicker } from "@/components/OpeningHoursPicker";

interface StaffMember {
  id: string;
  role: "OWNER" | "STAFF";
  staffName: string | null;
  user: { id: string; email: string; name: string | null };
}

interface PharmacySettings {
  id: string;
  hasUnpublishedProfileChanges: boolean;
  draftName: string;
  draftAddress: string;
  draftPhone: string;
  draftWhatsapp: string | null;
  draftHours: string | null;
  draftAccentColor: string;
  draftLicenceNumber: string | null;
  draftLicenceCategory: string | null;
  draftLicenceHolder: string | null;
  draftLicenceValidUpto: string | null;
  draftLicenceDocKey: string | null;
  draftPharmacistName: string | null;
  draftPharmacistQual: string | null;
  draftPharmacistRegNo: string | null;
  draftPharmacistPhotoUrl: string | null;
  memberships: StaffMember[];
}

export default function SettingsPage() {
  const router = useRouter();
  const [pharmacy, setPharmacy] = useState<PharmacySettings | null>(null);
  const [role, setRole] = useState<"OWNER" | "STAFF">("OWNER");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [message, setMessage] = useState("");

  // Edit modals / inline states
  const [editingShop, setEditingShop] = useState(false);
  const [editHours, setEditHours] = useState("9:00 AM – 10:00 PM");
  const [sameWhatsapp, setSameWhatsapp] = useState(true);
  const [editingPharmacist, setEditingPharmacist] = useState(false);
  const [showAddStaff, setShowAddStaff] = useState(false);
  const [staffEmail, setStaffEmail] = useState("");
  const [staffName, setStaffName] = useState("");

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
      setRole(data.role);
      setEditHours(data.pharmacy.draftHours || "9:00 AM – 10:00 PM");
      setSameWhatsapp(
        !data.pharmacy.draftWhatsapp ||
          data.pharmacy.draftWhatsapp === data.pharmacy.draftPhone
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function saveDraftFields(fields: Partial<PharmacySettings>) {
    if (!pharmacy) return;
    setSaving(true);
    setMessage("");
    try {
      const res = await fetch("/api/pharmacy", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pharmacyId: pharmacy.id, ...fields }),
      });
      if (res.ok) {
        setMessage("Saved to draft. Click Publish to make changes live.");
        setEditingShop(false);
        setEditingPharmacist(false);
        await loadData();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handlePublish() {
    if (!pharmacy) return;
    setPublishing(true);
    try {
      const res = await fetch("/api/pharmacy/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pharmacyId: pharmacy.id, sourceType: "PROFILE_PUBLISH" }),
      });
      if (res.ok) {
        setMessage("Changes published live!");
        await loadData();
      }
    } finally {
      setPublishing(false);
    }
  }

  async function handleAddStaff(e: React.FormEvent) {
    e.preventDefault();
    if (!pharmacy || !staffEmail) return;
    const res = await fetch("/api/pharmacy/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        pharmacyId: pharmacy.id,
        email: staffEmail,
        staffName,
      }),
    });
    if (res.ok) {
      setStaffEmail("");
      setStaffName("");
      setShowAddStaff(false);
      await loadData();
    }
  }

  async function handleRemoveStaff(membershipId: string) {
    if (!pharmacy) return;
    await fetch(
      `/api/pharmacy/staff?pharmacyId=${encodeURIComponent(pharmacy.id)}&membershipId=${encodeURIComponent(membershipId)}`,
      { method: "DELETE" }
    );
    await loadData();
  }

  if (loading || !pharmacy) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9FB] text-[#444653] text-[14px]">
        Loading settings...
      </div>
    );
  }

  const staffList = pharmacy.memberships.filter((m) => m.role === "STAFF");

  return (
    <OwnerShell storeName={pharmacy.draftName}>
      <div className="flex flex-col gap-6">
        {pharmacy.hasUnpublishedProfileChanges && (
          <div
            role="status"
            className="bg-[#FEF3C7] border border-[#B45309] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex flex-col">
              <span className="font-semibold text-[14px] text-[#78350F]">Unpublished Changes</span>
              <span className="text-[13px] text-[#78350F]">
                Settings edits stay in draft until you review and publish them.
              </span>
            </div>
            {role === "OWNER" && (
              <button
                type="button"
                disabled={publishing}
                onClick={handlePublish}
                className="px-4 py-2 rounded-lg bg-[#00288E] text-white font-semibold text-[13px] disabled:opacity-60"
              >
                {publishing ? "Publishing..." : "Review & Publish"}
              </button>
            )}
          </div>
        )}

        {message && (
          <div className="rounded-lg bg-[#DCFCE7] border border-[#15803D] px-4 py-2.5 text-[13px] font-medium text-[#14532D]">
            {message}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          {/* Shop Identity */}
          <section className="bg-white border border-[#C4C5D5] rounded-xl p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-headline font-bold text-[17px] text-[#191C1E]">Shop Identity</h2>
              {role === "OWNER" && (
                <button
                  type="button"
                  onClick={() => setEditingShop(!editingShop)}
                  className="text-[13px] font-semibold text-[#00288E]"
                >
                  {editingShop ? "Cancel" : "Edit"}
                </button>
              )}
            </div>

            {editingShop ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);
                  const phoneVal = String(fd.get("draftPhone") || "");
                  const waVal = sameWhatsapp
                    ? phoneVal
                    : String(fd.get("draftWhatsapp") || "") || phoneVal;
                  saveDraftFields({
                    draftName: String(fd.get("draftName") || ""),
                    draftAddress: String(fd.get("draftAddress") || ""),
                    draftPhone: phoneVal,
                    draftWhatsapp: waVal,
                    draftHours: editHours,
                  });
                }}
                className="flex flex-col gap-3"
              >
                <input
                  name="draftName"
                  defaultValue={pharmacy.draftName}
                  className="rounded-lg border border-[#C4C5D5] py-1.5 px-3 text-[14px]"
                />
                <textarea
                  name="draftAddress"
                  rows={2}
                  defaultValue={pharmacy.draftAddress}
                  className="rounded-lg border border-[#C4C5D5] py-1.5 px-3 text-[14px]"
                />
                <div className="flex flex-col gap-1.5">
                  <span className="text-[12px] font-semibold text-[#191C1E]">Call Number</span>
                  <input
                    name="draftPhone"
                    defaultValue={pharmacy.draftPhone}
                    className="rounded-lg border border-[#C4C5D5] py-1.5 px-3 font-mono text-[13px]"
                  />
                  <label className="inline-flex items-center gap-2 text-[12px] text-[#444653] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sameWhatsapp}
                      onChange={(e) => setSameWhatsapp(e.target.checked)}
                      className="rounded border-[#757684] text-[#00288E]"
                    />
                    <span>Same number for WhatsApp</span>
                  </label>
                  {!sameWhatsapp && (
                    <input
                      name="draftWhatsapp"
                      defaultValue={pharmacy.draftWhatsapp || pharmacy.draftPhone}
                      placeholder="WhatsApp Number"
                      className="rounded-lg border border-[#C4C5D5] py-1.5 px-3 font-mono text-[13px]"
                    />
                  )}
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-[12px] font-semibold text-[#191C1E]">Opening Hours</span>
                  <OpeningHoursPicker value={editHours} onChange={setEditHours} />
                </div>
                <div className="flex items-center gap-2 pt-1">
                  {(Object.keys(ACCENT_PRESETS) as AccentColorKey[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => saveDraftFields({ draftAccentColor: key })}
                      className={`w-6 h-6 rounded-full ${ACCENT_PRESETS[key].swatchClass} ${
                        pharmacy.draftAccentColor === key ? "ring-2 ring-offset-2 ring-[#00288E]" : ""
                      }`}
                    />
                  ))}
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="py-2 px-4 rounded-lg bg-[#00288E] text-white text-[13px] font-semibold"
                >
                  {saving ? "Saving..." : "Save Draft"}
                </button>
              </form>
            ) : (
              <dl className="flex flex-col gap-2.5 text-[14px]">
                <div>
                  <dt className="text-[11px] font-semibold text-[#444653]">Store Name</dt>
                  <dd className="text-[#191C1E]">{pharmacy.draftName}</dd>
                </div>
                <div>
                  <dt className="text-[11px] font-semibold text-[#444653]">Call &amp; WhatsApp</dt>
                  <dd className="font-mono text-[13px] text-[#191C1E]">
                    {pharmacy.draftPhone}
                    {pharmacy.draftWhatsapp && pharmacy.draftWhatsapp !== pharmacy.draftPhone
                      ? ` (WhatsApp: ${pharmacy.draftWhatsapp})`
                      : ""}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-semibold text-[#444653]">Operating Hours</dt>
                  <dd className="text-[#191C1E]">{pharmacy.draftHours || "9:00 AM – 10:00 PM"}</dd>
                </div>
              </dl>
            )}
          </section>

          {/* Drug Licence */}
          <section className="bg-white border border-[#C4C5D5] rounded-xl p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-headline font-bold text-[17px] text-[#191C1E]">Drug Licence</h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EDEEF0] text-[#444653] text-[11px] font-semibold">
                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                  lock
                </span>
                Private doc
              </span>
            </div>
            <dl className="flex flex-col gap-2.5 text-[14px]">
              <div>
                <dt className="text-[11px] font-semibold text-[#444653]">Licence Number</dt>
                <dd className="font-mono text-[13px] text-[#191C1E]">
                  {pharmacy.draftLicenceNumber || "Not added"}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold text-[#444653]">Licence Holder Name</dt>
                <dd className="text-[#191C1E]">{pharmacy.draftLicenceHolder || "Not added"}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold text-[#444653]">Uploaded Document</dt>
                <dd className="text-[13px] text-[#00288E]">
                  {pharmacy.draftLicenceDocKey
                    ? "Private licence document stored (not shown publicly)"
                    : "No document uploaded yet"}
                </dd>
              </div>
            </dl>
          </section>

          {/* Pharmacist */}
          <section className="bg-white border border-[#C4C5D5] rounded-xl p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-headline font-bold text-[17px] text-[#191C1E]">
                Registered Pharmacist
              </h2>
              {role === "OWNER" && (
                <button
                  type="button"
                  onClick={() => setEditingPharmacist(!editingPharmacist)}
                  className="text-[13px] font-semibold text-[#00288E]"
                >
                  {editingPharmacist ? "Cancel" : "Edit"}
                </button>
              )}
            </div>

            {editingPharmacist ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);
                  saveDraftFields({
                    draftPharmacistName: String(fd.get("draftPharmacistName") || ""),
                    draftPharmacistRegNo: String(fd.get("draftPharmacistRegNo") || ""),
                    draftPharmacistQual: String(fd.get("draftPharmacistQual") || ""),
                  });
                }}
                className="flex flex-col gap-3"
              >
                <input
                  name="draftPharmacistName"
                  defaultValue={pharmacy.draftPharmacistName || ""}
                  placeholder="Pharmacist Full Name"
                  className="rounded-lg border border-[#C4C5D5] py-1.5 px-3 text-[14px]"
                />
                <input
                  name="draftPharmacistRegNo"
                  defaultValue={pharmacy.draftPharmacistRegNo || ""}
                  placeholder="Registration Number"
                  className="rounded-lg border border-[#C4C5D5] py-1.5 px-3 font-mono text-[13px]"
                />
                <input
                  name="draftPharmacistQual"
                  defaultValue={pharmacy.draftPharmacistQual || ""}
                  placeholder="Qualification"
                  className="rounded-lg border border-[#C4C5D5] py-1.5 px-3 text-[14px]"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="py-2 px-4 rounded-lg bg-[#00288E] text-white text-[13px] font-semibold"
                >
                  Save Draft
                </button>
              </form>
            ) : (
              <div className="flex items-center gap-4">
                {pharmacy.draftPharmacistPhotoUrl ? (
                  <img
                    src={pharmacy.draftPharmacistPhotoUrl}
                    alt={pharmacy.draftPharmacistName || "Pharmacist"}
                    className="w-14 h-14 rounded-lg object-cover border border-[#C4C5D5]"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-lg bg-[#EDEEF0] border border-[#C4C5D5] flex items-center justify-center text-[#444653]">
                    <span className="material-symbols-outlined">person</span>
                  </div>
                )}
                <div className="flex flex-col">
                  <span className="font-semibold text-[15px] text-[#191C1E]">
                    {pharmacy.draftPharmacistName || "Not added"}
                  </span>
                  <span className="font-mono text-[13px] text-[#444653]">
                    {pharmacy.draftPharmacistRegNo || "No Reg No."}
                  </span>
                </div>
              </div>
            )}
          </section>

          {/* Staff Members */}
          <section className="bg-white border border-[#C4C5D5] rounded-xl p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-headline font-bold text-[17px] text-[#191C1E]">
                Staff Members ({staffList.length})
              </h2>
              {role === "OWNER" && (
                <button
                  type="button"
                  onClick={() => setShowAddStaff(!showAddStaff)}
                  className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#00288E]"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    add
                  </span>
                  <span>Add Staff</span>
                </button>
              )}
            </div>

            {showAddStaff && (
              <form
                onSubmit={handleAddStaff}
                className="p-3 rounded-lg bg-[#F2F4F6] border border-[#C4C5D5] flex flex-col gap-2"
              >
                <input
                  required
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  placeholder="Staff Name (e.g. Ramesh Kumar)"
                  className="rounded-lg border border-[#C4C5D5] bg-white py-1.5 px-2.5 text-[13px]"
                />
                <input
                  required
                  type="email"
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  placeholder="Staff Email (logs in via Email OTP)"
                  className="rounded-lg border border-[#C4C5D5] bg-white py-1.5 px-2.5 text-[13px]"
                />
                <button
                  type="submit"
                  className="py-1.5 px-3 rounded-lg bg-[#00288E] text-white text-[13px] font-semibold"
                >
                  Invite Staff (Stock Editor)
                </button>
              </form>
            )}

            {staffList.length === 0 ? (
              <p className="text-[13px] text-[#444653]">
                No staff added. Staff can log in with their own email OTP to update stock only.
              </p>
            ) : (
              <ul className="flex flex-col divide-y divide-[#C4C5D5]">
                {staffList.map((m) => (
                  <li key={m.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="flex flex-col min-w-0">
                      <span className="text-[14px] text-[#191C1E] truncate">
                        {m.staffName || m.user.email}
                      </span>
                      <span className="font-mono text-[12px] text-[#444653] truncate">
                        {m.user.email}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[11px] font-medium text-[#444653]">Stock Editor</span>
                      {role === "OWNER" && (
                        <button
                          type="button"
                          onClick={() => handleRemoveStaff(m.id)}
                          className="text-[12px] text-[#BA1A1A] font-semibold"
                        >
                          Remove
                        </button>
                      )}
                    </div>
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
