"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  Pencil,
  Phone,
  Mail,
  ShieldCheck,
  KeyRound,
  Smartphone,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { normalizePhoneToE164 } from "@/lib/phone";

type ProfileEditorProps = {
  userId: string;
  initialFullName: string;
  email: string | null;
  verifiedPhone: string | null;
  phoneConfirmedAt: string | null;
};

export default function ProfileEditor({
  userId,
  initialFullName,
  email,
  verifiedPhone,
  phoneConfirmedAt,
}: ProfileEditorProps) {
  const router = useRouter();
  const [supabase] = useState(() => createClient());
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState(initialFullName);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Inline phone linking / verification state
  const [linkingOpen, setLinkingOpen] = useState(false);
  const [countryCode, setCountryCode] = useState("+91");
  const [phoneInput, setPhoneInput] = useState("");
  const [linkingE164, setLinkingE164] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [phoneBusy, setPhoneBusy] = useState(false);

  const isPhoneVerified = Boolean(verifiedPhone && phoneConfirmedAt);
  const phoneLinkingEnabled =
    process.env.NEXT_PUBLIC_PHONE_LINKING_ENABLED === "true";

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const timer = setTimeout(() => setOtpCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(timer);
  }, [otpCooldown]);

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const cleanName = fullName.trim();
    if (cleanName.length < 2 || cleanName.length > 100) {
      setError("Please enter your full name (2–100 characters).");
      return;
    }

    setSaving(true);
    try {
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ full_name: cleanName })
        .eq("id", userId);

      if (updateError) {
        setError(updateError.message);
        setSaving(false);
        return;
      }

      setSuccess("Profile updated.");
      setEditing(false);
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  }

  async function handleRequestPhoneOtp(e?: FormEvent<HTMLFormElement>) {
    e?.preventDefault();
    if (phoneBusy || (otpSent && otpCooldown > 0)) return;
    setError(null);
    setSuccess(null);

    const normalized = normalizePhoneToE164(phoneInput, countryCode);
    if (!normalized.ok) {
      setError(normalized.error);
      return;
    }

    setPhoneBusy(true);
    try {
      const { error: updateErr } = await supabase.auth.updateUser({
        phone: normalized.e164,
      });

      if (updateErr) {
        const lower = updateErr.message.toLowerCase();
        if (
          updateErr.status === 429 ||
          lower.includes("rate limit") ||
          lower.includes("too many") ||
          lower.includes("security purposes")
        ) {
          setError("Too many OTP requests. Please wait 60 seconds before trying again.");
          setOtpCooldown(60);
        } else {
          setError(updateErr.message);
        }
        return;
      }

      setLinkingE164(normalized.e164);
      setOtpSent(true);
      setOtpCooldown(60);
      setSuccess(`OTP sent to ${normalized.e164}. Enter it below to verify.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to send OTP.");
    } finally {
      setPhoneBusy(false);
    }
  }

  async function handleVerifyPhoneOtp(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (phoneBusy) return;
    setError(null);
    setSuccess(null);

    const cleanToken = otpCode.trim();
    if (!/^\d{4,8}$/.test(cleanToken)) {
      setError("Please enter the 6-digit OTP sent to your mobile number.");
      return;
    }

    setPhoneBusy(true);
    try {
      const { error: verifyErr } = await supabase.auth.verifyOtp({
        phone: linkingE164,
        token: cleanToken,
        type: "phone_change",
      });

      if (verifyErr) {
        const lower = verifyErr.message.toLowerCase();
        if (lower.includes("expired") || lower.includes("invalid")) {
          setError("Invalid or expired OTP. Please check the code or request a new OTP.");
        } else {
          setError(verifyErr.message);
        }
        return;
      }

      const {
        data: { user: refreshedUser },
      } = await supabase.auth.getUser();

      if (!refreshedUser || refreshedUser.id !== userId) {
        setError("Session verification mismatch. Please sign in again.");
        return;
      }

      setLinkingOpen(false);
      setOtpSent(false);
      setOtpCode("");
      setPhoneInput("");
      setSuccess("Mobile number verified and linked to your account.");
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "OTP verification failed.");
    } finally {
      setPhoneBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-base font-bold text-stone-900">
          Profile Details
        </h2>
        {!editing && (
          <button
            type="button"
            onClick={() => {
              setEditing(true);
              setError(null);
              setSuccess(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-100"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Edit</span>
          </button>
        )}
      </div>

      {success && (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {editing ? (
        <form onSubmit={handleSave} className="mt-4 space-y-3">
          <div>
            <label
              htmlFor="profile-full-name"
              className="block text-xs font-semibold uppercase tracking-wider text-stone-600"
            >
              Full Name
            </label>
            <input
              id="profile-full-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white transition hover:opacity-95 disabled:opacity-60"
            >
              {saving && <LoaderCircle className="h-3.5 w-3.5 animate-spin" />}
              <span>{saving ? "Saving..." : "Save Changes"}</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => {
                setEditing(false);
                setFullName(initialFullName);
                setError(null);
              }}
              className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <dl className="mt-4 space-y-2.5 text-sm">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-stone-500">Name</dt>
            <dd className="font-medium text-stone-900">{initialFullName}</dd>
          </div>
          {email && (
            <div className="flex items-center justify-between gap-2">
              <dt className="inline-flex items-center gap-1.5 text-stone-500">
                <Mail className="h-3.5 w-3.5" />
                <span>Email</span>
              </dt>
              <dd className="font-medium text-stone-900 truncate">{email}</dd>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <dt className="inline-flex items-center gap-1.5 text-stone-500">
              <Phone className="h-3.5 w-3.5" />
              <span>Mobile</span>
            </dt>
            <dd className="inline-flex flex-wrap items-center gap-2 font-medium text-stone-900">
              {verifiedPhone ? (
                <>
                  <span>{verifiedPhone}</span>
                  {isPhoneVerified ? (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200">
                      <ShieldCheck className="h-3 w-3" />
                      Verified
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 border border-amber-200">
                      Unverified
                    </span>
                  )}
                </>
              ) : (
                <span className="text-stone-400">Not added</span>
              )}
              {phoneLinkingEnabled && !linkingOpen && (
                <button
                  type="button"
                  onClick={() => {
                    setLinkingOpen(true);
                    setOtpSent(false);
                    setOtpCode("");
                    setError(null);
                    setSuccess(null);
                  }}
                  className="text-xs font-semibold text-[var(--accent)] hover:underline"
                >
                  {isPhoneVerified
                    ? "Change Mobile Number"
                    : verifiedPhone
                    ? "Verify Mobile Number"
                    : "Add Mobile Number"}
                </button>
              )}
            </dd>
          </div>
        </dl>
      )}

      {phoneLinkingEnabled && linkingOpen && (
        <form
          onSubmit={otpSent ? handleVerifyPhoneOtp : handleRequestPhoneOtp}
          className="mt-4 rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-700">
              {otpSent ? "Verify Mobile OTP" : "Link & Verify Mobile Number"}
            </span>
            <button
              type="button"
              disabled={phoneBusy}
              onClick={() => {
                setLinkingOpen(false);
                setOtpSent(false);
                setOtpCode("");
                setError(null);
              }}
              className="text-xs font-medium text-stone-500 hover:text-stone-800"
            >
              Cancel
            </button>
          </div>

          <div className="flex gap-2">
            <select
              aria-label="Country code"
              value={countryCode}
              disabled={otpSent || phoneBusy}
              onChange={(e) => setCountryCode(e.target.value)}
              className="rounded-xl border border-stone-300 bg-white px-2.5 py-2 text-xs font-medium text-stone-900 disabled:bg-stone-100"
            >
              <option value="+91">IN +91</option>
              <option value="+1">US +1</option>
              <option value="+44">UK +44</option>
              <option value="+971">AE +971</option>
            </select>
            <div className="relative flex-1">
              <Smartphone className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
              <input
                type="tel"
                inputMode="numeric"
                required
                disabled={otpSent || phoneBusy}
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="98765 43210"
                className="w-full rounded-xl border border-stone-300 bg-white py-2 pl-8 pr-3 text-sm text-stone-900 disabled:bg-stone-100"
              />
            </div>
          </div>

          {otpSent && (
            <div className="space-y-2">
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={8}
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="Enter 6-digit OTP"
                  className="w-full rounded-xl border border-stone-300 bg-white py-2 pl-8 pr-3 text-sm tracking-widest text-stone-900"
                />
              </div>
              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  disabled={phoneBusy}
                  onClick={() => {
                    setOtpSent(false);
                    setOtpCode("");
                  }}
                  className="text-stone-600 underline hover:text-stone-900"
                >
                  Change number
                </button>
                <button
                  type="button"
                  disabled={otpCooldown > 0 || phoneBusy}
                  onClick={() => handleRequestPhoneOtp()}
                  className="font-semibold text-[var(--accent)] hover:underline disabled:text-stone-400 disabled:no-underline"
                >
                  {otpCooldown > 0 ? `Resend in ${otpCooldown}s` : "Resend OTP"}
                </button>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={phoneBusy}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-95 disabled:opacity-60"
          >
            {phoneBusy && <LoaderCircle className="h-3.5 w-3.5 animate-spin" />}
            <span>
              {phoneBusy
                ? otpSent
                  ? "Verifying..."
                  : "Sending OTP..."
                : otpSent
                ? "Verify & Link Number"
                : "Send Verification OTP"}
            </span>
          </button>
        </form>
      )}
    </div>
  );
}
