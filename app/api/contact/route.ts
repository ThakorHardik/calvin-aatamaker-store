import { NextRequest, NextResponse } from "next/server";

const contactRateMap = new Map<string, { count: number; resetAt: number }>();

function checkContactRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = contactRateMap.get(key);
  if (!entry || now > entry.resetAt) {
    contactRateMap.set(key, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 5) return false;
  entry.count += 1;
  return true;
}

const ALLOWED_ENQUIRY_TYPES = new Set([
  "Product Enquiry",
  "Product Information",
  "Order & Delivery",
  "Warranty & Service",
  "Business / Partnership",
  "General Enquiry",
]);

function isValidIndianPhone(raw: string): boolean {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) return /^[6-9]\d{9}$/.test(digits);
  if (digits.length === 12 && digits.startsWith("91")) {
    return /^[6-9]\d{9}$/.test(digits.slice(2));
  }
  return false;
}

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";

    if (!checkContactRateLimit(`contact:${ip}`)) {
      return NextResponse.json(
        { error: "Too many enquiries submitted. Please wait a minute and try again." },
        { status: 429 }
      );
    }

    const body = (await req.json()) as Record<string, unknown>;
    const enquiryType = String(body.enquiryType ?? "").trim();
    const fullName = String(body.fullName ?? "").trim();
    const email = String(body.email ?? "").trim();
    const phone = String(body.phone ?? "").trim();
    const city = String(body.city ?? "").trim();
    const subject = String(body.subject ?? "").trim();
    const message = String(body.message ?? "").trim();
    const preferredContact = String(body.preferredContact ?? "Email").trim();

    if (!ALLOWED_ENQUIRY_TYPES.has(enquiryType)) {
      return NextResponse.json(
        { error: "Please select a valid enquiry type." },
        { status: 400 }
      );
    }
    if (fullName.length < 2 || fullName.length > 120) {
      return NextResponse.json(
        { error: "Please enter your full name." },
        { status: 400 }
      );
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }
    if (!isValidIndianPhone(phone)) {
      return NextResponse.json(
        { error: "Please enter a valid 10-digit Indian phone number." },
        { status: 400 }
      );
    }
    if (!subject || subject.length > 160) {
      return NextResponse.json(
        { error: "Please enter a subject." },
        { status: 400 }
      );
    }
    if (message.length < 10 || message.length > 2000) {
      return NextResponse.json(
        { error: "Please enter a message (at least 10 characters)." },
        { status: 400 }
      );
    }

    const referenceId = `CAL-${Date.now().toString(36).toUpperCase()}`;

    return NextResponse.json({
      ok: true,
      referenceId,
      received: {
        enquiryType,
        fullName,
        email,
        city: city || null,
        preferredContact,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to process your enquiry right now. Please try again." },
      { status: 500 }
    );
  }
}
