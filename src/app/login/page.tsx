"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { BRAND_NAME } from "@/lib/theme";

const COPY = {
  en: {
    portal: "Pharmacy Owner Portal",
    title: "Sign in with your email",
    subtitle: "No password needed. We will send a 6-digit OTP to your email address.",
    emailLabel: "Registered Email Address",
    emailPlaceholder: "owner@sharmamedical.in",
    sendOtp: "Send 6-Digit OTP",
    sending: "Sending...",
    otpLabel: "Enter 6-Digit OTP",
    sentTo: "OTP sent to",
    resendIn: "Resend in",
    resend: "Resend OTP",
    verify: "Verify & Open Dashboard",
    verifying: "Verifying...",
    changeEmail: "Change email",
    privacy: "Your email is used only for account sign-in and is never shown publicly.",
  },
  hi: {
    portal: "फार्मेसी मालिक पोर्टल",
    title: "अपने ईमेल से साइन इन करें",
    subtitle: "पासवर्ड की ज़रूरत नहीं। हम आपके ईमेल पर 6-अंकों का OTP भेजेंगे।",
    emailLabel: "ईमेल पता",
    emailPlaceholder: "owner@sharmamedical.in",
    sendOtp: "6-अंकों का OTP भेजें",
    sending: "भेजा जा रहा है...",
    otpLabel: "6-अंकों का OTP दर्ज करें",
    sentTo: "OTP भेजा गया:",
    resendIn: "पुनः भेजें",
    resend: "OTP पुनः भेजें",
    verify: "सत्यापित करें और डैशबोर्ड खोलें",
    verifying: "सत्यापन जारी...",
    changeEmail: "ईमेल बदलें",
    privacy: "आपका ईमेल केवल लॉगिन के लिए है और सार्वजनिक रूप से नहीं दिखाया जाता।",
  },
};

