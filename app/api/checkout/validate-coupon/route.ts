import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { normalizePhoneToE164 } from "@/lib/phone";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      couponCode?: string;
      phone?: string;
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
