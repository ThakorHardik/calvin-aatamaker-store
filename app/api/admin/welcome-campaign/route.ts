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
      is_enabled: false,
      popup_delay_seconds: 7,
      discount_type: "percentage",
      discount_value: 10,
      minimum_order_amount: 0,
      maximum_discount: null,
      coupon_expiry_days: 14,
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

  const delay = Math.min(10, Math.max(5, Number(s.popup_delay_seconds ?? 7)));
  const discountValue = Number(s.discount_value ?? 10);
  if (discountValue <= 0) {
    return NextResponse.json(
      { error: "Discount value must be greater than 0." },
      { status: 400 },
    );
  }

  const { error } = await admin.from("welcome_campaign_settings").upsert(
    {
      campaign_key: "welcome_gift",
      is_enabled: Boolean(s.is_enabled),
      popup_delay_seconds: delay,
      discount_type: s.discount_type === "fixed" ? "fixed" : "percentage",
      discount_value: discountValue,
      minimum_order_amount: Math.max(0, Number(s.minimum_order_amount ?? 0)),
      maximum_discount:
        s.maximum_discount === null || s.maximum_discount === undefined
          ? null
          : Math.max(0, Number(s.maximum_discount)),
      coupon_expiry_days: Math.max(1, Number(s.coupon_expiry_days ?? 14)),
      first_order_only: s.first_order_only !== false,
      usage_limit: Math.max(1, Number(s.usage_limit ?? 1)),
      starts_at: s.starts_at || null,
      ends_at: s.ends_at || null,
      updated_by: adminUser.id,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "campaign_key" },
  );

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
