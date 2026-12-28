export const BRAND_NAME = "PharmaDarpan";

export type AccentColorKey = "indigo" | "teal" | "green" | "terracotta";

export const ACCENT_PRESETS: Record<
  AccentColorKey,
  {
    label: string;
    primary: string;
    primaryHover: string;
    softBg: string;
    softText: string;
    swatchClass: string;
  }
> = {
  indigo: {
    label: "Civic Indigo",
    primary: "#00288E",
    primaryHover: "#1E40AF",
    softBg: "#E1E1F2",
    softText: "#00288E",
    swatchClass: "bg-[#00288E]",
  },
  teal: {
    label: "Clinical Teal",
    primary: "#006A61",
    primaryHover: "#004D46",
    softBg: "#CCFBF1",
    softText: "#004D46",
    swatchClass: "bg-[#006A61]",
  },
  green: {
    label: "Pharmacy Green",
    primary: "#15803D",
    primaryHover: "#14532D",
    softBg: "#DCFCE7",
    softText: "#14532D",
    swatchClass: "bg-[#15803D]",
  },
  terracotta: {
    label: "Warm Terracotta",
    primary: "#611E00",
    primaryHover: "#872D00",
    softBg: "#FFEDD5",
    softText: "#611E00",
    swatchClass: "bg-[#611E00]",
  },
};

export function getAccentPreset(key?: string | null) {
  if (key && key in ACCENT_PRESETS) {
    return ACCENT_PRESETS[key as AccentColorKey];
  }
  return ACCENT_PRESETS.indigo;
}

export function formatIstDateTime(date: Date | string | null | undefined): string {
  if (!date) return "Not published yet";
  const d = typeof date === "string" ? new Date(date) : date;
  return (
    new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(d) + " IST"
  );
}

export function getDaysSince(date: Date | string | null | undefined): number | null {
  if (!date) return null;
  const d = typeof date === "string" ? new Date(date) : date;
  return Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24));
}

export function slugifyStoreName(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return base || "pharmacy";
}
