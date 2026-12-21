import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import {
  createRazorpayOrder,
  getRazorpayPublicKeyId,
  isRazorpayConfigured,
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
    };
    const orderId = body.orderId?.trim();
    if (!orderId) {
      return NextResponse.json(
        { error: "Order ID is required." },
        { status: 400 },
      );
    }

    const admin = createAdminClient();
    const { data: order, error: orderErr } = await admin
      .from("orders")
      .select("id, order_number, total_amount, currency, order_status, payment_status")
      .eq("id", orderId)
      .maybeSingle();

    if (orderErr || !order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    if (order.order_status === "cancelled") {
      return NextResponse.json(
        { error: "Cancelled orders cannot be paid." },
        { status: 400 },
      );
    }

    if (order.payment_status === "paid") {
      return NextResponse.json(
        { error: "This order has already been paid." },
        { status: 400 },
      );
    }

    const amountPaise = Math.round(Number(order.total_amount) * 100);
    if (amountPaise <= 0) {
      return NextResponse.json(
        { error: "Order amount must be greater than zero." },
        { status: 400 },
      );
    }

    // Reuse existing active payment attempt if one already exists
    const { data: existingAttempt } = await admin
      .from("payment_attempts")
      .select("razorpay_order_id, amount_paise, currency, status")
      .eq("order_id", order.id)
      .in("status", ["created", "authorized"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existingAttempt?.razorpay_order_id) {
      return NextResponse.json({
        keyId: getRazorpayPublicKeyId(),
        razorpayOrderId: existingAttempt.razorpay_order_id,
        amountPaise: existingAttempt.amount_paise,
        currency: existingAttempt.currency,
        orderNumber: order.order_number,
      });
    }

    const rzp = await createRazorpayOrder({
      amountPaise,
      receipt: order.order_number,
      notes: { calvin_order_id: order.id, order_number: order.order_number },
    });

    if (!rzp.ok) {
      return NextResponse.json({ error: rzp.error }, { status: rzp.status });
    }

    await admin.from("payment_attempts").insert({
      order_id: order.id,
      gateway: "razorpay",
      razorpay_order_id: rzp.razorpayOrderId,
      amount_paise: rzp.amountPaise,
      currency: rzp.currency,
      status: "created",
    });

    return NextResponse.json({
      keyId: getRazorpayPublicKeyId(),
      razorpayOrderId: rzp.razorpayOrderId,
      amountPaise: rzp.amountPaise,
      currency: rzp.currency,
      orderNumber: order.order_number,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to initialize payment order." },
      { status: 500 },
    );
  }
}
