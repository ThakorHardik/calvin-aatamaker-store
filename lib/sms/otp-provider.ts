import crypto from "crypto";

export type SmsProviderName = "msg91" | "twilio" | "none";

export function getConfiguredSmsProvider(): SmsProviderName {
  if (process.env.MSG91_AUTH_KEY && process.env.MSG91_TEMPLATE_ID) {
    return "msg91";
  }
  if (
    process.env.TWILIO_ACCOUNT_SID &&
    process.env.TWILIO_AUTH_TOKEN &&
    process.env.TWILIO_FROM_NUMBER
  ) {
    return "twilio";
  }
  return "none";
}

export function isSmsProviderConfigured(): boolean {
  return getConfiguredSmsProvider() !== "none";
}

export function getHmacSecret(): string {
  const secret = process.env.OTP_HMAC_SECRET?.trim() || "";
  if (secret.length < 32) {
    throw new Error(
      "OTP_HMAC_SECRET is missing or too short (minimum 32 characters required).",
    );
  }
  return secret;
}

export function isOtpHmacConfigured(): boolean {
  return (process.env.OTP_HMAC_SECRET?.trim().length ?? 0) >= 32;
}

export function generateNumericOtp(length = 6): string {
  const max = 10 ** length;
  const num = crypto.randomInt(0, max);
  return num.toString().padStart(length, "0");
}

export function computeOtpHmac(challengeId: string, otp: string): string {
  const secret = getHmacSecret();
  return crypto
    .createHmac("sha256", secret)
    .update(`${challengeId}:${otp}`)
    .digest("hex");
}

export function verifyOtpHmac(
  challengeId: string,
  otp: string,
  expectedHex: string,
): boolean {
  const actualHex = computeOtpHmac(challengeId, otp);
  const a = Buffer.from(actualHex, "hex");
  const b = Buffer.from(expectedHex, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function hashClientIp(ip: string): string {
  const secret = getHmacSecret();
  return crypto.createHmac("sha256", secret).update(ip).digest("hex");
}

export type SmsDispatchResult =
  | { ok: true; provider: SmsProviderName; providerRef: string }
  | { ok: false; uncertain: boolean; status?: number; error: string };

export async function sendSmsOtp(
  phoneE164: string,
  otp: string,
): Promise<SmsDispatchResult> {
  const provider = getConfiguredSmsProvider();
  if (provider === "none") {
    return {
      ok: false,
      uncertain: false,
      status: 503,
      error: "SMS provider is not configured.",
    };
  }

  try {
    if (provider === "msg91") {
      const mobile = phoneE164.replace(/^\+/, "");
      const res = await fetch("https://control.msg91.com/api/v5/otp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          authkey: process.env.MSG91_AUTH_KEY!,
        },
        body: JSON.stringify({
          template_id: process.env.MSG91_TEMPLATE_ID!,
          mobile,
          otp,
        }),
        signal: AbortSignal.timeout(10_000),
      });

      if (res.status === 429) {
        return {
          ok: false,
          uncertain: false,
          status: 429,
          error: "SMS provider rate limit reached. Please try again shortly.",
        };
      }
      if (res.status >= 500) {
        return {
          ok: false,
          uncertain: true,
          status: 502,
          error: "SMS provider is temporarily unavailable.",
        };
      }
      if (!res.ok) {
        return {
          ok: false,
          uncertain: false,
          status: 502,
          error: "Failed to dispatch OTP via SMS provider.",
        };
      }

      const data = (await res.json().catch(() => null)) as
        | { request_id?: string }
        | null;
      if (!data) {
        return {
          ok: false,
          uncertain: true,
          status: 502,
          error: "Malformed response from SMS provider.",
        };
      }
      return {
        ok: true,
        provider: "msg91",
        providerRef: data.request_id || "msg91",
      };
    }

    // Twilio REST API
    const sid = process.env.TWILIO_ACCOUNT_SID!;
    const token = process.env.TWILIO_AUTH_TOKEN!;
    const from = process.env.TWILIO_FROM_NUMBER!;
    const auth = Buffer.from(`${sid}:${token}`).toString("base64");
    const body = new URLSearchParams({
      To: phoneE164,
      From: from,
      Body: `Your CALVIN Aatamaker verification code is ${otp}. Valid for 10 minutes.`,
    });

    const res = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: body.toString(),
        signal: AbortSignal.timeout(10_000),
      },
    );

    if (res.status === 429) {
      return {
        ok: false,
        uncertain: false,
        status: 429,
        error: "SMS provider rate limit reached. Please try again shortly.",
      };
    }
    if (res.status >= 500) {
      return {
        ok: false,
        uncertain: true,
        status: 502,
        error: "SMS provider is temporarily unavailable.",
      };
    }
    if (!res.ok) {
      return {
        ok: false,
        uncertain: false,
        status: 502,
        error: "Failed to dispatch OTP via SMS provider.",
      };
    }

    const data = (await res.json().catch(() => null)) as { sid?: string } | null;
    if (!data) {
      return {
        ok: false,
        uncertain: true,
        status: 502,
        error: "Malformed response from SMS provider.",
      };
    }
    return { ok: true, provider: "twilio", providerRef: data.sid || "twilio" };
  } catch (err: unknown) {
    const isTimeoutOrAbort =
      err instanceof Error &&
      (err.name === "TimeoutError" || err.name === "AbortError");
    return {
      ok: false,
      uncertain: isTimeoutOrAbort,
      status: 504,
      error: isTimeoutOrAbort
        ? "SMS provider request timed out."
        : "Network error communicating with SMS provider.",
    };
  }
}
