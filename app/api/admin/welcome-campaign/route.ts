import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { getConfiguredSmsProvider } from "@/lib/sms/otp-provider";

async function authenticateAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.role !== "admin") return null;
  return user;
}

function maskPhone(e164: string | null): string {
  if (!e164) return "—";
  if (e164.length <= 4) return "****";
  return `${e164.slice(0, 3)}******${e164.slice(-4)}`;
}

export async function GET(request: Request) {
  const adminUser = await authenticateAdmin();
  if (!adminUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim().toUpperCase() || "";

  const admin = createAdminClient();
  const { data: settings } = await admin
    .from("welcome_campaign_settings")
    .select("*")
    .eq("campaign_key", "welcome_gift")
    .maybeSingle();

  let couponsQuery = admin
    .from("coupons")
    .select(
      "id, code, discount_type, discount_value, minimum_order_amount, maximum_discount, max_redemptions, redemption_count, expires_at, is_active, assigned_phone_e164, created_at",
    )
    .eq("campaign_key", "welcome_gift")
    .order("created_at", { ascending: false })
    .limit(100);

  if (query) {
    couponsQuery = couponsQuery.ilike("code", `%${query}%`);
  }

  const { data: coupons } = await couponsQuery;

  return NextResponse.json({
    smsProvider: getConfiguredSmsProvider(),
    publicFlagEnabled: process.env.NEXT_PUBLIC_WELCOME_CAMPAIGN_ENABLED === "true",
    settings: settings ?? {
      campaign_key: "welcome_gift",
      campaign_name: "Welcome Gift",
      coupon_code: "",
      popup_heading: "Your First Order Deserves a Little Something Extra.",
      popup_description:
        "Sign in with your name and mobile number to unlock your exclusive welcome discount.",
      is_enabled: false,
      popup_delay_seconds: 5,
      discount_type: "percentage",
      discount_value: 10,
      minimum_order_amount: 0,
      maximum_discount: null,
      coupon_expiry_days: 7,
      first_order_only: true,
      usage_limit: 1,
      starts_at: null,
      ends_at: null,
    },
    coupons: (coupons ?? []).map((c) => ({
      ...c,
      masked_phone: maskPhone(c.assigned_phone_e164),
      assigned_phone_e164: undefined,
    })),
  });
}

export async function PATCH(request: Request) {
  const adminUser = await authenticateAdmin();
  if (!adminUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    action?: "update_settings" | "deactivate_coupon";
    couponId?: string;
    settings?: {
      campaign_name?: string;
      coupon_code?: string;
      popup_heading?: string;
      popup_description?: string;
      is_enabled?: boolean;
      popup_delay_seconds?: number;
      discount_type?: "percentage" | "fixed";
      discount_value?: number;
      minimum_order_amount?: number;
      maximum_discount?: number | null;
      coupon_expiry_days?: number;
      first_order_only?: boolean;
      usage_limit?: number;
      starts_at?: string | null;
      ends_at?: string | null;
    };
  };

  const admin = createAdminClient();

  if (body.action === "deactivate_coupon" && body.couponId) {
    const { error } = await admin
      .from("coupons")
      .update({ is_active: false })
      .eq("id", body.couponId)
      .eq("campaign_key", "welcome_gift")
      .eq("redemption_count", 0);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  }

  const s = body.settings;
  if (!s) {
    return NextResponse.json({ error: "Missing settings payload." }, { status: 400 });
  }

  const delay = Math.min(10, Math.max(5, Number(s.popup_delay_seconds ?? 5)));
  const discountType = s.discount_type === "fixed" ? "fixed" : "percentage";
  const discountValue = Number(s.discount_value ?? 10);
  const minOrder = Number(s.minimum_order_amount ?? 0);
  const maxDiscount =
    s.maximum_discount === null || s.maximum_discount === undefined || s.maximum_discount === ("" as unknown)
      ? null
      : Number(s.maximum_discount);
  const expiryDays = Number(s.coupon_expiry_days ?? 7);
  const normalizedCode = (s.coupon_code ?? "").trim().toUpperCase();
  const isEnabled = Boolean(s.is_enabled);

  if (isEnabled && !normalizedCode) {
    return NextResponse.json(
      { error: "Coupon code is required before activating the Welcome Gift campaign." },
      { status: 400 },
    );
  }
  if (discountValue <= 0 || (discountType === "percentage" && discountValue > 100)) {
    return NextResponse.json(
      {
        error:
          discountType === "percentage"
            ? "Percentage discount must be between 1 and 100."
            : "Fixed discount must be greater than 0.",
      },
      { status: 400 },
    );
  }
  if (!Number.isFinite(minOrder) || minOrder < 0) {
    return NextResponse.json(
      { error: "Minimum order amount cannot be negative." },
      { status: 400 },
    );
  }
  if (maxDiscount !== null && (!Number.isFinite(maxDiscount) || maxDiscount <= 0)) {
    return NextResponse.json(
      { error: "Maximum discount must be a positive amount." },
      { status: 400 },
    );
  }
  if (!Number.isFinite(expiryDays) || expiryDays < 1) {
    return NextResponse.json(
      { error: "Coupon expiry days must be at least 1." },
      { status: 400 },
    );
  }

  const { data: savedSettings, error } = await admin
    .from("welcome_campaign_settings")
    .upsert(
      {
        campaign_key: "welcome_gift",
        campaign_name: (s.campaign_name ?? "Welcome Gift").trim() || "Welcome Gift",
        coupon_code: normalizedCode || null,
        popup_heading:
          (s.popup_heading ?? "").trim() ||
          "Your First Order Deserves a Little Something Extra.",
        popup_description:
          (s.popup_description ?? "").trim() ||
          "Sign in with your name and mobile number to unlock your exclusive welcome discount.",
        is_enabled: isEnabled,
        popup_delay_seconds: delay,
        discount_type: discountType,
        discount_value: discountValue,
        minimum_order_amount: minOrder,
        maximum_discount: maxDiscount,
        coupon_expiry_days: Math.floor(expiryDays),
        first_order_only: s.first_order_only !== false,
        usage_limit: Math.max(1, Number(s.usage_limit ?? 1)),
        starts_at: s.starts_at || null,
        ends_at: s.ends_at || null,
        updated_by: adminUser.id,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "campaign_key" },
    )
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true, settings: savedSettings });
}
