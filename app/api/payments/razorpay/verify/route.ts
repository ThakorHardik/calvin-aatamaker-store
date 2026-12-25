import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import {
  isRazorpayConfigured,
  verifyRazorpayPaymentSignature,
} from "@/lib/payments/razorpay";

export async function POST(request: Request) {
  try {
    if (
      process.env.NEXT_PUBLIC_PAYMENTS_ENABLED !== "true" ||
      !isRazorpayConfigured()
    ) {
      return NextResponse.json(
        { error: "Online payments are currently disabled." },
        { status: 503 },
      );
    }

    const body = (await request.json().catch(() => ({}))) as {
      orderId?: string;
      razorpay_order_id?: string;
      razorpay_payment_id?: string;
      razorpay_signature?: string;
    };

    const orderId = body.orderId?.trim();
    const rzpOrderId = body.razorpay_order_id?.trim();
    const rzpPaymentId = body.razorpay_payment_id?.trim();
    const signature = body.razorpay_signature?.trim();

    if (!orderId || !rzpOrderId || !rzpPaymentId || !signature) {
      return NextResponse.json(
        { error: "Missing payment verification parameters." },
        { status: 400 },
      );
    }

    const admin = createAdminClient();
    const { data: attempt } = await admin
      .from("payment_attempts")
      .select("id, order_id, razorpay_order_id, status")
      .eq("order_id", orderId)
      .eq("razorpay_order_id", rzpOrderId)
      .maybeSingle();

    if (!attempt) {
      return NextResponse.json(
        { error: "Payment attempt not found for this order." },
        { status: 404 },
      );
    }

    const validSig = verifyRazorpayPaymentSignature({
      razorpayOrderId: attempt.razorpay_order_id,
      razorpayPaymentId: rzpPaymentId,
      signature,
    });

    if (!validSig) {
      return NextResponse.json(
        { error: "Invalid payment signature." },
        { status: 400 },
      );
    }

    if (attempt.status !== "captured") {
      await admin
        .from("payment_attempts")
        .update({
          razorpay_payment_id: rzpPaymentId,
          status: "captured",
          updated_at: new Date().toISOString(),
        })
        .eq("id", attempt.id);

      await admin
        .from("orders")
        .update({
          payment_status: "paid",
          payment_provider: "razorpay",
          payment_reference: rzpPaymentId,
          updated_at: new Date().toISOString(),
        })
        .eq("id", orderId)
        .neq("payment_status", "paid");

      await admin.rpc("finalize_coupon_for_order", { p_order_id: orderId });
      await admin.rpc("redeem_welcome_claim", { p_order_id: orderId });
    }

    return NextResponse.json({ verified: true, paymentStatus: "paid" });
  } catch {
    return NextResponse.json(
      { error: "Failed to verify payment." },
      { status: 500 },
    );
  }
}
