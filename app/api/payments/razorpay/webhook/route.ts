import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { verifyRazorpayWebhookSignature } from "@/lib/payments/razorpay";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-razorpay-signature") || "";
    const eventId = request.headers.get("x-razorpay-event-id") || "";

    if (!signature || !verifyRazorpayWebhookSignature({ rawBody, signature })) {
      return NextResponse.json(
        { error: "Invalid webhook signature." },
        { status: 401 },
      );
    }

    const payload = JSON.parse(rawBody) as {
      event?: string;
      payload?: {
        payment?: {
          entity?: {
            id?: string;
            order_id?: string;
            amount?: number;
            currency?: string;
            error_code?: string;
            error_description?: string;
          };
        };
        order?: {
          entity?: {
            id?: string;
            amount_paid?: number;
          };
        };
      };
    };

    const eventType = payload.event || "unknown";
    const paymentEntity = payload.payload?.payment?.entity;
    const rzpOrderId =
      paymentEntity?.order_id || payload.payload?.order?.entity?.id || null;
    const rzpPaymentId = paymentEntity?.id || null;

    const admin = createAdminClient();

    // Deduplicate by X-Razorpay-Event-Id
    if (eventId) {
      const { error: dupErr } = await admin.from("payment_webhook_events").insert({
        event_id: eventId,
        event_type: eventType,
        razorpay_order_id: rzpOrderId,
        razorpay_payment_id: rzpPaymentId,
        status: "processed",
      });
      if (dupErr) {
        return NextResponse.json({ received: true, duplicate: true });
      }
    }

    if (!rzpOrderId) {
      return NextResponse.json({ received: true, ignored: true });
    }

    const { data: attempt } = await admin
      .from("payment_attempts")
      .select("id, order_id, amount_paise, currency, status")
      .eq("razorpay_order_id", rzpOrderId)
      .maybeSingle();

    if (!attempt) {
      return NextResponse.json({ received: true, ignored: true });
    }

    if (eventType === "payment.captured" || eventType === "order.paid") {
      if (
        paymentEntity?.amount !== undefined &&
        Number(paymentEntity.amount) !== attempt.amount_paise
      ) {
        return NextResponse.json({ received: true, mismatch: true });
      }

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
        .eq("id", attempt.order_id)
        .neq("payment_status", "paid");

      await admin.rpc("finalize_coupon_for_order", {
        p_order_id: attempt.order_id,
      });
      await admin.rpc("redeem_welcome_claim", {
        p_order_id: attempt.order_id,
      });
    } else if (eventType === "payment.authorized") {
      // Late or pending authorization: record authorized state and never release the welcome claim
      if (attempt.status !== "captured") {
        await admin
          .from("payment_attempts")
          .update({
            razorpay_payment_id: rzpPaymentId,
            status: "authorized",
            updated_at: new Date().toISOString(),
          })
          .eq("id", attempt.id);
      }
    } else if (eventType === "payment.failed") {
      // Never overwrite an already captured/paid attempt; keep welcome claim reserved for retry
      if (attempt.status !== "captured") {
        await admin
          .from("payment_attempts")
          .update({
            razorpay_payment_id: rzpPaymentId,
            status: "failed",
            error_code: paymentEntity?.error_code || null,
            error_description: paymentEntity?.error_description || null,
            updated_at: new Date().toISOString(),
          })
          .eq("id", attempt.id);
      }
    } else if (eventType === "refund.processed" || eventType === "refund.created") {
      await admin
        .from("payment_attempts")
        .update({ status: "refunded", updated_at: new Date().toISOString() })
        .eq("id", attempt.id);

      await admin
        .from("orders")
        .update({ payment_status: "refunded", updated_at: new Date().toISOString() })
        .eq("id", attempt.order_id);
    }

    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json(
      { error: "Webhook processing failed." },
      { status: 500 },
    );
  }
}
