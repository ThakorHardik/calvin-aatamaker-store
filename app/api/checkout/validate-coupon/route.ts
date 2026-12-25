import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { normalizePhoneToE164 } from "@/lib/phone";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      couponCode?: string;
      phone?: string;
      email?: string;
      subtotal?: number;
      productIds?: string[];
    };

    const code = body.couponCode?.trim().toUpperCase();
    if (!code) {
      return NextResponse.json(
        { error: "Please enter a coupon code." },
        { status: 400 },
      );
    }

    const subtotal = Number(body.subtotal ?? 0);
    if (!Number.isFinite(subtotal) || subtotal <= 0) {
      return NextResponse.json(
        { error: "Cart subtotal must be greater than zero." },
        { status: 400 },
      );
    }

    const admin = createAdminClient();

    // Check if code matches an active Welcome Gift campaign claim (phone or email)
    const { data: welcomeCampaign } = await admin
      .from("welcome_campaign_settings")
      .select("*")
      .eq("campaign_key", "welcome_gift")
      .maybeSingle();

    if (
      welcomeCampaign &&
      welcomeCampaign.is_enabled &&
      typeof welcomeCampaign.coupon_code === "string" &&
      welcomeCampaign.coupon_code.trim().toUpperCase() === code
    ) {
      const normalizedPhone = body.phone ? normalizePhoneToE164(body.phone, "+91") : null;
      const normalizedEmail = body.email?.trim().toLowerCase() || null;

      const claimFilters: string[] = [];
      if (normalizedPhone?.ok && normalizedPhone.e164) {
        claimFilters.push(`phone_e164.eq.${normalizedPhone.e164}`);
      }
      if (normalizedEmail) {
        claimFilters.push(`email.ilike.${normalizedEmail}`);
      }

      if (claimFilters.length === 0) {
        return NextResponse.json(
          { error: "Please enter your mobile number or email to validate this welcome coupon." },
          { status: 400 },
        );
      }

      const { data: claim } = await admin
        .from("welcome_campaign_claims")
        .select("*")
        .eq("campaign_key", "welcome_gift")
        .eq("coupon_code", code)
        .or(claimFilters.join(","))
        .order("claimed_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!claim) {
        return NextResponse.json(
          { error: "No Welcome Gift claim found for this mobile number or email." },
          { status: 400 },
        );
      }
      if (claim.redeemed_at) {
        return NextResponse.json(
          { error: "This Welcome Gift coupon has already been redeemed." },
          { status: 400 },
        );
      }
      if (new Date(claim.expires_at).getTime() < Date.now()) {
        return NextResponse.json(
          { error: "This Welcome Gift coupon has expired." },
          { status: 400 },
        );
      }

      const minOrder = Number(welcomeCampaign.minimum_order_amount ?? 0);
      if (subtotal < minOrder) {
        return NextResponse.json(
          { error: `Minimum order amount of ₹${minOrder.toLocaleString("en-IN")} is required.` },
          { status: 400 },
        );
      }

      if (welcomeCampaign.first_order_only) {
        if (normalizedPhone?.ok && normalizedPhone.e164) {
          const { count: phoneOrders } = await admin
            .from("orders")
            .select("id", { count: "exact", head: true })
            .in("phone", [normalizedPhone.e164, normalizedPhone.local10])
            .neq("order_status", "cancelled");
          if ((phoneOrders ?? 0) > 0) {
            return NextResponse.json(
              { error: "This coupon is valid for first-time customers only." },
              { status: 400 },
            );
          }
        }
        if (normalizedEmail) {
          const { count: emailOrders } = await admin
            .from("orders")
            .select("id", { count: "exact", head: true })
            .ilike("email", normalizedEmail)
            .neq("order_status", "cancelled");
          if ((emailOrders ?? 0) > 0) {
            return NextResponse.json(
              { error: "This coupon is valid for first-time customers only." },
              { status: 400 },
            );
          }
        }
      }

      const rawDiscount =
        welcomeCampaign.discount_type === "fixed"
          ? Number(welcomeCampaign.discount_value)
          : Math.round((subtotal * Number(welcomeCampaign.discount_value)) / 100);
      const maxCap = welcomeCampaign.maximum_discount
        ? Number(welcomeCampaign.maximum_discount)
        : null;
      const discountAmount = Math.min(
        subtotal,
        maxCap !== null ? Math.min(rawDiscount, maxCap) : rawDiscount,
      );

      return NextResponse.json({
        valid: true,
        code,
        claimId: claim.id,
        discountType: welcomeCampaign.discount_type,
        discountValue: Number(welcomeCampaign.discount_value),
        discountAmount,
        finalTotal: Math.max(0, subtotal - discountAmount),
      });
    }

    const { data: coupon, error } = await admin
      .from("coupons")
      .select("*")
      .ilike("code", code)
      .maybeSingle();

    if (error || !coupon || !coupon.is_active) {
      return NextResponse.json(
        { error: "Invalid or inactive coupon code." },
        { status: 400 },
      );
    }

    const now = Date.now();
    if (coupon.starts_at && new Date(coupon.starts_at).getTime() > now) {
      return NextResponse.json(
        { error: "This coupon is not active yet." },
        { status: 400 },
      );
    }
    if (coupon.expires_at && new Date(coupon.expires_at).getTime() < now) {
      return NextResponse.json(
        { error: "This coupon has expired." },
        { status: 400 },
      );
    }

    const minOrder = Number(coupon.minimum_order_amount ?? 0);
    if (subtotal < minOrder) {
      return NextResponse.json(
        {
          error: `Minimum order amount of ₹${minOrder.toLocaleString("en-IN")} is required.`,
        },
        { status: 400 },
      );
    }

    const normalizedPhone = body.phone ? normalizePhoneToE164(body.phone, "+91") : null;
    if (coupon.assigned_phone_e164) {
      if (!normalizedPhone?.ok || normalizedPhone.e164 !== coupon.assigned_phone_e164) {
        return NextResponse.json(
          {
            error:
              "This welcome coupon can only be used with the verified mobile number it was issued to.",
          },
          { status: 400 },
        );
      }
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (coupon.first_order_only) {
      const phoneVariants =
        normalizedPhone?.ok
          ? [normalizedPhone.e164, normalizedPhone.local10]
          : [];
      if (phoneVariants.length > 0) {
        const { count: phoneOrders } = await admin
          .from("orders")
          .select("id", { count: "exact", head: true })
          .in("phone", phoneVariants)
          .neq("order_status", "cancelled");
        if ((phoneOrders ?? 0) > 0) {
          return NextResponse.json(
            { error: "This coupon is valid for first-time customers only." },
            { status: 400 },
          );
        }
      }
      if (user?.id) {
        const { count: userOrders } = await admin
          .from("orders")
          .select("id", { count: "exact", head: true })
          .eq("customer_id", user.id)
          .neq("order_status", "cancelled");
        if ((userOrders ?? 0) > 0) {
          return NextResponse.json(
            { error: "This coupon is valid for first-time customers only." },
            { status: 400 },
          );
        }
      }
    }

    const { count: activeReserved } = await admin
      .from("coupon_redemptions")
      .select("id", { count: "exact", head: true })
      .eq("coupon_id", coupon.id)
      .eq("status", "reserved");

    if (
      coupon.max_redemptions !== null &&
      coupon.redemption_count + (activeReserved ?? 0) >= coupon.max_redemptions
    ) {
      return NextResponse.json(
        { error: "This coupon has reached its redemption limit." },
        { status: 400 },
      );
    }

    let discountAmount = 0;
    if (coupon.discount_type === "fixed") {
      discountAmount = Math.min(subtotal, Number(coupon.discount_value));
    } else {
      discountAmount = Math.round((subtotal * Number(coupon.discount_value)) / 100);
      if (coupon.maximum_discount !== null) {
        discountAmount = Math.min(discountAmount, Number(coupon.maximum_discount));
      }
      discountAmount = Math.min(subtotal, discountAmount);
    }

    return NextResponse.json({
      valid: true,
      code: coupon.code,
      discountType: coupon.discount_type,
      discountValue: Number(coupon.discount_value),
      discountAmount,
      finalTotal: Math.max(0, subtotal - discountAmount),
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to validate coupon." },
      { status: 500 },
    );
  }
}
