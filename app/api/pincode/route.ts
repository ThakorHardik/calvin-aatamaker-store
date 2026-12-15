import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export type PincodeRule = {
  pincode: string;
  locality: string;
  district: string;
  state: string;
  zone?: string;
  deliveryAvailable: boolean;
  serviceAvailable: boolean;
  codMode?: "full_online" | "cod" | "partial_cod";
  transitDaysMin?: number;
  transitDaysMax?: number;
  shippingCharge?: number;
  remoteAreaNote?: string;
};

export type DeliveryServiceSettings = {
  cutoffHourIST: number;
  processingDays: number;
  defaultTransitDaysMin: number;
  defaultTransitDaysMax: number;
  freeDeliveryEnabled: boolean;
  defaultShippingCharge: number;
  codMode: "full_online" | "cod" | "partial_cod";
  partialCodAdvance: number;
  partialCodMethod: string;
  serviceTermsEnabled: boolean;
  serviceTerms: string[];
  serviceRequestUrl: string;
  pincodes: PincodeRule[];
};

const DEFAULT_SETTINGS: DeliveryServiceSettings = {
  cutoffHourIST: 12,
  processingDays: 0,
  defaultTransitDaysMin: 10,
  defaultTransitDaysMax: 15,
  freeDeliveryEnabled: true,
  defaultShippingCharge: 0,
  codMode: "full_online",
  partialCodAdvance: 1000,
  partialCodMethod: "UPI",
  serviceTermsEnabled: true,
  serviceRequestUrl: "https://forms.gle/Kcp5rPxwfji44SWNA",
  serviceTerms: [
    "First response: our service team attends your request within 3 to 15 working days of registration, depending on your location.",
    "Spare parts: if a part has to be sent from our factory, its transit time is extra.",
    "First year: service visits are free.",
    "After the first year: warranty covers spare parts for the motor and grinding chamber only. A visit charge of ₹400 to ₹1,000 applies to each visit.",
    "Remote areas: doorstep service covers 18,000+ pincodes. If your village is more than 10 km from the nearest city, district or taluka place, ₹6 per km (both ways) is charged extra, even during warranty.",
    "Not covered: grinding wheel, accessories, jali set, rubber, plastic and wooden parts, door, and damage from accident or misuse.",
    "Register service: through the Service Request form.",
    "Proof of purchase: the purchase invoice is required for any service.",
  ],
  pincodes: [],
};

function formatISTDate(date: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
  }).format(date);
}

function getISTHour(): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    hour: "numeric",
    hour12: false,
  }).formatToParts(new Date());
  const hourPart = parts.find((p) => p.type === "hour");
  return hourPart ? Number(hourPart.value) : 12;
}

export async function GET(req: NextRequest) {
  const code = (req.nextUrl.searchParams.get("code") || "").trim();

  if (!/^[1-9]\d{5}$/.test(code)) {
    return NextResponse.json(
      { valid: false, error: "Please enter a valid 6-digit Indian pincode." },
      { status: 400 }
    );
  }

  let settings: DeliveryServiceSettings = DEFAULT_SETTINGS;

  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (supabaseUrl && supabaseKey) {
      const supabase = createClient(supabaseUrl, supabaseKey);
      const { data } = await supabase
        .from("store_settings")
        .select("value, setting_value")
        .eq("setting_key", "delivery_service_settings")
        .maybeSingle();

      const raw = (data?.value || data?.setting_value) as Partial<DeliveryServiceSettings> | null;
      if (raw && typeof raw === "object") {
        settings = {
          ...DEFAULT_SETTINGS,
          ...raw,
          pincodes: Array.isArray(raw.pincodes) ? raw.pincodes : [],
          serviceTerms: Array.isArray(raw.serviceTerms) ? raw.serviceTerms : DEFAULT_SETTINGS.serviceTerms,
        };
      }
    }
  } catch {
    // Fall back to default settings if store_settings is unavailable
  }

  const matchedRule = settings.pincodes.find((p) => p.pincode === code) || null;

  let locality = matchedRule?.locality || "";
  let district = matchedRule?.district || "";
  let state = matchedRule?.state || "";
  let postOffices: Array<{
    name: string;
    officeType: string;
    deliveryStatus: string;
    division: string;
    region: string;
    circle: string;
    district: string;
    state: string;
  }> = [];

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(`https://api.postalpincode.in/pincode/${code}`, {
      signal: controller.signal,
      next: { revalidate: 86400 },
    });
    clearTimeout(timeout);
    if (res.ok) {
      const json = await res.json();
      const rawOffices = Array.isArray(json?.[0]?.PostOffice) ? json[0].PostOffice : [];
      postOffices = rawOffices.map((po: Record<string, string>) => ({
        name: po.Name || "",
        officeType: po.BranchType || "",
        deliveryStatus: po.DeliveryStatus || "",
        division: po.Division || "",
        region: po.Region || "",
        circle: po.Circle || "",
        district: po.District || "",
        state: po.State || "",
      }));
      if (postOffices.length > 0) {
        if (!locality) locality = postOffices[0].name;
        if (!district) district = postOffices[0].district;
        if (!state) state = postOffices[0].state;
      }
    }
  } catch {
    // Provider timeout or unavailable
  }

  const distinctDistricts = Array.from(new Set(postOffices.map((p) => p.district).filter(Boolean)));
  const distinctStates = Array.from(new Set(postOffices.map((p) => p.state).filter(Boolean)));
  const recognised = Boolean(matchedRule || postOffices.length > 0);

  const istHour = getISTHour();
  const afterCutoff = istHour >= settings.cutoffHourIST;
  const baseOffsetDays = settings.processingDays + (afterCutoff ? 1 : 0);
  const minDays = matchedRule?.transitDaysMin ?? settings.defaultTransitDaysMin;
  const maxDays = matchedRule?.transitDaysMax ?? settings.defaultTransitDaysMax;

  const now = new Date();
  const startDate = new Date(now.getTime() + (baseOffsetDays + minDays) * 86400000);
  const endDate = new Date(now.getTime() + (baseOffsetDays + maxDays) * 86400000);

  const deliveryAvailable = matchedRule ? matchedRule.deliveryAvailable : recognised;
  const serviceAvailable = matchedRule ? matchedRule.serviceAvailable : false;
  const codMode = matchedRule?.codMode || settings.codMode;
  const shippingCharge = settings.freeDeliveryEnabled
    ? 0
    : matchedRule?.shippingCharge ?? settings.defaultShippingCharge;

  return NextResponse.json({
    valid: true,
    pincode: code,
    recognised,
    locality: locality || "Standard Delivery Zone",
    district: distinctDistricts.join(", ") || district,
    state: distinctStates.join(", ") || state,
    postOffices,
    minDays,
    maxDays,
    deliveryAvailable,
    serviceAvailable,
    codMode,
    partialCodAdvance: settings.partialCodAdvance,
    partialCodMethod: settings.partialCodMethod,
    shippingCharge,
    estimatedStartDate: formatISTDate(startDate),
    estimatedEndDate: formatISTDate(endDate),
    cutoffMessage: afterCutoff
      ? `Orders placed after ${settings.cutoffHourIST}:00 PM IST are counted from the next working day.`
      : `Order before ${settings.cutoffHourIST}:00 PM IST for same-day processing.`,
    remoteAreaNote: matchedRule?.remoteAreaNote || null,
    serviceTerms: settings.serviceTermsEnabled ? settings.serviceTerms : [],
    serviceRequestUrl: settings.serviceRequestUrl || "https://forms.gle/Kcp5rPxwfji44SWNA",
  });
}
