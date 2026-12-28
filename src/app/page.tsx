import Link from "next/link";
import { BRAND_NAME } from "@/lib/theme";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FB]">
      <header className="bg-white border-b border-[#C4C5D5]">
        <div className="max-w-5xl mx-auto px-4 md:px-6 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[#00288E] text-[24px]" aria-hidden="true">
              local_pharmacy
            </span>
            <span className="font-headline font-bold text-[18px] text-[#191C1E]">
              {BRAND_NAME}
            </span>
          </div>
          <Link
            href="/login"
            className="px-4 py-2 rounded-lg bg-[#00288E] text-white text-[13px] font-semibold hover:bg-[#1E40AF]"
          >
            Owner Sign In
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 md:px-6 py-12 flex flex-col gap-10">
        <section className="max-w-2xl flex flex-col gap-4">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EDEEF0] border border-[#C4C5D5] text-[#00288E] text-[12px] font-semibold self-start">
            Digital Storefront &amp; Medicine Availability
          </span>
          <h1 className="font-headline font-bold text-[30px] md:text-[38px] text-[#191C1E] leading-tight">
            One clean web page, live stock list, and QR poster for your pharmacy.
          </h1>
          <p className="text-[16px] text-[#444653]">
            Enter your pharmacy details, pharmacist information, and medicine stock once. Get a
            fast mobile page and a printable counter QR poster in minutes.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#00288E] text-white font-semibold text-[15px] hover:bg-[#1E40AF]"
            >
              <span>Create Your Pharmacy Page</span>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                arrow_forward
              </span>
            </Link>
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <article className="bg-white border border-[#C4C5D5] rounded-xl p-5 flex flex-col gap-2">
            <span className="material-symbols-outlined text-[#00288E] text-[26px]">storefront</span>
            <h2 className="font-headline font-bold text-[17px] text-[#191C1E]">
              1. Public Pharmacy Page
            </h2>
            <p className="text-[14px] text-[#444653]">
              Displays your store address, hours, Call/WhatsApp buttons, drug licence details, and
              registered pharmacist without login.
            </p>
          </article>

          <article className="bg-white border border-[#C4C5D5] rounded-xl p-5 flex flex-col gap-2">
            <span className="material-symbols-outlined text-[#006A61] text-[26px]">inventory_2</span>
            <h2 className="font-headline font-bold text-[17px] text-[#191C1E]">
              2. Easy Stock Updates
            </h2>
            <p className="text-[14px] text-[#444653]">
              Upload any billing software Excel/CSV export with 1-time column matching. Customers
              only see Available or Out of Stock.
            </p>
          </article>

          <article className="bg-white border border-[#C4C5D5] rounded-xl p-5 flex flex-col gap-2">
            <span className="material-symbols-outlined text-[#15803D] text-[26px]">qr_code_2</span>
            <h2 className="font-headline font-bold text-[17px] text-[#191C1E]">
              3. Permanent QR Poster
            </h2>
            <p className="text-[14px] text-[#444653]">
              Download an A4 print-ready counter poster with your store name, accent color, and
              permanent QR code.
            </p>
          </article>
        </section>
      </main>

      <footer className="border-t border-[#C4C5D5] bg-[#F2F4F6] py-4 px-4 text-center text-[12px] text-[#444653]">
        {BRAND_NAME} — Not an official government portal or licence issuer.
      </footer>
    </div>
  );
}
