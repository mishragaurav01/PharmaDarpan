"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { OwnerShell } from "@/components/OwnerShell";

interface MedicineItem {
  id: string;
  name: string;
  saltOrBrand: string | null;
  manufacturer: string | null;
  isAvailable: boolean;
  isDirty: boolean;
}

interface ColumnMapping {
  nameCol: string;
  saltCol?: string;
  manufacturerCol?: string;
  qtyCol?: string;
}

interface ImportResult {
  fileName: string;
  totalRows: number;
  addedCount: number;
  availableCount: number;
  outOfStockCount: number;
  invalidCount: number;
  invalidRows: Array<{ rowNumber: number; reason: string; raw: Record<string, unknown> }>;
}

export default function StockManagerPage() {
  const router = useRouter();
  const [pharmacyId, setPharmacyId] = useState("");
  const [storeName, setStoreName] = useState("Stock Manager");
  const [tab, setTab] = useState<"upload" | "quick">("upload");
  const [loading, setLoading] = useState(true);

  // Upload state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [mapping, setMapping] = useState<ColumnMapping>({ nameCol: "" });
  const [needsMapping, setNeedsMapping] = useState(false);
  const [importMode, setImportMode] = useState<"SNAPSHOT" | "ADD_UPDATE">("SNAPSHOT");
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [uploadError, setUploadError] = useState("");

  // Quick edit state
  const [items, setItems] = useState<MedicineItem[]>([]);
  const [searchQ, setSearchQ] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [dirtyCount, setDirtyCount] = useState(0);
  const [hasUnpublished, setHasUnpublished] = useState(false);
  const [publishing, setPublishing] = useState(false);

  // Add Medicine Modal
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [newSalt, setNewSalt] = useState("");
  const [newMfg, setNewMfg] = useState("");

  const loadStock = useCallback(
    async (pid: string, q = searchQ, p = page) => {
      const res = await fetch(
        `/api/stock?pharmacyId=${encodeURIComponent(pid)}&q=${encodeURIComponent(q)}&page=${p}`
      );
      if (res.ok) {
        const data = await res.json();
        setItems(data.items);
        setTotalPages(data.totalPages);
        setDirtyCount(data.dirtyCount);
        setHasUnpublished(data.hasUnpublishedStockChanges);
        if (data.columnMapping && !mapping.nameCol) {
          setMapping(data.columnMapping);
        }
      }
    },
    [page, searchQ, mapping.nameCol]
  );

  useEffect(() => {
    fetch("/api/pharmacy")
      .then((r) => {
        if (r.status === 401) router.push("/login");
        return r.json();
      })
      .then((data) => {
        if (!data?.pharmacy) {
          router.push("/setup");
          return;
        }
        setPharmacyId(data.pharmacy.id);
        setStoreName(data.pharmacy.draftName);
        if (data.pharmacy.columnMapping) {
          setMapping(data.pharmacy.columnMapping);
        }
        return loadStock(data.pharmacy.id, "", 1);
      })
      .finally(() => setLoading(false));
  }, [router]); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleFileSelect(file: File) {
    setSelectedFile(file);
    setImportResult(null);
    setUploadError("");
    const fd = new FormData();
    fd.append("pharmacyId", pharmacyId);
    fd.append("file", file);
    fd.append("action", "inspect");

    const res = await fetch("/api/stock/import", { method: "POST", body: fd });
    const data = await res.json();
    if (!res.ok) {
      setUploadError(data.error || "Could not read file.");
      return;
    }

    setHeaders(data.headers);
    if (data.savedMapping && data.headers.includes(data.savedMapping.nameCol)) {
      setMapping(data.savedMapping);
      setNeedsMapping(false);
    } else {
      // Auto-guess common column names
      const guessName =
        data.headers.find((h: string) => /name|item|medicine|product/i.test(h)) ||
        data.headers[0] ||
        "";
      const guessSalt = data.headers.find((h: string) => /salt|comp|generic|brand/i.test(h)) || "";
      const guessQty = data.headers.find((h: string) => /qty|stock|bal|avail|status/i.test(h)) || "";
      setMapping({ nameCol: guessName, saltCol: guessSalt, qtyCol: guessQty });
      setNeedsMapping(true);
    }
  }

  async function handleImportDraft() {
    if (!selectedFile || !mapping.nameCol) return;
    setImporting(true);
    setUploadError("");
    try {
      const fd = new FormData();
      fd.append("pharmacyId", pharmacyId);
      fd.append("file", selectedFile);
      fd.append("mode", importMode);
      fd.append("mapping", JSON.stringify(mapping));
      fd.append("action", "import");

      const res = await fetch("/api/stock/import", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setUploadError(data.error || "Import failed.");
        return;
      }
      setImportResult(data);
      setNeedsMapping(false);
      await loadStock(pharmacyId, searchQ, 1);
    } finally {
      setImporting(false);
    }
  }

  function downloadInvalidCsv() {
    if (!importResult?.invalidRows?.length) return;
    const csvRows = [
      ["Row Number", "Reason", "Raw Data"].join(","),
      ...importResult.invalidRows.map((r) =>
        [r.rowNumber, `"${r.reason}"`, `"${JSON.stringify(r.raw).replace(/"/g, '""')}"`].join(",")
      ),
    ];
    const blob = new Blob([csvRows.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "invalid-stock-rows.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleToggle(item: MedicineItem) {
    const res = await fetch("/api/stock", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        pharmacyId,
        medicineId: item.id,
        isAvailable: !item.isAvailable,
      }),
    });
    if (res.ok) {
      await loadStock(pharmacyId, searchQ, page);
    }
  }

  async function handleAddMedicine(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    const res = await fetch("/api/stock", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        pharmacyId,
        name: newName,
        saltOrBrand: newSalt || null,
        manufacturer: newMfg || null,
        isAvailable: true,
      }),
    });
    if (res.ok) {
      setNewName("");
      setNewSalt("");
      setNewMfg("");
      setShowAdd(false);
      await loadStock(pharmacyId, searchQ, 1);
    }
  }

  async function handleDiscard() {
    await fetch(`/api/stock?pharmacyId=${encodeURIComponent(pharmacyId)}`, { method: "DELETE" });
    setImportResult(null);
    await loadStock(pharmacyId, searchQ, 1);
  }

  async function handlePublish(source: "EXCEL_SNAPSHOT" | "EXCEL_ADD_UPDATE" | "QUICK_EDIT") {
    setPublishing(true);
    try {
      const res = await fetch("/api/pharmacy/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pharmacyId,
          sourceType: source,
          sourceFileName: selectedFile?.name || null,
        }),
      });
      if (res.ok) {
        setImportResult(null);
        await loadStock(pharmacyId, searchQ, page);
        router.push("/dashboard");
      }
    } finally {
      setPublishing(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9FB] text-[#444653] text-[14px]">
        Loading Stock Manager...
      </div>
    );
  }

  return (
    <OwnerShell storeName={storeName}>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-headline font-bold text-[22px] text-[#191C1E]">Stock Manager</h1>
            <p className="text-[13px] text-[#444653]">
              All changes stay in draft until you click Publish.
            </p>
          </div>
          <div
            role="tablist"
            className="grid grid-cols-2 w-full sm:w-80 bg-[#EDEEF0] rounded-lg p-1 border border-[#C4C5D5]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === "upload"}
              onClick={() => setTab("upload")}
              className={`py-1.5 px-3 rounded text-[13px] font-semibold ${
                tab === "upload" ? "bg-white text-[#00288E] border border-[#C4C5D5]" : "text-[#444653]"
              }`}
            >
              Upload Excel / CSV
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "quick"}
              onClick={() => setTab("quick")}
              className={`py-1.5 px-3 rounded text-[13px] font-semibold ${
                tab === "quick" ? "bg-white text-[#00288E] border border-[#C4C5D5]" : "text-[#444653]"
              }`}
            >
              Quick Edit (Draft)
            </button>
          </div>
        </div>

        {tab === "upload" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
            <div className="flex flex-col gap-4">
              <label className="cursor-pointer bg-white border-2 border-dashed border-[#00288E] rounded-xl p-6 flex flex-col items-center text-center gap-2">
                <span className="material-symbols-outlined text-[#00288E] text-[32px]" aria-hidden="true">
                  upload_file
                </span>
                <span className="font-semibold text-[15px] text-[#191C1E]">
                  {selectedFile ? selectedFile.name : "Select CSV or Excel (.xlsx) file"}
                </span>
                <span className="text-[12px] text-[#444653]">
                  Accepts any Marg, Vyapar, or billing software export
                </span>
                <span className="mt-2 px-3 py-1.5 rounded-lg border border-[#C4C5D5] bg-[#F2F4F6] text-[12px] font-semibold text-[#00288E]">
                  {selectedFile ? "Replace File" : "Choose File"}
                </span>
                <input
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFileSelect(f);
                  }}
                />
              </label>

              {uploadError && (
                <div className="rounded-lg bg-[#FFDAD6] px-3 py-2 text-[13px] text-[#93000A]">
                  {uploadError}
                </div>
              )}

              {/* 1-Time Column Mapper */}
              {headers.length > 0 && (
                <div className="bg-white border border-[#C4C5D5] rounded-xl p-5 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-semibold text-[15px] text-[#191C1E]">
                      1-Time Column Mapper
                    </h2>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#14532D]">
                      {needsMapping ? "Match once" : "Saved"}
                    </span>
                  </div>
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-[12px] font-semibold text-[#191C1E]">
                        Medicine Name *
                      </label>
                      <select
                        value={mapping.nameCol}
                        onChange={(e) => setMapping({ ...mapping, nameCol: e.target.value })}
                        className="rounded-lg border border-[#C4C5D5] text-[13px] py-1.5 px-2 w-48"
                      >
                        <option value="">Select column</option>
                        {headers.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-[12px] font-semibold text-[#191C1E]">
                        Salt / Composition
                      </label>
                      <select
                        value={mapping.saltCol || ""}
                        onChange={(e) => setMapping({ ...mapping, saltCol: e.target.value })}
                        className="rounded-lg border border-[#C4C5D5] text-[13px] py-1.5 px-2 w-48"
                      >
                        <option value="">(Optional)</option>
                        {headers.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-[12px] font-semibold text-[#191C1E]">
                        Quantity / Status
                      </label>
                      <select
                        value={mapping.qtyCol || ""}
                        onChange={(e) => setMapping({ ...mapping, qtyCol: e.target.value })}
                        className="rounded-lg border border-[#C4C5D5] text-[13px] py-1.5 px-2 w-48"
                      >
                        <option value="">(All Available)</option>
                        {headers.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-4">
              <div className="bg-white border border-[#C4C5D5] rounded-xl p-5 flex flex-col gap-3">
                <h2 className="font-semibold text-[15px] text-[#191C1E]">Import Mode</h2>
                <label
                  className={`flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer ${
                    importMode === "SNAPSHOT"
                      ? "border-[#00288E] bg-[#F2F4F6]"
                      : "border-[#C4C5D5]"
                  }`}
                >
                  <input
                    type="radio"
                    checked={importMode === "SNAPSHOT"}
                    onChange={() => setImportMode("SNAPSHOT")}
                    className="mt-0.5 text-[#00288E]"
                  />
                  <div className="flex flex-col">
                    <span className="text-[13px] font-semibold text-[#191C1E]">
                      Full Stock Snapshot (Default)
                    </span>
                    <span className="text-[12px] text-[#444653]">
                      Items missing from this upload are marked Out of Stock
                    </span>
                  </div>
                </label>

                <label
                  className={`flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer ${
                    importMode === "ADD_UPDATE"
                      ? "border-[#00288E] bg-[#F2F4F6]"
                      : "border-[#C4C5D5]"
                  }`}
                >
                  <input
                    type="radio"
                    checked={importMode === "ADD_UPDATE"}
                    onChange={() => setImportMode("ADD_UPDATE")}
                    className="mt-0.5 text-[#00288E]"
                  />
                  <div className="flex flex-col">
                    <span className="text-[13px] font-semibold text-[#191C1E]">
                      Add / Update Only
                    </span>
                    <span className="text-[12px] text-[#444653]">
                      Only adds new items or updates matching rows
                    </span>
                  </div>
                </label>

                {selectedFile && !importResult && (
                  <button
                    type="button"
                    disabled={importing || !mapping.nameCol}
                    onClick={handleImportDraft}
                    className="w-full py-2.5 px-4 rounded-lg bg-[#00288E] text-white font-semibold text-[14px] disabled:opacity-60"
                  >
                    {importing ? "Validating file..." : "Preview Import Summary"}
                  </button>
                )}
              </div>

              {importResult && (
                <div className="bg-white border border-[#C4C5D5] rounded-xl p-5 flex flex-col gap-4">
                  <h2 className="font-semibold text-[15px] text-[#191C1E]">Pre-Publish Summary</h2>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="p-3 rounded-lg bg-[#F2F4F6] border border-[#C4C5D5]">
                      <span className="text-[11px] font-semibold text-[#444653]">Added</span>
                      <p className="font-headline font-bold text-[20px] text-[#00288E] tabular-nums">
                        +{importResult.addedCount}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-[#DCFCE7]">
                      <span className="text-[11px] font-semibold text-[#14532D]">
                        Marked Available
                      </span>
                      <p className="font-headline font-bold text-[20px] text-[#14532D] tabular-nums">
                        {importResult.availableCount}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-[#F2F4F6] border border-[#C4C5D5]">
                      <span className="text-[11px] font-semibold text-[#444653]">Out of Stock</span>
                      <p className="font-headline font-bold text-[20px] text-[#191C1E] tabular-nums">
                        {importResult.outOfStockCount}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-[#FEF3C7]">
                      <span className="text-[11px] font-semibold text-[#78350F]">Invalid Rows</span>
                      <p className="font-headline font-bold text-[20px] text-[#78350F] tabular-nums">
                        {importResult.invalidCount}
                      </p>
                    </div>
                  </div>

                  {importResult.invalidCount > 0 && (
                    <button
                      type="button"
                      onClick={downloadInvalidCsv}
                      className="inline-flex items-center justify-center gap-1 text-[#00288E] text-[13px] font-semibold underline"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        download
                      </span>
                      Download {importResult.invalidCount} invalid rows (CSV)
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={publishing}
                    onClick={() =>
                      handlePublish(
                        importMode === "SNAPSHOT" ? "EXCEL_SNAPSHOT" : "EXCEL_ADD_UPDATE"
                      )
                    }
                    className="w-full py-3 px-4 rounded-lg bg-[#15803D] text-white font-semibold text-[14px] disabled:opacity-60"
                  >
                    {publishing ? "Publishing..." : "Save & Publish Stock"}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === "quick" && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex-1 max-w-md flex items-center bg-white border border-[#C4C5D5] rounded-lg px-3">
                <span className="material-symbols-outlined text-[#444653] text-[18px]" aria-hidden="true">
                  search
                </span>
                <input
                  type="search"
                  value={searchQ}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSearchQ(val);
                    setPage(1);
                    loadStock(pharmacyId, val, 1);
                  }}
                  placeholder="Search stock to toggle availability..."
                  className="w-full bg-transparent border-0 py-2 px-2 text-[14px] focus:ring-0 outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowAdd(true)}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-[#00288E] text-white font-semibold text-[13px] shrink-0"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  add
                </span>
                <span>Add Medicine</span>
              </button>
            </div>

            {showAdd && (
              <form
                onSubmit={handleAddMedicine}
                className="bg-white border border-[#00288E] rounded-xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
              >
                <div className="flex flex-col gap-1">
                  <label className="text-[12px] font-semibold">Medicine Name *</label>
                  <input
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Dolo 650mg Tablet"
                    className="rounded-lg border border-[#C4C5D5] py-1.5 px-2.5 text-[13px]"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[12px] font-semibold">Salt / Composition</label>
                  <input
                    value={newSalt}
                    onChange={(e) => setNewSalt(e.target.value)}
                    placeholder="Paracetamol 650mg"
                    className="rounded-lg border border-[#C4C5D5] py-1.5 px-2.5 text-[13px]"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[12px] font-semibold">Company</label>
                  <input
                    value={newMfg}
                    onChange={(e) => setNewMfg(e.target.value)}
                    placeholder="Micro Labs"
                    className="rounded-lg border border-[#C4C5D5] py-1.5 px-2.5 text-[13px]"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 py-2 px-3 rounded-lg bg-[#00288E] text-white text-[13px] font-semibold"
                  >
                    Save Draft
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAdd(false)}
                    className="py-2 px-3 rounded-lg border border-[#C4C5D5] text-[13px]"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {items.length === 0 ? (
              <div className="bg-white border border-[#C4C5D5] rounded-xl p-8 text-center text-[14px] text-[#444653]">
                No medicines found. Upload an Excel/CSV file or click &ldquo;Add Medicine&rdquo;.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className={`bg-white border rounded-xl p-4 flex items-center justify-between gap-3 ${
                      item.isDirty ? "border-[#B45309]" : "border-[#C4C5D5]"
                    }`}
                  >
                    <div className="flex flex-col min-w-0">
                      <span className="font-semibold text-[15px] text-[#191C1E] truncate">
                        {item.name}
                      </span>
                      <span className="text-[12px] text-[#444653] truncate">
                        {[item.saltOrBrand, item.manufacturer].filter(Boolean).join(" • ") ||
                          (item.isDirty ? "Draft change pending" : "In stock list")}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggle(item)}
                      className={`px-3 py-1 rounded-full text-[12px] font-semibold shrink-0 ${
                        item.isAvailable
                          ? "bg-[#DCFCE7] text-[#14532D]"
                          : "bg-[#FFDAD6] text-[#93000A]"
                      }`}
                    >
                      {item.isAvailable ? "Available" : "Out of Stock"}
                    </button>
                  </div>
                ))}
              </div>
            )}

            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => {
                    const p = page - 1;
                    setPage(p);
                    loadStock(pharmacyId, searchQ, p);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-[#C4C5D5] bg-white text-[13px] disabled:opacity-50"
                >
                  Previous
                </button>
                <span className="text-[13px] tabular-nums">
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => {
                    const p = page + 1;
                    setPage(p);
                    loadStock(pharmacyId, searchQ, p);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-[#C4C5D5] bg-white text-[13px] disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            )}

            {hasUnpublished && (
              <div className="sticky bottom-16 md:bottom-4 bg-[#FEF3C7] border border-[#B45309] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                <span className="font-semibold text-[14px] text-[#78350F]">
                  {dirtyCount > 0 ? `${dirtyCount} unpublished edit(s)` : "Unpublished draft changes"}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDiscard}
                    className="px-3 py-1.5 rounded-lg border border-[#B45309] bg-white text-[#191C1E] text-[13px] font-semibold"
                  >
                    Discard
                  </button>
                  <button
                    type="button"
                    disabled={publishing}
                    onClick={() => handlePublish("QUICK_EDIT")}
                    className="px-4 py-1.5 rounded-lg bg-[#00288E] text-white text-[13px] font-semibold disabled:opacity-60"
                  >
                    {publishing ? "Publishing..." : "Publish Changes"}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </OwnerShell>
  );
}
