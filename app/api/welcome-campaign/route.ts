import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { isSmsProviderConfigured } from "@/lib/sms/otp-provider";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const publicFlag = process.env.NEXT_PUBLIC_WELCOME_CAMPAIGN_ENABLED === "true";
    const providerReady = isSmsProviderConfigured();

    if (!publicFlag || !providerReady) {
      return NextResponse.json({
        isEnabled: false,
        popupDelaySeconds: 7,
      });
    }

    const admin = createAdminClient();
    const { data, error } = await admin
      .from("welcome_campaign_settings")
      .select(
        "is_enabled, popup_delay_seconds, discount_type, discount_value, minimum_order_amount, maximum_discount, coupon_expiry_days, first_order_only, starts_at, ends_at",
      )
      .eq("campaign_key", "welcome_gift")
      .maybeSingle();

    if (error || !data || !data.is_enabled) {
      return NextResponse.json({
        isEnabled: false,
        popupDelaySeconds: 7,
      });
    }

    const now = Date.now();
    if (data.starts_at && new Date(data.starts_at).getTime() > now) {
      return NextResponse.json({ isEnabled: false, popupDelaySeconds: 7 });
    }
    if (data.ends_at && new Date(data.ends_at).getTime() < now) {
      return NextResponse.json({ isEnabled: false, popupDelaySeconds: 7 });
    }

    return NextResponse.json({
      isEnabled: true,
      popupDelaySeconds: data.popup_delay_seconds ?? 7,
      discountType: data.discount_type,
      discountValue: Number(data.discount_value),
      minimumOrderAmount: Number(data.minimum_order_amount ?? 0),
      maximumDiscount: data.maximum_discount ? Number(data.maximum_discount) : null,
      couponExpiryDays: data.coupon_expiry_days ?? 14,
      firstOrderOnly: Boolean(data.first_order_only),
    });
  } catch {
    return NextResponse.json({ isEnabled: false, popupDelaySeconds: 7 });
  }
}
