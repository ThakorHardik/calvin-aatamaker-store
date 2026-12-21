import { supabase } from "@/lib/supabase/client";

export const DEFAULT_SUPPORT_PHONE = "+91 98765 43210";
export const DEFAULT_WHATSAPP_NUMBER = "919876543210";
export const DEFAULT_WHATSAPP_MESSAGE = "Hello CALVIN, I need assistance.";
export const DEFAULT_SUPPORT_EMAIL = "care@calvinaatamaker.com";

export type SocialPlatformKey =
  | "instagram"
  | "facebook"
  | "youtube"
  | "linkedin"
  | "pinterest"
  | "twitter";

export type SocialPlatformConfig = {
  enabled: boolean;
  url: string;
};

export type GlobalSocialLinks = Record<SocialPlatformKey, SocialPlatformConfig>;

export type GlobalSiteSettings = {
  // 1. Contact Information
  supportPhone: string;
  secondaryPhone: string;
  supportEmail: string;
  businessEmail: string;
  businessAddress: string;
  supportHours: string;
  // 2. WhatsApp Settings
  whatsappNumber: string;
  whatsappDefaultMessage: string;
  // 3. Social Media
  socialLinks: GlobalSocialLinks;
  // 4. Shared External Links
  officialWebsiteUrl: string;
  amazonStoreUrl: string;
  // 5. Business & Brand Information
  brandName: string;
  shortBrandDescription: string;
  copyrightBrandName: string;
  supportDisplayLabel: string;
  footerBrandDescription: string;
};

export const DEFAULT_GLOBAL_SITE_SETTINGS: GlobalSiteSettings = {
  supportPhone: DEFAULT_SUPPORT_PHONE,
  secondaryPhone: "",
  supportEmail: DEFAULT_SUPPORT_EMAIL,
  businessEmail: "",
  businessAddress: "",
  supportHours: "Mon–Sat, 10:00 AM – 6:30 PM IST",
  whatsappNumber: DEFAULT_WHATSAPP_NUMBER,
  whatsappDefaultMessage: DEFAULT_WHATSAPP_MESSAGE,
  socialLinks: {
    instagram: { enabled: true, url: "https://instagram.com/calvinaatamaker" },
    facebook: { enabled: true, url: "https://facebook.com/calvinaatamaker" },
    youtube: { enabled: true, url: "https://youtube.com/@calvinaatamaker" },
    linkedin: { enabled: false, url: "" },
    pinterest: { enabled: false, url: "" },
    twitter: { enabled: false, url: "" },
  },
  officialWebsiteUrl: "https://www.calvinhome.in",
  amazonStoreUrl: "",
  brandName: "CALVIN AATAMAKER",
  shortBrandDescription:
    "Precision-engineered domestic flour mills crafted for fresh, nutritious, stone-ground atta in every Indian kitchen.",
  copyrightBrandName: "CALVIN",
  supportDisplayLabel: "Customer Support",
  footerBrandDescription:
    "Precision-engineered domestic flour mills crafted for fresh, nutritious, stone-ground atta in every Indian kitchen.",
};

export function normalizeDigits(value: string | null | undefined): string {
  if (!value || typeof value !== "string") return "";
  return value.replace(/\D+/g, "");
}

export function extractWhatsAppDigits(
  whatsappLinkOrNumber?: string | null,
  fallbackPhone?: string | null
): string {
  const raw = (whatsappLinkOrNumber || "").trim();
  if (raw) {
    const waMatch = raw.match(/wa\.me\/(\d+)/i);
    if (waMatch?.[1]) return waMatch[1];
    const digits = normalizeDigits(raw);
    if (digits.length >= 10) return digits;
  }
  const phoneDigits = normalizeDigits(fallbackPhone);
  if (phoneDigits.length >= 10) return phoneDigits;
  return DEFAULT_WHATSAPP_NUMBER;
}

export function buildTelHref(phone?: string | null): string {
  const trimmed = (phone || "").trim() || DEFAULT_SUPPORT_PHONE;
  const cleaned = trimmed.replace(/[^\d+]/g, "");
  return `tel:${cleaned || "+919876543210"}`;
}

