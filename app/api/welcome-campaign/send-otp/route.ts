import crypto from "crypto";
import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { normalizePhoneToE164 } from "@/lib/phone";
import {
  computeOtpHmac,
  generateNumericOtp,
  getConfiguredSmsProvider,
  hashClientIp,
  isOtpHmacConfigured,
  isSmsProviderConfigured,
  sendSmsOtp,
} from "@/lib/sms/otp-provider";

export async function POST(request: Request) {
  try {
    if (
      process.env.NEXT_PUBLIC_WELCOME_CAMPAIGN_ENABLED !== "true" ||
      !isSmsProviderConfigured() ||
      !isOtpHmacConfigured()
    ) {
      return NextResponse.json(
        { error: "Welcome reward SMS verification is currently unavailable." },
        { status: 503 },
      );
    }

    const body = (await request.json().catch(() => ({}))) as {
      phone?: string;
      countryCode?: string;
    };

    const normalized = normalizePhoneToE164(
      body.phone || "",
      body.countryCode || "+91",
    );
    if (!normalized.ok) {
      return NextResponse.json({ error: normalized.error }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: campaign } = await admin
      .from("welcome_campaign_settings")
      .select("is_enabled, starts_at, ends_at")
      .eq("campaign_key", "welcome_gift")
      .maybeSingle();

    if (!campaign?.is_enabled) {
      return NextResponse.json(
        { error: "Welcome campaign is not active." },
        { status: 403 },
      );
    }

    const now = Date.now();
    if (campaign.starts_at && new Date(campaign.starts_at).getTime() > now) {
      return NextResponse.json(
        { error: "Welcome campaign has not started yet." },
        { status: 403 },
      );
    }
    if (campaign.ends_at && new Date(campaign.ends_at).getTime() < now) {
      return NextResponse.json(
        { error: "Welcome campaign has ended." },
        { status: 403 },
      );
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const forwardedFor = request.headers.get("x-forwarded-for") || "unknown";
    const clientIp = forwardedFor.split(",")[0].trim();
    const ipHash = hashClientIp(clientIp);

    const challengeId = crypto.randomUUID();
    const otp = generateNumericOtp(6);
    const otpHmac = computeOtpHmac(challengeId, otp);
    const expiresAt = new Date(now + 10 * 60_000).toISOString();

    // Atomic reservation (serializes per-phone & enforces IP rate limit)
    const { data: reserveRes, error: reserveErr } = await admin.rpc(
      "reserve_otp_challenge",
      {
        p_challenge_id: challengeId,
        p_phone_e164: normalized.e164,
        p_user_id: user?.id ?? null,
        p_purpose: "welcome_reward",
        p_provider: getConfiguredSmsProvider(),
        p_otp_hmac: otpHmac,
        p_ip_hash: ipHash,
        p_expires_at: expiresAt,
      },
    );

    if (reserveErr) {
      return NextResponse.json(
        { error: "Could not initialize OTP challenge." },
        { status: 500 },
      );
    }

    const reservation = reserveRes as { ok: boolean; code?: string; error?: string } | null;
    if (!reservation?.ok) {
      return NextResponse.json(
        { error: reservation?.error || "Too many OTP requests." },
        { status: 429 },
      );
    }

    const smsResult = await sendSmsOtp(normalized.e164, otp);
    if (!smsResult.ok) {
      // Only mark failed on definite rejection; keep reservation on uncertain timeout/5xx
      if (!smsResult.uncertain) {
        await admin
          .from("phone_otp_challenges")
          .update({ status: "failed", otp_hmac: null })
          .eq("id", challengeId);
      }
      return NextResponse.json(
        { error: smsResult.error },
        { status: smsResult.status || 502 },
      );
    }

    await admin
      .from("phone_otp_challenges")
      .update({ provider_ref: smsResult.providerRef })
      .eq("id", challengeId);

    return NextResponse.json({
      challengeId,
      expiresInSeconds: 600,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to process OTP request." },
      { status: 500 },
    );
  }
}
