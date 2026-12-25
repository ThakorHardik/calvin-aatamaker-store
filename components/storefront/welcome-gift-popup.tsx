"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  Copy,
  Gift,
  Mail,
  Smartphone,
  X,
} from "lucide-react";

type CampaignConfig = {
  isEnabled: boolean;
  campaignName?: string;
  popupHeading?: string;
  popupDescription?: string;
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
  const [customerName, setCustomerName] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [coupon, setCoupon] = useState<IssuedCoupon | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const loadCampaign = () => {
      fetch("/api/welcome-campaign", { cache: "no-store" })
        .then((r) => r.json())
        .then((data: CampaignConfig) => {
          if (!active) return;
          if (!data?.isEnabled) {
            setConfig(null);
            setOpen(false);
            return;
          }
          setConfig(data);

          try {
            const claimed = localStorage.getItem(CLAIMED_KEY);
            const dismissed = localStorage.getItem(DISMISS_KEY);
            const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
            const isDismissedRecently =
              Boolean(dismissed) && Date.now() - Number(dismissed) < sevenDaysMs;
            if (claimed || isDismissedRecently) return;
          } catch {}

          const delayMs = Math.min(10, Math.max(5, data.popupDelaySeconds || 5)) * 1000;
          if (timer) clearTimeout(timer);
          timer = setTimeout(() => {
            if (active) setOpen(true);
          }, delayMs);
        })
        .catch(() => {});
    };

    loadCampaign();

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        loadCampaign();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      active = false;
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  useEffect(() => {
    if (!coupon) return;
    const timer = setTimeout(() => {
      setOpen(false);
    }, 9000);
    return () => clearTimeout(timer);
  }, [coupon]);

  function handleDismiss() {
    setOpen(false);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {}
  }

  async function handleClaim(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (customerName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (!phone.trim() && !email.trim()) {
      setError("Please enter your mobile number or email address.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/welcome-campaign/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: customerName.trim(),
          phone: phone.trim() ? `${countryCode}${phone.trim()}` : undefined,
          email: email.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not unlock welcome gift.");
        return;
      }

      setCoupon(data.coupon);
      try {
        localStorage.setItem(CLAIMED_KEY, data.coupon.code);
      } catch {}
    } catch {
      setError("Network error while unlocking your welcome gift.");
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

  if (!config?.isEnabled) return null;

  const offerLabel =
    config.discountType === "fixed"
      ? `₹${Number(config.discountValue ?? 0).toLocaleString("en-IN")} OFF`
      : `${config.discountValue ?? 10}% OFF`;

  return (
    <>
      {!open && !coupon && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Welcome Gift"
          className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-[#C82026] px-4 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-xl transition hover:bg-[#A61A20]"
        >
          <Gift className="h-4 w-4" />
          <span>Get {offerLabel}</span>
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="welcome-gift-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div className="relative w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-2xl">
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Close welcome gift"
              className="absolute right-4 top-4 rounded-full p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="inline-flex items-center gap-2 rounded-full bg-red-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#C82026]">
              <Gift className="h-3.5 w-3.5" />
              <span>Welcome to CALVIN</span>
            </div>

            <h2
              id="welcome-gift-title"
              className="mt-3 font-display text-2xl font-bold text-stone-900"
            >
              {coupon
                ? "Your Welcome Gift Is Unlocked!"
                : config.popupHeading || `Get ${offerLabel} Your First Order`}
            </h2>
            {!coupon && (
              <p className="mt-1 text-sm text-stone-600">
                {config.popupDescription ||
                  "Sign in with your name and mobile number or email to unlock your exclusive welcome discount."}
              </p>
            )}

            {error && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                <span>{error}</span>
              </div>
            )}

            {coupon ? (
              <div className="mt-5 space-y-4">
                <div className="rounded-xl border border-dashed border-[#C82026]/50 bg-red-50/40 p-4 text-center">
                  <div className="text-xs font-medium text-stone-600">
                    Your Exclusive Coupon Code
                  </div>
                  <div className="mt-2 flex items-center justify-center gap-3">
                    <span className="font-mono text-2xl font-extrabold tracking-widest text-[#C82026]">
                      {coupon.code}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#C82026] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#A61A20]"
                    >
                      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{copied ? "Copied!" : "Copy Code"}</span>
                    </button>
                  </div>
                  <p className="mt-2.5 text-xs text-stone-600">
                    {coupon.discount_type === "fixed"
                      ? `₹${coupon.discount_value} OFF`
                      : `${coupon.discount_value}% OFF`}
                    {coupon.minimum_order_amount > 0
                      ? ` · Min order ₹${coupon.minimum_order_amount.toLocaleString("en-IN")}`
                      : ""}
                    {coupon.maximum_discount
                      ? ` · Max discount ₹${coupon.maximum_discount.toLocaleString("en-IN")}`
                      : ""}
                    {" · "}
                    Expires {new Date(coupon.expires_at).toLocaleDateString("en-IN")}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="w-full rounded-xl bg-stone-900 py-2.5 text-sm font-semibold text-white hover:bg-stone-800"
                >
                  Continue Shopping
                </button>
              </div>
            ) : (
              <form onSubmit={handleClaim} className="mt-5 space-y-3">
                <div>
                  <input
                    type="text"
                    required
                    disabled={loading}
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Your Full Name *"
                    aria-label="Your Full Name"
                    className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 outline-none focus:border-[#C82026]"
                  />
                </div>

                <div className="flex gap-2">
                  <select
                    aria-label="Country code"
                    value={countryCode}
                    disabled={loading}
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
                      disabled={loading}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Mobile Number"
                      aria-label="Mobile Number"
                      className="w-full rounded-xl border border-stone-300 bg-white py-2.5 pl-9 pr-3 text-sm text-stone-900 outline-none focus:border-[#C82026]"
                    />
                  </div>
                </div>

                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                  <input
                    type="email"
                    disabled={loading}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Or Email Address"
                    aria-label="Email Address"
                    className="w-full rounded-xl border border-stone-300 bg-white py-2.5 pl-9 pr-3 text-sm text-stone-900 outline-none focus:border-[#C82026]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-[#C82026] py-2.5 text-sm font-semibold text-white transition hover:bg-[#A61A20] disabled:opacity-60"
                >
                  {loading ? "Unlocking..." : `Unlock ${offerLabel}`}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
