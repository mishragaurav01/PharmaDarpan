"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BRAND_NAME } from "@/lib/theme";

interface OwnerShellProps {
  storeName: string;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "Home", mobileLabel: "Home", icon: "home" },
  { href: "/dashboard/stock", label: "Stock Manager", mobileLabel: "Stock", icon: "inventory_2" },
  { href: "/dashboard/qr", label: "QR & Poster", mobileLabel: "QR Poster", icon: "qr_code_2" },
  { href: "/dashboard/settings", label: "Settings", mobileLabel: "Settings", icon: "settings" },
];

export function OwnerShell({ storeName, children }: OwnerShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FB] pb-16 md:pb-0">
      {/* Desktop & Mobile Top Header */}
      <header className="bg-white border-b border-[#C4C5D5]">
        <div className="max-w-5xl mx-auto px-4 md:px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <Link href="/dashboard" className="flex items-center gap-1.5 min-w-0">
              <span className="material-symbols-outlined text-[#00288E] text-[22px] shrink-0" aria-hidden="true">
                local_pharmacy
              </span>
              <div className="flex flex-col min-w-0">
                <span className="text-[11px] font-semibold text-[#00288E] leading-none md:hidden">
                  {BRAND_NAME} Owner
                </span>
                <span className="font-headline font-bold text-[16px] text-[#191C1E] truncate">
                  {storeName}
                </span>
              </div>
            </Link>

            <nav aria-label="Owner navigation" className="hidden md:flex items-center gap-1">
              {NAV_ITEMS.map((item) => {
                const active =
                  item.href === "/dashboard"
                    ? pathname === "/dashboard"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`px-3 py-1.5 rounded-lg text-[13px] font-semibold transition-colors ${
                      active
                        ? "bg-[#EDEEF0] text-[#00288E]"
                        : "text-[#444653] hover:text-[#191C1E]"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#C4C5D5] text-[12px] font-semibold text-[#444653] hover:text-[#191C1E] bg-white shrink-0"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              logout
            </span>
            <span>Sign out</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 md:px-6 py-6 md:py-8">
        {children}
      </main>

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Mobile owner navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-[#C4C5D5] grid grid-cols-4 py-1.5"
      >
        {NAV_ITEMS.map((item) => {
          const active =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center py-1 ${
                active ? "text-[#00288E]" : "text-[#444653]"
              }`}
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                {item.icon}
              </span>
              <span className="text-[11px] font-medium">{item.mobileLabel}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
