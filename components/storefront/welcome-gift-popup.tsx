"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Gift,
  KeyRound,
  LoaderCircle,
  Smartphone,
  X,
} from "lucide-react";

type CampaignConfig = {
  isEnabled: boolean;
  popupDelaySeconds: number;
  discountType?: "percentage" | "fixed";
  discountValue?: number;
  minimumOrderAmount?: number;
  maximumDiscount?: number | null;
  couponExpiryDays?: number;
  firstOrderOnly?: boolean;
};

type IssuedCoupon = {
  code: string;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  minimum_order_amount: number;
  maximum_discount: number | null;
  expires_at: string;
};

const DISMISS_KEY = "calvin-welcome-gift-dismissed";
const CLAIMED_KEY = "calvin-welcome-gift-claimed";

export default function WelcomeGiftPopup() {
  const [config, setConfig] = useState<CampaignConfig | null>(null);
  const [open, setOpen] = useState(false);
  const [countryCode, setCountryCode] = useState("+91");
  const [phone, setPhone] = useState("");
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [otp, setOtp] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [coupon, setCoupon] = useState<IssuedCoupon | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/welcome-campaign")
      .then((r) => r.json())
      .then((data: CampaignConfig) => {
        if (!active || !data?.isEnabled) return;
        setConfig(data);

        try {
          const claimed = localStorage.getItem(CLAIMED_KEY);
          const dismissed = localStorage.getItem(DISMISS_KEY);
          if (claimed || dismissed) return;
        } catch {}

        const delayMs = Math.min(10, Math.max(5, data.popupDelaySeconds || 7)) * 1000;
        const timer = setTimeout(() => {
          if (active) setOpen(true);
        }, delayMs);

        return () => clearTimeout(timer);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  if (!config?.isEnabled) return null;

  function handleDismiss() {
    setOpen(false);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {}
  }

  async function handleSendOtp(e?: FormEvent) {
    e?.preventDefault();
    if (loading || (challengeId && cooldown > 0)) return;
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/welcome-campaign/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, countryCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not send OTP.");
        return;
      }
      setChallengeId(data.challengeId);
      setCooldown(60);
    } catch {
      setError("Network error while sending OTP.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: FormEvent) {
    e.preventDefault();
    if (!challengeId || loading) return;
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/welcome-campaign/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challengeId, otp }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid or expired OTP.");
        return;
      }
      setCoupon(data.coupon);
      try {
        localStorage.setItem(CLAIMED_KEY, "1");
      } catch {}
    } catch {
      setError("Network error while verifying OTP.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    if (!coupon) return;
    try {
      await navigator.clipboard.writeText(coupon.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  const offerLabel =
    config.discountType === "fixed"
      ? `₹${config.discountValue} OFF`
      : `${config.discountValue}% OFF`;

  return (
    <>
      {/* Fixed Left Floating Gift Icon */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open Welcome Gift"
        className="fixed left-4 bottom-6 z-40 inline-flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent)] text-white shadow-lg transition hover:scale-105 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40"
      >
        <Gift className="h-5 w-5" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="welcome-gift-title"
        >
          <div className="relative w-full max-w-md rounded-2xl border border-stone-200 bg-[var(--paper)] p-6 shadow-2xl">
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Close welcome gift"
              className="absolute right-4 top-4 rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-800"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 border border-amber-200">
              <Gift className="h-3.5 w-3.5" />
              <span>CALVIN Welcome Gift</span>
            </div>

            <h2
              id="welcome-gift-title"
              className="mt-3 font-display text-2xl font-bold text-stone-900"
            >
              Unlock {offerLabel} Your First Order
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              Verify your mobile number via OTP to receive your unique welcome coupon.
            </p>

            {error && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                <span>{error}</span>
              </div>
            )}

            {coupon ? (
              <div className="mt-5 space-y-4">
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span>Your unique welcome coupon is ready!</span>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-xl border border-dashed border-stone-300 bg-white px-4 py-3">
                  <span className="font-mono text-base font-bold tracking-wider text-stone-900">
                    {coupon.code}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800"
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copied ? "Copied" : "Copy"}</span>
                  </button>
                </div>

                <p className="text-xs text-stone-500 leading-relaxed">
                  Valid until{" "}
                  {new Date(coupon.expires_at).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                  {coupon.minimum_order_amount > 0
                    ? ` · Min order ₹${coupon.minimum_order_amount}`
                    : ""}
                  {config.firstOrderOnly ? " · First order only" : ""}.
                </p>
              </div>
            ) : (
              <form
                onSubmit={challengeId ? handleVerifyOtp : handleSendOtp}
                className="mt-5 space-y-4"
              >
                <div className="flex gap-2">
                  <select
                    aria-label="Country code"
                    value={countryCode}
                    disabled={Boolean(challengeId) || loading}
                    onChange={(e) => setCountryCode(e.target.value)}
                    className="rounded-xl border border-stone-300 bg-white px-2.5 py-2.5 text-xs font-medium text-stone-900"
                  >
                    <option value="+91">IN +91</option>
                    <option value="+1">US +1</option>
                    <option value="+44">UK +44</option>
                    <option value="+971">AE +971</option>
                  </select>
                  <div className="relative flex-1">
                    <Smartphone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                    <input
                      type="tel"
                      inputMode="numeric"
                      required
                      disabled={Boolean(challengeId) || loading}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="98765 43210"
                      className="w-full rounded-xl border border-stone-300 bg-white py-2.5 pl-9 pr-3 text-sm text-stone-900"
                    />
                  </div>
                </div>

                {challengeId && (
                  <div className="space-y-2">
                    <div className="relative">
                      <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={8}
                        required
                        value={otp}
                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                        placeholder="Enter 6-digit OTP"
                        className="w-full rounded-xl border border-stone-300 bg-white py-2.5 pl-9 pr-3 text-sm tracking-widest text-stone-900"
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setChallengeId(null);
                          setOtp("");
                          setError(null);
                        }}
                        className="text-stone-600 underline"
                      >
                        Change number
                      </button>
                      <button
                        type="button"
                        disabled={cooldown > 0 || loading}
                        onClick={() => handleSendOtp()}
                        className="font-semibold text-[var(--accent)] disabled:text-stone-400"
                      >
                        {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend OTP"}
                      </button>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-white transition hover:opacity-95 disabled:opacity-60"
                >
                  {loading && <LoaderCircle className="h-4 w-4 animate-spin" />}
                  <span>
                    {loading
                      ? challengeId
                        ? "Verifying..."
                        : "Sending OTP..."
                      : challengeId
                      ? "Verify & Claim Coupon"
                      : "Send OTP"}
                  </span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
