import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("welcome_campaign_settings")
      .select(
        "campaign_name, popup_heading, popup_description, is_enabled, popup_delay_seconds, discount_type, discount_value, minimum_order_amount, maximum_discount, coupon_expiry_days, first_order_only, starts_at, ends_at",
      )
      .eq("campaign_key", "welcome_gift")
      .maybeSingle();

    if (error || !data || !data.is_enabled) {
      return NextResponse.json({
        isEnabled: false,
        popupDelaySeconds: 5,
      });
    }

    const now = Date.now();
    if (data.starts_at && new Date(data.starts_at).getTime() > now) {
      return NextResponse.json({ isEnabled: false, popupDelaySeconds: 5 });
    }
    if (data.ends_at && new Date(data.ends_at).getTime() < now) {
      return NextResponse.json({ isEnabled: false, popupDelaySeconds: 5 });
    }

    return NextResponse.json(
      {
        isEnabled: true,
        campaignName: data.campaign_name ?? "Welcome Gift",
        popupHeading:
          data.popup_heading ?? "Your First Order Deserves a Little Something Extra.",
        popupDescription:
          data.popup_description ??
          "Sign in with your name and mobile number to unlock your exclusive welcome discount.",
        popupDelaySeconds: data.popup_delay_seconds ?? 5,
        discountType: data.discount_type,
        discountValue: Number(data.discount_value),
        minimumOrderAmount: Number(data.minimum_order_amount ?? 0),
        maximumDiscount: data.maximum_discount ? Number(data.maximum_discount) : null,
        couponExpiryDays: data.coupon_expiry_days ?? 7,
        firstOrderOnly: Boolean(data.first_order_only),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ isEnabled: false, popupDelaySeconds: 7 });
  }
}
