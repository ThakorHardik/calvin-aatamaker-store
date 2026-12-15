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

type PostOfficeRecord = {
  name: string;
  officeType: string;
  deliveryStatus: string;
  division: string;
  region: string;
  circle: string;
  district: string;
  state: string;
};

type PincodeCheckResult = {
  valid: boolean;
  pincode: string;
  recognised: boolean;
  locality: string;
  district: string;
  state: string;
  postOffices?: PostOfficeRecord[];
  minDays?: number;
  maxDays?: number;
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
  serviceRequestUrl?: string;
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
    <div className="rounded-2xl border border-[#EAE3D8] bg-[#FBF8F4] p-4 sm:p-5 space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[17px] sm:text-[19px] font-bold tracking-tight text-[#242424] uppercase">
          Check delivery &amp; service at your pincode
        </h3>
      </div>

      {!result ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void checkPincode(pincode);
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={pincode}
            onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="Enter 6-digit PIN code"
            aria-label="6-digit pincode"
            className="flex-1 min-h-[48px] rounded-xl border border-[#DDD5C9] bg-white px-4 py-2.5 text-base font-semibold text-[#242424] outline-none focus:border-[#C82026]"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-[#C82026] px-6 py-2.5 text-sm font-bold text-white transition hover:bg-[#A6191E] disabled:opacity-60"
          >
            {loading ? <Loader2 size={15} className="animate-spin" /> : null}
            <span>Check</span>
          </button>
        </form>
      ) : (
        <div className="space-y-3 text-sm">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2">
              <MapPin size={16} className="mt-0.5 text-[#C82026] shrink-0" />
              <div>
                <div className="font-bold text-[#242424]">Pincode {result.pincode}</div>
                <div className="text-xs sm:text-sm text-[#5E5854]">
                  {result.postOffices && result.postOffices.length > 1
                    ? `${result.postOffices
                        .slice(0, 3)
                        .map((o) => o.name)
                        .join(", ")} & nearby`
                    : result.locality}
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
              className="text-xs font-bold text-[#C82026] hover:underline shrink-0"
            >
              Change
            </button>
          </div>

          <div className="space-y-2 border-t border-[#EAE3D8] pt-3 text-xs sm:text-sm">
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
                      {result.shippingCharge === 0
                        ? `Free delivery between ${result.estimatedStartDate} – ${result.estimatedEndDate} if you order now.`
                        : `Delivery (₹${result.shippingCharge}) between ${result.estimatedStartDate} – ${result.estimatedEndDate} if you order now.`}
                    </span>
                    <div className="text-[11px] text-[#5E5854]">
                      {result.cutoffMessage} Subject to address and courier confirmation.
                    </div>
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
            <div className="border-t border-[#EAE3D8] pt-3">
              <button
                type="button"
                onClick={() => setShowTerms((v) => !v)}
                aria-expanded={showTerms}
                className="flex w-full items-center justify-between text-xs font-bold uppercase tracking-wider text-[#242424] hover:text-[#C82026] transition-colors"
              >
                <span>Service Terms</span>
                {showTerms ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              </button>

              {showTerms && (
                <div className="mt-3 space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-[#5E5854]">
                    {result.serviceTerms.map((term, idx) => {
                      const colonIdx = term.indexOf(":");
                      const label = colonIdx > 0 ? term.slice(0, colonIdx + 1) : "";
                      const body = colonIdx > 0 ? term.slice(colonIdx + 1).trim() : term;
                      return (
                        <div key={idx} className="rounded-xl border border-[#EAE3D8] bg-white p-2.5 leading-relaxed">
                          {label && <span className="font-bold text-[#242424]">{label} </span>}
                          <span>{body}</span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="pt-1 text-xs">
                    <span className="font-bold text-[#242424]">Register service: </span>
                    <a
                      href={result.serviceRequestUrl || "https://forms.gle/Kcp5rPxwfji44SWNA"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold text-[#C82026] hover:underline"
                    >
                      Submit your request through our Service Request form →
                    </a>
                  </div>
                </div>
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