export default function LoginPage() {
  const router = useRouter();
  const [lang, setLang] = useState<"en" | "hi">("en");
  const [email, setEmail] = useState("");
  const [step, setStep] = useState<"email" | "otp">("email");
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const t = COPY[lang];

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function handleRequestOtp(e?: React.FormEvent) {
    if (e) e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/request-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not send OTP.");
        return;
      }
      setDevCode(data.devCode || null);
      setStep("otp");
      setCooldown(30);
      setTimeout(() => inputRefs.current[0]?.focus(), 50);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    const code = digits.join("");
    if (code.length !== 6) {
      setError("Please enter all 6 digits.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid code.");
        return;
      }
      router.push(data.hasPharmacy ? "/dashboard" : "/setup");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleDigitChange(index: number, value: string) {
    const clean = value.replace(/\D/g, "");
    if (!clean) {
      const next = [...digits];
      next[index] = "";
      setDigits(next);
      return;
    }
    if (clean.length > 1) {
      const pasted = clean.slice(0, 6).split("");
      const next = ["", "", "", "", "", ""];
      pasted.forEach((d, idx) => (next[idx] = d));
      setDigits(next);
      inputRefs.current[Math.min(pasted.length, 5)]?.focus();
      return;
    }
    const next = [...digits];
    next[index] = clean;
    setDigits(next);
    if (index < 5) inputRefs.current[index + 1]?.focus();
  }

  function handleDigitKeyDown(index: number, e: React.KeyboardEvent) {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FB]">
      <header className="bg-white border-b border-[#C4C5D5] px-4 py-3">
        <div className="max-w-md mx-auto flex items-center justify-between gap-2">
          <Link href="/" className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[#00288E] text-[22px]" aria-hidden="true">
              local_pharmacy
            </span>
            <span className="font-headline font-bold text-[18px] text-[#191C1E]">
              {BRAND_NAME}
            </span>
          </Link>
          <div className="inline-flex items-center bg-[#EDEEF0] rounded-full p-1 border border-[#C4C5D5]">
            <button
              type="button"
              onClick={() => setLang("en")}
              className={`px-2.5 py-0.5 rounded-full text-[12px] font-medium ${
                lang === "en"
                  ? "bg-white text-[#00288E] border border-[#C4C5D5]"
                  : "text-[#444653]"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang("hi")}
              className={`px-2.5 py-0.5 rounded-full text-[12px] font-medium ${
                lang === "hi"
                  ? "bg-white text-[#00288E] border border-[#C4C5D5]"
                  : "text-[#444653]"
              }`}
            >
              हिंदी
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 px-4 py-8 flex flex-col justify-center max-w-md w-full mx-auto gap-6">
        <div className="flex flex-col gap-1">
          <span className="text-[12px] font-semibold text-[#00288E]">{t.portal}</span>
          <h1 className="font-headline font-bold text-[22px] text-[#191C1E]">{t.title}</h1>
          <p className="text-[14px] text-[#444653]">{t.subtitle}</p>
        </div>

        <form
          onSubmit={step === "email" ? handleRequestOtp : handleVerifyOtp}
          className="bg-white border border-[#C4C5D5] rounded-xl p-5 flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="email-input" className="text-[12px] font-semibold text-[#191C1E]">
                {t.emailLabel}
              </label>
              {step === "otp" && (
                <button
                  type="button"
                  onClick={() => {
                    setStep("email");
                    setDigits(["", "", "", "", "", ""]);
                    setError("");
                  }}
                  className="text-[12px] font-semibold text-[#00288E] hover:underline"
                >
                  {t.changeEmail}
                </button>
              )}
            </div>
            <input
              id="email-input"
              type="email"
              required
              disabled={step === "otp"}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t.emailPlaceholder}
              className="w-full rounded-lg border border-[#C4C5D5] bg-white py-2.5 px-3 text-[14px] text-[#191C1E] disabled:bg-[#F2F4F6] focus:border-[#00288E] focus:ring-1 focus:ring-[#00288E] outline-none"
            />
          </div>

          {step === "otp" && (
            <div className="flex flex-col gap-2 pt-3 border-t border-[#C4C5D5]">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[12px] font-semibold text-[#191C1E]">{t.otpLabel}</label>
                {cooldown > 0 ? (
                  <span className="text-[12px] text-[#006A61] tabular-nums">
                    {t.resendIn} 00:{String(cooldown).padStart(2, "0")}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleRequestOtp()}
                    className="text-[12px] font-semibold text-[#00288E] hover:underline"
                  >
                    {t.resend}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-6 gap-2">
                {digits.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      inputRefs.current[idx] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={digit}
                    onChange={(e) => handleDigitChange(idx, e.target.value)}
                    onKeyDown={(e) => handleDigitKeyDown(idx, e)}
                    aria-label={`OTP digit ${idx + 1}`}
                    className="w-full text-center py-2.5 rounded-lg border border-[#00288E] bg-white font-mono text-[18px] font-bold text-[#191C1E] focus:ring-1 focus:ring-[#00288E] outline-none"
                  />
                ))}
              </div>
              <p className="text-[12px] text-[#444653]">
                {t.sentTo} <span className="font-medium text-[#191C1E]">{email}</span>
              </p>

              {devCode && (
                <div className="rounded-lg bg-[#FEF3C7] border border-[#B45309] px-3 py-2 text-[12px] text-[#78350F]">
                  Demo mode (no SMTP set): your OTP is{" "}
                  <span className="font-mono font-bold">{devCode}</span>
                </div>
              )}
            </div>
          )}

          {error && (
            <div className="rounded-lg bg-[#FFDAD6] px-3 py-2 text-[13px] font-medium text-[#93000A]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#00288E] text-white hover:bg-[#1E40AF] font-semibold text-[14px] disabled:opacity-60 transition-colors"
          >
            <span>
              {step === "email"
                ? loading
                  ? t.sending
                  : t.sendOtp
                : loading
                  ? t.verifying
                  : t.verify}
            </span>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_forward
            </span>
          </button>
        </form>

        <div className="flex items-center justify-center gap-1.5 text-[#444653] text-center">
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            lock
          </span>
          <span className="text-[12px]">{t.privacy}</span>
        </div>
      </main>
    </div>
  );
}
