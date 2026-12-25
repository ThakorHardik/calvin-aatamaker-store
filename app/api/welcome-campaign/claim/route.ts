import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { normalizePhoneToE164 } from "@/lib/phone";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      name?: string;
      phone?: string;
      email?: string;
    };

    const name = (body.name ?? "").trim();
    const rawPhone = (body.phone ?? "").trim();
    const rawEmail = (body.email ?? "").trim().toLowerCase();

    if (name.length < 2) {
      return NextResponse.json(
        { error: "Please enter your full name." },
        { status: 400 },
      );
    }

    if (!rawPhone && !rawEmail) {
      return NextResponse.json(
        { error: "Please enter your mobile number or email address." },
        { status: 400 },
      );
    }

    let phoneE164: string | null = null;
    let phoneLocal10: string | null = null;
    if (rawPhone) {
      const normalized = normalizePhoneToE164(rawPhone, "+91");
      if (!normalized.ok || !normalized.e164) {
        return NextResponse.json(
          { error: "Please enter a valid mobile number." },
          { status: 400 },
        );
      }
      phoneE164 = normalized.e164;
      phoneLocal10 = normalized.local10;
    }

    if (rawEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 },
      );
    }

    const admin = createAdminClient();
    const { data: campaign, error: campErr } = await admin
      .from("welcome_campaign_settings")
      .select("*")
      .eq("campaign_key", "welcome_gift")
      .maybeSingle();

    if (campErr || !campaign || !campaign.is_enabled) {
      return NextResponse.json(
        { error: "Welcome Gift campaign is not currently active." },
        { status: 403 },
      );
    }

    const now = Date.now();
    if (campaign.starts_at && new Date(campaign.starts_at).getTime() > now) {
      return NextResponse.json(
        { error: "Welcome Gift campaign has not started yet." },
        { status: 403 },
      );
    }
    if (campaign.ends_at && new Date(campaign.ends_at).getTime() < now) {
      return NextResponse.json(
        { error: "Welcome Gift campaign has ended." },
        { status: 403 },
      );
    }

    const adminCode =
      typeof campaign.coupon_code === "string" && campaign.coupon_code.trim().length > 0
        ? campaign.coupon_code.trim().toUpperCase()
        : null;

    if (!adminCode) {
      return NextResponse.json(
        { error: "Welcome Gift coupon code is not configured by admin." },
        { status: 400 },
      );
    }

    // Check first-order eligibility if enabled
    if (campaign.first_order_only) {
      if (phoneE164 && phoneLocal10) {
        const { count: phoneOrders } = await admin
          .from("orders")
          .select("id", { count: "exact", head: true })
          .in("phone", [phoneE164, phoneLocal10])
          .neq("order_status", "cancelled");
        if ((phoneOrders ?? 0) > 0) {
          return NextResponse.json(
            { error: "This welcome gift is valid for first-time customers only." },
            { status: 403 },
          );
        }
      }
      if (rawEmail) {
        const { count: emailOrders } = await admin
          .from("orders")
          .select("id", { count: "exact", head: true })
          .ilike("email", rawEmail)
          .neq("order_status", "cancelled");
        if ((emailOrders ?? 0) > 0) {
          return NextResponse.json(
            { error: "This welcome gift is valid for first-time customers only." },
            { status: 403 },
          );
        }
      }
    }

    // Check for existing claim in welcome_campaign_claims by phone OR email
    const claimFilters: string[] = [];
    if (phoneE164) claimFilters.push(`phone_e164.eq.${phoneE164}`);
    if (rawEmail) claimFilters.push(`email.ilike.${rawEmail}`);

    if (claimFilters.length > 0) {
      const { data: existingClaim } = await admin
        .from("welcome_campaign_claims")
        .select("id, coupon_code, expires_at, redeemed_at")
        .eq("campaign_key", "welcome_gift")
        .or(claimFilters.join(","))
        .order("claimed_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (existingClaim) {
        if (existingClaim.redeemed_at) {
          return NextResponse.json(
            { error: "You have already redeemed this welcome gift." },
            { status: 403 },
          );
        }
        if (new Date(existingClaim.expires_at).getTime() < now) {
          return NextResponse.json(
            { error: "Your welcome gift claim has expired." },
            { status: 403 },
          );
        }
        return NextResponse.json({
          alreadyIssued: true,
          coupon: {
            code: existingClaim.coupon_code,
            discount_type: campaign.discount_type,
            discount_value: Number(campaign.discount_value),
            minimum_order_amount: Number(campaign.minimum_order_amount ?? 0),
            maximum_discount: campaign.maximum_discount
              ? Number(campaign.maximum_discount)
              : null,
            expires_at: existingClaim.expires_at,
          },
        });
      }
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const expiryDays = Math.max(1, Number(campaign.coupon_expiry_days ?? 7));
    const expiresAt = new Date(now + expiryDays * 86400_000).toISOString();

    await admin.from("welcome_campaign_claims").insert({
      campaign_key: "welcome_gift",
      coupon_code: adminCode,
      customer_name: name,
      phone_e164: phoneE164,
      email: rawEmail || null,
      user_id: user?.id ?? null,
      claimed_at: new Date(now).toISOString(),
      expires_at: expiresAt,
    });

    return NextResponse.json({
      alreadyIssued: false,
      coupon: {
        code: adminCode,
        discount_type: campaign.discount_type,
        discount_value: Number(campaign.discount_value),
        minimum_order_amount: Number(campaign.minimum_order_amount ?? 0),
        maximum_discount: campaign.maximum_discount
          ? Number(campaign.maximum_discount)
          : null,
        expires_at: expiresAt,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to unlock welcome gift right now. Please try again." },
      { status: 500 },
    );
  }
}
