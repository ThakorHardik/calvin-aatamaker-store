import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { normalizeDigits } from "@/lib/support-contact";
import {
  getProgressStages,
  isItemCustomized,
  normalizeOrderStatus,
} from "@/lib/orders/lifecycle";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function contactsMatch(
  submitted: string,
  orderPhone: string | null,
  orderEmail: string | null
): boolean {
  const clean = submitted.trim();
  if (!clean) return false;
  if (clean.includes("@")) {
    return Boolean(orderEmail && orderEmail.trim().toLowerCase() === clean.toLowerCase());
  }
  const subDigits = normalizeDigits(clean);
  const ordDigits = normalizeDigits(orderPhone);
  if (subDigits.length < 10 || ordDigits.length < 10) return false;
  return subDigits.slice(-10) === ordDigits.slice(-10);
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    const parsed = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Invalid payload");
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const orderNumber = typeof body.orderNumber === "string" ? body.orderNumber.trim() : "";
  const contact = typeof body.contact === "string" ? body.contact.trim() : "";

  if (!orderNumber || !contact) {
    return NextResponse.json(
      { error: "Please enter both your Order Number and registered mobile number or email." },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { data: order, error } = await admin
    .from("orders")
    .select(
      `
      id,
      order_number,
      city,
      state,
      postal_code,
      total_amount,
      currency,
      order_status,
      payment_status,
      courier_name,
      tracking_number,
      tracking_url,
      cancellation_reason,
      created_at,
      updated_at,
      email,
      phone,
      order_items (
        id,
        product_name,
        variant_name,
        quantity,
        customisation_details
      )
    `
    )
    .ilike("order_number", orderNumber)
    .maybeSingle();

  if (error || !order) {
    return NextResponse.json(
      { error: "Order not found. Please check your order number." },
      { status: 404 }
    );
  }

  if (!contactsMatch(contact, order.phone, order.email)) {
    return NextResponse.json(
      { error: "Verification failed. The mobile number or email does not match this order." },
      { status: 403 }
    );
  }

  const { data: historyRows } = await admin
    .from("order_status_history")
    .select("new_status, customer_message, cancellation_reason, created_at")
    .eq("order_id", order.id)
    .order("created_at", { ascending: true });

  const items = Array.isArray(order.order_items) ? order.order_items : [];
  const hasCustomizedItems = items.some((i) => isItemCustomized(i.customisation_details));
  const canonicalStatus = normalizeOrderStatus(order.order_status);

  return NextResponse.json({
    order: {
      order_number: order.order_number,
      created_at: order.created_at,
      updated_at: order.updated_at,
      order_status: canonicalStatus,
      payment_status: order.payment_status,
      total_amount: order.total_amount,
      currency: order.currency,
      destination: `${order.city}, ${order.state} - ${order.postal_code}`,
      courier_name: order.courier_name,
      tracking_number: order.tracking_number,
      tracking_url: order.tracking_url,
      cancellation_reason: order.cancellation_reason,
      has_customized_items: hasCustomizedItems,
      stages: getProgressStages(hasCustomizedItems),
      items: items.map((i) => ({
        id: i.id,
        product_name: i.product_name,
        variant_name: i.variant_name,
        quantity: i.quantity,
      })),
      history: Array.isArray(historyRows) ? historyRows : [],
    },
  });
}
