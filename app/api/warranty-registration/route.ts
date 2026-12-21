import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { normalizeDigits } from "@/lib/support-contact";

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
  const customerName = typeof body.customerName === "string" ? body.customerName.trim() : "";
  const productName = typeof body.productName === "string" ? body.productName.trim() : "";
  const serialNumber = typeof body.serialNumber === "string" ? body.serialNumber.trim() : "";
  const purchaseDate = typeof body.purchaseDate === "string" ? body.purchaseDate.trim() : "";

  if (!orderNumber || !contact || !customerName || !productName) {
    return NextResponse.json(
      { error: "Order number, registered phone/email, customer name, and product name are required." },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { data: order, error: orderError } = await admin
    .from("orders")
    .select("id, order_number, customer_name, email, phone, order_status, created_at, order_items(product_id, product_name)")
    .ilike("order_number", orderNumber)
    .maybeSingle();

  if (orderError || !order) {
    return NextResponse.json(
      { error: "No matching order found. Please verify your order number." },
      { status: 404 }
    );
  }

  if (!contactsMatch(contact, order.phone, order.email)) {
    return NextResponse.json(
      { error: "Verification failed. The phone number or email does not match this order." },
      { status: 403 }
    );
  }

  if (order.order_status === "cancelled") {
    return NextResponse.json(
      { error: "Cancelled orders are not eligible for warranty registration." },
      { status: 400 }
    );
  }

  const items = Array.isArray(order.order_items) ? order.order_items : [];
  const matchedItem = items.find(
    (item: { product_id?: string | null; product_name?: string }) =>
      (item.product_name || "").toLowerCase() === productName.toLowerCase()
  );

  const registrationNumber = `CAL-WR-${Date.now().toString(36).toUpperCase()}`;

  const { data: existing } = await admin
    .from("warranty_registrations")
    .select("id, registration_number")
    .eq("order_id", order.id)
    .eq("product_name", matchedItem?.product_name || productName)
    .maybeSingle();

  if (existing) {
    return NextResponse.json(
      {
        error: `This product is already registered under reference ${existing.registration_number}.`,
        registrationNumber: existing.registration_number,
      },
      { status: 409 }
    );
  }

  const { data: inserted, error: insertError } = await admin
    .from("warranty_registrations")
    .insert({
      registration_number: registrationNumber,
      order_id: order.id,
      order_number: order.order_number,
      product_id: matchedItem?.product_id || null,
      product_name: matchedItem?.product_name || productName,
      serial_number: serialNumber || null,
      customer_name: customerName || order.customer_name,
      email: order.email || null,
      phone: order.phone,
      purchase_date: purchaseDate || order.created_at.slice(0, 10),
    })
    .select("id, registration_number, product_name, order_number, created_at")
    .single();

  if (insertError) {
    return NextResponse.json(
      { error: insertError.message || "Unable to save warranty registration." },
      { status: 500 }
    );
  }

  return NextResponse.json({ registration: inserted }, { status: 201 });
}
