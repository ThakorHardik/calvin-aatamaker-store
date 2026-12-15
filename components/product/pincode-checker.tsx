"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Loader2,
  MapPin,
  Truck,
  Wrench,
  XCircle,
} from "lucide-react";

type PincodeCheckResult = {
  valid: boolean;
  pincode: string;
  recognised: boolean;
  locality: string;
  district: string;
  state: string;
  deliveryAvailable: boolean;
  serviceAvailable: boolean;
  codMode: "full_online" | "cod" | "partial_cod";
  partialCodAdvance: number;
  partialCodMethod: string;
  shippingCharge: number;
  estimatedStartDate: string;
  estimatedEndDate: string;
  cutoffMessage: string;
  remoteAreaNote?: string | null;
  serviceTerms?: string[];
};

const STORAGE_KEY = "calvin-checked-pincode";

export function PincodeChecker() {
  const [pincode, setPincode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PincodeCheckResult | null>(null);
  const [showTerms, setShowTerms] = useState(false);

  const checkPincode = async (codeToCheck: string) => {
    const clean = codeToCheck.trim();
    if (!/^[1-9]\d{5}$/.test(clean)) {
      setError("Please enter a valid 6-digit Indian pincode.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/pincode?code=${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (!res.ok || !data.valid) {
        setError(data.error || "Unable to verify this pincode.");
        setResult(null);
      } else {
        setResult(data);
        try {
          window.localStorage.setItem(STORAGE_KEY, clean);
        } catch {
          // ignore storage errors
        }
      }
    } catch {
      setError("Network error while checking pincode. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved && /^[1-9]\d{5}$/.test(saved)) {
        setPincode(saved);
        void checkPincode(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  return (
    <div className="rounded-2xl border border-[#EAE3D8] bg-[#FBF8F4] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-[#242424]">
          Check delivery &amp; service at your pincode
        </span>
      </div>

      {!result ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void checkPincode(pincode);
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={pincode}
            onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="Enter 6-digit pincode"
            aria-label="6-digit pincode"
            className="flex-1 min-h-[42px] rounded-xl border border-[#DDD5C9] bg-white px-3.5 py-2 text-sm font-semibold text-[#242424] outline-none focus:border-[#C82026]"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#C82026] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#A6191E] disabled:opacity-60"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : null}
            <span>Check</span>
          </button>
        </form>
      ) : (
        <div className="space-y-2.5 text-xs">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2">
              <MapPin size={15} className="mt-0.5 text-[#C82026] shrink-0" />
              <div>
                <div className="font-bold text-[#242424]">Pincode {result.pincode}</div>
                <div className="text-[#5E5854]">
                  {result.locality}
                  {result.district ? ` – ${result.district}` : ""}
                  {result.state ? `, ${result.state}` : ""}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setResult(null);
                setError(null);
              }}
              className="text-[11px] font-bold text-[#C82026] hover:underline shrink-0"
            >
              Change Pincode
            </button>
          </div>

          <div className="space-y-1.5 border-t border-[#EAE3D8] pt-2.5">
            <div className="flex items-start gap-2">
              {result.deliveryAvailable ? (
                <Truck size={14} className="mt-0.5 text-emerald-700 shrink-0" />
              ) : (
                <XCircle size={14} className="mt-0.5 text-[#C82026] shrink-0" />
              )}
              <div>
                {result.deliveryAvailable ? (
                  <>
                    <span className="font-semibold text-[#242424]">
                      {result.shippingCharge === 0 ? "Free delivery" : `Delivery ₹${result.shippingCharge}`} estimated between{" "}
                      {result.estimatedStartDate} and {result.estimatedEndDate}
                    </span>
                    <div className="text-[11px] text-[#5E5854]">{result.cutoffMessage}</div>
                  </>
                ) : (
                  <span className="font-semibold text-[#C82026]">
                    Delivery is not yet configured for this pincode.
                  </span>
                )}
              </div>
            </div>

            {result.deliveryAvailable && (
              <div className="flex items-start gap-2">
                <CreditCard size={14} className="mt-0.5 text-[#5E5854] shrink-0" />
                <span className="text-[#242424]">
                  {result.codMode === "cod"
                    ? "Cash on Delivery available."
                    : result.codMode === "partial_cod"
                    ? `Partial COD available (₹${result.partialCodAdvance.toLocaleString("en-IN")} advance by ${result.partialCodMethod}).`
                    : "Full online payment available."}
                </span>
              </div>
            )}

            <div className="flex items-start gap-2">
              {result.serviceAvailable ? (
                <CheckCircle2 size={14} className="mt-0.5 text-emerald-700 shrink-0" />
              ) : (
                <Wrench size={14} className="mt-0.5 text-[#5E5854] shrink-0" />
              )}
              <span className="text-[#242424]">
                {result.serviceAvailable
                  ? "After-sales service available in your area."
                  : "After-sales support available via CALVIN central service desk."}
              </span>
            </div>
          </div>

          {Array.isArray(result.serviceTerms) && result.serviceTerms.length > 0 && (
            <div className="border-t border-[#EAE3D8] pt-2">
              <button
                type="button"
                onClick={() => setShowTerms((v) => !v)}
                className="flex w-full items-center justify-between text-[11px] font-bold text-[#242424]"
              >
                <span>Service Terms</span>
                {showTerms ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>
              {showTerms && (
                <ul className="mt-2 space-y-1 text-[11px] text-[#5E5854] list-disc pl-4">
                  {result.serviceTerms.map((term, idx) => (
                    <li key={idx}>{term}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="text-xs font-semibold text-[#C82026]">
          {error}
        </p>
      )}
    </div>
  );
}
