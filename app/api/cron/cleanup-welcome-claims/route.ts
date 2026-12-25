import { NextResponse } from "next/server";
import Razorpay from "razorpay";
import { createAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data: claims, error: claimsErr } = await admin
    .from("welcome_campaign_claims")
    .select("id, reserved_order_id")
    .is("redeemed_at", null)
    .not("reserved_order_id", "is", null)
    .limit(50);

  if (claimsErr) {
    return NextResponse.json(
      { error: "Failed to query reserved welcome claims." },
      { status: 500 },
    );
  }

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  const razorpay =
    keyId && keySecret
      ? new Razorpay({ key_id: keyId, key_secret: keySecret })
      : null;

  let released = 0;
  let skipped = 0;

  for (const claim of claims ?? []) {
    const orderId = claim.reserved_order_id as string;
    const { data: order } = await admin
      .from("orders")
      .select("id, order_status, payment_status, created_at")
      .eq("id", orderId)
      .maybeSingle();

    if (!order) {
      skipped += 1;
      continue;
    }

    if (order.order_status === "cancelled" && order.payment_status !== "paid") {
      await admin.rpc("release_welcome_claim", { p_order_id: orderId });
      released += 1;
      continue;
    }

    if (order.payment_status !== "pending") {
      skipped += 1;
      continue;
    }

    const ageMs = Date.now() - new Date(order.created_at).getTime();
    if (ageMs < 30 * 60 * 1000 || !razorpay) {
      skipped += 1;
      continue;
    }

    const { data: attempts } = await admin
      .from("payment_attempts")
      .select("razorpay_order_id, status")
      .eq("order_id", orderId);

    const hasActiveLocal = (attempts ?? []).some(
      (a) => a.status === "captured" || a.status === "authorized",
    );
    if (hasActiveLocal) {
      skipped += 1;
      continue;
    }

    const rzpOrderIds = Array.from(
      new Set(
        (attempts ?? [])
          .map((a) => a.razorpay_order_id)
          .filter((id): id is string => Boolean(id)),
      ),
    );

    if (rzpOrderIds.length === 0) {
      skipped += 1;
      continue;
    }

    try {
      let hasActiveRemote = false;
      for (const rzpOrderId of rzpOrderIds) {
        const payments = await razorpay.orders.fetchPayments(rzpOrderId);
        const items = payments?.items ?? [];
        if (
          items.some(
            (p) =>
              p.status === "captured" ||
              p.status === "authorized" ||
              p.status === "created",
          )
        ) {
          hasActiveRemote = true;
          break;
        }
      }

      if (!hasActiveRemote) {
        await admin.rpc("release_welcome_claim", { p_order_id: orderId });
        released += 1;
      } else {
        skipped += 1;
      }
    } catch {
      // Do not release if provider status cannot be verified
      skipped += 1;
    }
  }

  return NextResponse.json({
    ok: true,
    checked: (claims ?? []).length,
    released,
    skipped,
  });
}
