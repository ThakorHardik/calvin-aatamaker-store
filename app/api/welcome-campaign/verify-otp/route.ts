import crypto from "crypto";
import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import {
  isOtpHmacConfigured,
  isSmsProviderConfigured,
  verifyOtpHmac,
} from "@/lib/sms/otp-provider";

function generateUniqueCouponCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(8);
  let part1 = "";
  let part2 = "";
  for (let i = 0; i < 4; i++) {
    part1 += chars[bytes[i] % chars.length];
    part2 += chars[bytes[i + 4] % chars.length];
  }
  return `CALVIN-${part1}-${part2}`;
}

export async function POST(request: Request) {
  try {
    if (
      process.env.NEXT_PUBLIC_WELCOME_CAMPAIGN_ENABLED !== "true" ||
      !isSmsProviderConfigured() ||
      !isOtpHmacConfigured()
    ) {
      return NextResponse.json(
        { error: "Welcome reward verification is currently unavailable." },
        { status: 503 },
      );
    }

    const body = (await request.json().catch(() => ({}))) as {
      challengeId?: string;
      otp?: string;
    };

    const challengeId = body.challengeId?.trim();
    const otp = body.otp?.trim();
    if (!challengeId || !otp || !/^\d{4,8}$/.test(otp)) {
      return NextResponse.json(
        { error: "Please provide a valid verification code." },
        { status: 400 },
      );
    }

    const admin = createAdminClient();
    const { data: challenge, error: fetchErr } = await admin
      .from("phone_otp_challenges")
      .select("id, otp_hmac")
      .eq("id", challengeId)
      .eq("purpose", "welcome_reward")
      .maybeSingle();

    if (fetchErr || !challenge) {
      return NextResponse.json(
        { error: "Verification session not found or expired." },
        { status: 404 },
      );
    }

    const isValid =
      Boolean(challenge.otp_hmac) &&
      verifyOtpHmac(challenge.id, otp, challenge.otp_hmac);

    // Atomic consumption / attempt increment in database
    const { data: consumeRes, error: consumeErr } = await admin.rpc(
      "consume_otp_challenge",
      {
        p_challenge_id: challenge.id,
        p_is_valid: isValid,
      },
    );

    if (consumeErr) {
      return NextResponse.json(
        { error: "Could not verify OTP." },
        { status: 500 },
      );
    }

    const consumed = consumeRes as {
      ok: boolean;
      code?: string;
      error?: string;
      phone_e164?: string;
      user_id?: string | null;
    } | null;

    if (!consumed?.ok || !consumed.phone_e164) {
      const status =
        consumed?.code === "MAX_ATTEMPTS"
          ? 429
          : consumed?.code === "NOT_FOUND"
          ? 404
          : 400;
      return NextResponse.json(
        { error: consumed?.error || "Invalid or expired OTP." },
        { status },
      );
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data: campaignRow } = await admin
      .from("welcome_campaign_settings")
      .select("coupon_code")
      .eq("campaign_key", "welcome_gift")
      .maybeSingle();

    const code =
      typeof campaignRow?.coupon_code === "string" && campaignRow.coupon_code.trim().length > 0
        ? campaignRow.coupon_code.trim().toUpperCase()
        : null;

    if (!code) {
      return NextResponse.json(
        { error: "Welcome Gift coupon code is not configured by admin." },
        { status: 400 },
      );
    }
    const { data: issueRes, error: issueErr } = await admin.rpc(
      "issue_welcome_coupon_from_challenge",
      {
        p_challenge_id: challenge.id,
        p_coupon_code: code,
        p_user_id: user?.id ?? null,
      },
    );

    if (issueErr) {
      return NextResponse.json(
        { error: "Could not issue welcome coupon." },
        { status: 500 },
      );
    }

    const issued = issueRes as {
      ok: boolean;
      code?: string;
      error?: string;
      already_issued?: boolean;
      coupon?: unknown;
    } | null;

    if (!issued?.ok || !issued.coupon) {
      const status =
        issued?.code === "NOT_FIRST_ORDER" || issued?.code === "CAMPAIGN_INACTIVE"
          ? 403
          : 400;
      return NextResponse.json(
        { error: issued?.error || "Could not issue welcome coupon." },
        { status },
      );
    }

    // Create session-bound phone verification proof (opaque HttpOnly cookie + SHA-256 hash in DB)
    const rawProofToken = crypto.randomBytes(32).toString("hex");
    const proofTokenHash = crypto
      .createHash("sha256")
      .update(rawProofToken)
      .digest("hex");

    await admin.from("phone_verification_proofs").insert({
      phone_e164: consumed.phone_e164,
      user_id: user?.id ?? null,
      token_hash: proofTokenHash,
      status: "active",
      expires_at: new Date(Date.now() + 60 * 60_000).toISOString(),
    });

    const response = NextResponse.json({
      alreadyIssued: Boolean(issued.already_issued),
      coupon: issued.coupon,
    });

    response.cookies.set("calvin_phone_proof", rawProofToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60,
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "Failed to verify OTP." },
      { status: 500 },
    );
  }
}
