/**
 * Normalizes a phone number to E.164 format.
 * Defaults to India (+91) when a 10-digit Indian mobile number is provided.
 */
export function normalizePhoneToE164(
  rawPhone: string,
  defaultCountryCode = "+91",
): { ok: true; e164: string; local10: string } | { ok: false; error: string } {
  const trimmed = rawPhone.trim();
  if (!trimmed) {
    return { ok: false, error: "Please enter your mobile number." };
  }

  const digitsOnly = trimmed.replace(/\D/g, "");
  const cleanCode = defaultCountryCode.startsWith("+")
    ? defaultCountryCode
    : `+${defaultCountryCode.replace(/\D/g, "")}`;

  if (cleanCode === "+91") {
    let local10 = digitsOnly;
    if (local10.length === 12 && local10.startsWith("91")) {
      local10 = local10.slice(2);
    } else if (local10.length === 11 && local10.startsWith("0")) {
      local10 = local10.slice(1);
    }

    if (!/^[6-9]\d{9}$/.test(local10)) {
      return {
        ok: false,
        error: "Please enter a valid 10-digit Indian mobile number.",
      };
    }

    return { ok: true, e164: `+91${local10}`, local10 };
  }

  if (digitsOnly.length < 7 || digitsOnly.length > 15) {
    return { ok: false, error: "Please enter a valid mobile number." };
  }

  const e164 = trimmed.startsWith("+")
    ? `+${digitsOnly}`
    : `${cleanCode}${digitsOnly}`;

  return { ok: true, e164, local10: digitsOnly };
}
