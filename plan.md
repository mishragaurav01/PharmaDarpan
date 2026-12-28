# PharmaComply — Build Plan, Storage & Cost Estimate

**Date:** 28 December 2026  
**Based on:** [PharmaComply_PRD.md](./PharmaComply_PRD.md)

---

## 1. Locked Product Decisions (MVP Scope)

1. **Core 3-Part Product:**
   - **Public Pharmacy Page:** Mobile-first, no-login page at `pharmacomply.in/[shop-slug]` with `EN | हिंदी` toggle, compact Store Header (`Call`, `WhatsApp`, `Directions`, Hours), Global Medicine Search, and **2 Tabs** (`Store & Licence` + `Medicine Stock`).
   - **Stock Management:** Supports both **Excel/CSV upload** (with 1-time remembered column mapping) and **quick mobile toggles** (`Available / Out of Stock`).
   - **QR Code & Counter Poster:** Permanent QR code + downloadable branded A4/A5 PDF poster & PNG.
2. **Strict Draft vs. Live Rule:** Nothing updates publicly until the owner explicitly clicks **`Publish`**.
3. **Public Stock Privacy:** Public page shows **`Available` / `Out of Stock`** only (exact quantities remain internal).
4. **Authentication:** **Email + 6-digit OTP** login (₹0 cost—avoids India SMS DLT fees; pharmacy owners already use email for licensing/GST). Simple **Owner** vs. **Staff (Stock Editor)** access.
5. **Shop Identity:** 1 core layout for MVP, personalized per shop with **Storefront Photo, Logo, and 4–5 curated Accent Color presets**.

---

## 2. Step-by-Step Build Plan

### Phase 0 — Pre-Build Validation (1–2 Days, Parallel)
- Obtain signed UP FSDA circular/amendments and verify exact mandatory public fields & update cadence.
- Collect 2–3 real stock export files (`.csv` / `.xlsx`) from local medical stores (e.g., Marg, Vyapar) to test column mapping.

### Phase 1 — Foundation & Database Setup
- **Stack:** Next.js (App Router) + TypeScript, PostgreSQL + Prisma, Private S3-compatible object storage (e.g., Cloudflare R2 / AWS S3).
- **Security:** Strict `pharmacyId` tenant isolation on every server read/write; separate **Draft** vs. **Published** tables/snapshots; private signed URLs for uploaded licence documents.

### Phase 2 — Auth & 3-Step Onboarding
- **Email + 6-digit OTP** sign-in (free tier via Resend / SMTP).
- 3-Step Wizard:
  1. Shop Info, Photo/Logo, Accent Color, Drug Licence + Private Document Upload.
  2. Pharmacist Name, Registration No., Photo + Consent Checkbox.
  3. Optional Initial Stock Upload (or Skip) → Preview & Publish.
- Staff invite flow (Owner adds employee email for stock-only access).

### Phase 3 — Stock Engine (Core Feature)
- **CSV/XLSX Importer:**
  - Parse uploaded file, auto-apply saved column mapping (or prompt 1-time mapping).
  - Support *Full Stock Snapshot* (default) and *Add/Update Only* modes.
  - Validate rows, map `Qty > 0` → `Available`, show pre-publish summary (*Added, Available, Out of Stock, Errors*).
- **Quick Mobile Editor:** Search + `Available / Out of Stock` switches + `+ Add Medicine`.
- **Publish Action:** Copies/promotes Draft to Live, updates IST timestamp, writes `AuditLog`.

### Phase 4 — Public Pharmacy Page & QR Poster
- Mobile-first `/[shop-slug]` page with `EN | हिंदी` support.
- Instant search + paginated/lazy-loaded `Medicine Stock` tab (20–30 items per page) so 1,000–3,000 medicines never lag on mobile.
- Server-side QR generator (PNG) + Branded Counter Poster generator (PDF).

### Phase 5 — Pilot Launch (5–10 Pharmacies)
- Assisted onboarding for first 5–10 stores.
- Measure time to onboard and time for weekly stock update (<2 minutes target).
- Fix import edge cases before scaling.

---

## 3. Storage & Memory Required Per Shop

PharmaComply is very lightweight because it stores text/metadata and a few compressed images—not heavy video or ERP transaction histories.

### Database Storage (PostgreSQL) — Per Shop
| Data | Estimated Size |
| :--- | :--- |
| Shop profile, licence metadata, pharmacist info, QR/page config | ~5 KB |
| Medicine stock (~2,000 items × ~250–300 bytes incl. indexes) | ~0.5 – 1.0 MB |
| Weekly publication history / change logs (52 weeks) | ~1.0 – 3.0 MB / year |
| Audit logs (1 year) | ~0.5 MB / year |
| **Total DB per shop** | **~2 – 5 MB / year** |

### File Storage (Cloudflare R2 / S3) — Per Shop
| File | Estimated Size |
| :--- | :--- |
| Shop Logo + Storefront Photo (compressed WebP/JPEG) | ~0.3 – 0.5 MB |
| Pharmacist Portrait Photo | ~0.2 MB |
| Private Drug Licence Document (PDF/Image) | ~1.0 – 2.0 MB |
| Cached QR / Poster PDF | ~0.2 MB |
| **Total Files per shop** | **~2 – 3 MB** |

### Summary Capacity
- **1 Shop:** ~**5 – 8 MB** total (DB + Files).
- **100 Shops:** ~**0.5 – 0.8 GB** total.
- **1,000 Shops:** ~**5 – 8 GB** total.
- **Server RAM:** A **1–2 GB RAM** server + **1 GB RAM** Postgres instance can easily handle 100–500+ shops (since public pages are read-heavy and easily cached).

---

## 4. Investment & Running Cost Estimate (India)

*Note: Estimates exclude developer salaries if you are building it in-house.*

### A. One-Time / Annual Fixed Costs
| Item | Estimated Cost | Notes |
| :--- | :--- | :--- |
| Domain Name (`.in` / `.com`) | ₹800 – ₹1,200 / year | ~\$10–\$15/year |
| DLT Registration (Optional / Later) | ₹0 for MVP (~₹5,900/yr if adding SMS later) | Not needed since MVP uses free Email OTP |
| Regulatory / Legal Circular Review | Variable | Confirming exact UP FSDA requirements before public compliance claims |

### B. Monthly Infrastructure Cost by Stage

| Stage | App + Database + Storage | OTP / Messaging | Total Monthly Cost | Cost Per Shop |
| :--- | :--- | :--- | :--- | :--- |
| **Pilot (5–20 shops)** | ₹0 *(Free tiers)* | ₹0 *(Email OTP)* | **₹0 / mo** | **₹0** |
| **Early (100 shops)** | ₹2,000 – ₹4,000 *(Managed DB + App + R2)* | ₹0 *(Email OTP)* | **₹2,000 – ₹4,000 / mo** | **~₹20 – ₹40** |
| **Growth (1,000 shops)** | ₹6,000 – ₹12,000 *(4GB App/DB + Backups + R2)* | ₹0 – ₹500 *(Email tier)* | **₹6,000 – ₹12,500 / mo** | **~₹6 – ₹13** |

### C. Quick Unit Economics Check
- Even at a modest subscription of **₹199–₹499/month** (or **₹2,000–₹3,000/year**) per pharmacy, infrastructure cost is only **₹10–₹45 per shop/month**, leaving healthy margins to cover support and assisted onboarding.