export function buildWhatsAppHref(
  whatsappLinkOrNumber?: string | null,
  fallbackPhone?: string | null,
  message: string = DEFAULT_WHATSAPP_MESSAGE
): string {
  const digits = extractWhatsAppDigits(whatsappLinkOrNumber, fallbackPhone);
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${digits}?text=${encoded}`;
}

export function normalizeGlobalSiteSettings(
  raw?: Record<string, unknown> | null
): GlobalSiteSettings {
  if (!raw || typeof raw !== "object") return DEFAULT_GLOBAL_SITE_SETTINGS;

  const rawSocials = (raw.socialLinks as Record<string, unknown> | undefined) || {};
  const socialLinks: GlobalSocialLinks = {
    ...DEFAULT_GLOBAL_SITE_SETTINGS.socialLinks,
  };

  (Object.keys(socialLinks) as SocialPlatformKey[]).forEach((key) => {
    const entry = rawSocials[key];
    if (entry && typeof entry === "object") {
      const obj = entry as { enabled?: boolean; url?: string };
      socialLinks[key] = {
        enabled: obj.enabled !== false,
        url: typeof obj.url === "string" ? obj.url.trim() : "",
      };
    } else if (typeof entry === "string") {
      socialLinks[key] = {
        enabled: Boolean(entry.trim()),
        url: entry.trim(),
      };
    }
  });

  const str = (key: string, fallback: string) =>
    typeof raw[key] === "string" && (raw[key] as string).trim()
      ? (raw[key] as string).trim()
      : fallback;

  return {
    supportPhone: str("supportPhone", str("support_phone", DEFAULT_SUPPORT_PHONE)),
    secondaryPhone: str("secondaryPhone", ""),
    supportEmail: str("supportEmail", str("support_email", DEFAULT_SUPPORT_EMAIL)),
    businessEmail: str("businessEmail", ""),
    businessAddress: str("businessAddress", str("business_address", "")),
    supportHours: str("supportHours", DEFAULT_GLOBAL_SITE_SETTINGS.supportHours),
    whatsappNumber: str(
      "whatsappNumber",
      str("whatsappLink", DEFAULT_WHATSAPP_NUMBER)
    ),
    whatsappDefaultMessage: str(
      "whatsappDefaultMessage",
      DEFAULT_WHATSAPP_MESSAGE
    ),
    socialLinks,
    officialWebsiteUrl: str(
      "officialWebsiteUrl",
      DEFAULT_GLOBAL_SITE_SETTINGS.officialWebsiteUrl
    ),
    amazonStoreUrl: str("amazonStoreUrl", ""),
    brandName: str("brandName", DEFAULT_GLOBAL_SITE_SETTINGS.brandName),
    shortBrandDescription: str(
      "shortBrandDescription",
      DEFAULT_GLOBAL_SITE_SETTINGS.shortBrandDescription
    ),
    copyrightBrandName: str(
      "copyrightBrandName",
      DEFAULT_GLOBAL_SITE_SETTINGS.copyrightBrandName
    ),
    supportDisplayLabel: str(
      "supportDisplayLabel",
      DEFAULT_GLOBAL_SITE_SETTINGS.supportDisplayLabel
    ),
    footerBrandDescription: str(
      "footerBrandDescription",
      DEFAULT_GLOBAL_SITE_SETTINGS.footerBrandDescription
    ),
  };
}

export async function getGlobalSiteSettings(): Promise<GlobalSiteSettings> {
  try {
    const { data } = await supabase
      .from("store_settings")
      .select("value, setting_value")
      .eq("setting_key", "general_store_settings")
      .eq("is_public", true)
      .maybeSingle();
    const payload = (data?.value || data?.setting_value) as Record<
      string,
      unknown
    > | null;
    if (payload) {
      return normalizeGlobalSiteSettings(payload);
    }
  } catch {
    // fallback to defaults
  }
  return DEFAULT_GLOBAL_SITE_SETTINGS;
}
