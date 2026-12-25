import { NextResponse } from "next/server";

export async function POST(request: Request) {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { error: "Test order endpoint is disabled in production." },
      { status: 403 }
    );
  }

  try {
    const body = (await request.json()) as { totalAmount?: number };
    const totalAmount =
      typeof body.totalAmount === "number" && Number.isFinite(body.totalAmount)
        ? body.totalAmount
        : 0;

    const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
    return NextResponse.json({
      orderId: `test-local-${suffix}`,
      orderNumber: `TEST-LOCAL-${suffix}`,
      totalAmount,
      paymentStatus: "unpaid",
      isTestOrder: true,
      message:
        "TEST ORDER (Payment Skipped) — Local development only. No production database record, inventory change, or payment was created.",
    });
  } catch {
    return NextResponse.json(
      { error: "Invalid test order payload." },
      { status: 400 }
    );
  }
}
