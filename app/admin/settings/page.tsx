"use client";

import { useEffect, useState } from "react";
import { AdminHeader } from "@/components/admin/admin-header";
import { supabase } from "@/lib/supabase/client";
import {
  buildTelHref,
  buildWhatsAppHref,
  DEFAULT_GLOBAL_SITE_SETTINGS,
  normalizeGlobalSiteSettings,
  type GlobalSiteSettings,
  type SocialPlatformKey,
} from "@/lib/support-contact";
import {
  CheckCircle2,
  ExternalLink,
  Globe,
  Loader2,
  Mail,
  MessageCircle,
  Phone,
  Save,
  Share2,
  Store,
} from "lucide-react";

const SOCIAL_PLATFORMS: Array<{ key: SocialPlatformKey; label: string; placeholder: string }> = [
  { key: "instagram", label: "Instagram", placeholder: "https://instagram.com/calvinaatamaker" },
  { key: "facebook", label: "Facebook", placeholder: "https://facebook.com/calvinaatamaker" },
  { key: "youtube", label: "YouTube", placeholder: "https://youtube.com/@calvinaatamaker" },
  { key: "linkedin", label: "LinkedIn", placeholder: "https://linkedin.com/company/calvin" },
  { key: "pinterest", label: "Pinterest", placeholder: "https://pinterest.com/calvin" },
  { key: "twitter", label: "X / Twitter", placeholder: "https://x.com/calvin" },
];

const SOCIAL_DOMAINS: Record<SocialPlatformKey, string[]> = {
  instagram: ["instagram.com"],
  facebook: ["facebook.com", "fb.com"],
  youtube: ["youtube.com", "youtu.be"],
  linkedin: ["linkedin.com"],
  pinterest: ["pinterest.com", "pin.it"],
  twitter: ["x.com", "twitter.com"],
};

function validateSocialUrl(platform: SocialPlatformKey, rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return "URL must start with https://";
    }
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    const allowed = SOCIAL_DOMAINS[platform];
    if (!allowed.some((d) => host === d || host.endsWith(`.${d}`))) {
      return `Please enter a valid ${platform} URL.`;
    }
    return null;
  } catch {
    return "Please enter a valid URL (e.g. https://...).";
  }
}

export default function AdminGlobalSettingsPage() {
  const [settings, setSettings] = useState<GlobalSiteSettings>(
    DEFAULT_GLOBAL_SITE_SETTINGS
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [socialErrors, setSocialErrors] = useState<
    Partial<Record<SocialPlatformKey, string>>
  >({});
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const { data } = await supabase
          .from("store_settings")
          .select("value, setting_value")
          .eq("setting_key", "general_store_settings")
          .maybeSingle();
        const payload = (data?.value || data?.setting_value) as Record<
          string,
          unknown
        > | null;
        if (payload) {
          setSettings(normalizeGlobalSiteSettings(payload));
        }
      } catch {
        // use defaults
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (!isDirty) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty]);

  const updateField = <K extends keyof GlobalSiteSettings>(
    key: K,
    value: GlobalSiteSettings[K]
  ) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    setIsDirty(true);
    setStatusMessage(null);
  };

  const updateSocial = (
    platform: SocialPlatformKey,
    patch: { enabled?: boolean; url?: string }
  ) => {
    setSettings((prev) => ({
      ...prev,
      socialLinks: {
        ...prev.socialLinks,
        [platform]: {
          ...prev.socialLinks[platform],
          ...patch,
        },
      },
    }));
    setIsDirty(true);
    setStatusMessage(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    if (!settings.supportPhone.trim()) {
      setStatusMessage({
        type: "error",
        text: "Primary Contact Number is required.",
      });
      return;
    }

    const nextSocialErrors: Partial<Record<SocialPlatformKey, string>> = {};
    const trimmedSocials = { ...settings.socialLinks };
    (Object.keys(trimmedSocials) as SocialPlatformKey[]).forEach((key) => {
      const cfg = trimmedSocials[key];
      const cleanUrl = (cfg?.url || "").trim();
      trimmedSocials[key] = { ...cfg, url: cleanUrl };
      if (cfg?.enabled && cleanUrl) {
        const err = validateSocialUrl(key, cleanUrl);
        if (err) nextSocialErrors[key] = err;
      }
    });

    if (Object.keys(nextSocialErrors).length > 0) {
      setSocialErrors(nextSocialErrors);
      setStatusMessage({
        type: "error",
        text: "Please fix the invalid Social Media URL(s) highlighted below.",
      });
      return;
    }
    setSocialErrors({});

    const payloadToSave: GlobalSiteSettings = {
      ...settings,
      socialLinks: trimmedSocials,
    };

    setSaving(true);
    setStatusMessage(null);

    try {
      const { error } = await supabase.from("store_settings").upsert(
        {
          setting_key: "general_store_settings",
          value: payloadToSave,
          setting_value: payloadToSave,
          is_public: true,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "setting_key" }
      );

      if (error) {
        throw error;
      }

      setSettings(payloadToSave);
      try {
        localStorage.setItem("calvin-store-settings", JSON.stringify(payloadToSave));
        window.dispatchEvent(new Event("calvin-settings-updated"));
      } catch {
        // ignore storage errors
      }

      try {
        await fetch("/api/admin/revalidate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ path: "/" }),
        });
      } catch {
        // non-blocking revalidation
      }

      setIsDirty(false);
      setStatusMessage({
        type: "success",
        text: "Global Website Settings saved and synced across the storefront.",
      });
    } catch (err) {
      setStatusMessage({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Failed to save Global Website Settings.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-stone-50 pb-16">
      <AdminHeader
        title="Global Website Settings"
        subtitle="Manage your website's contact information, social media accounts and shared links from one place."
      />

      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 pt-6">
        {loading ? (
          <div className="flex items-center justify-center py-20 text-sm text-stone-500 gap-2">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Loading Global Website Settings...</span>
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-6">
            {statusMessage && (
              <div
                className={`rounded-xl border px-4 py-3 text-sm font-medium flex items-center gap-2 ${
                  statusMessage.type === "success"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-red-200 bg-red-50 text-red-800"
                }`}
              >
                {statusMessage.type === "success" && (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                )}
                <span>{statusMessage.text}</span>
              </div>
            )}

            {/* 1. Contact Information */}
            <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4">
              <div className="flex items-center gap-2.5 border-b border-stone-100 pb-3">
                <Phone className="h-4 w-4 text-stone-700" />
                <div>
                  <h2 className="text-sm font-bold text-stone-900">
                    1. Contact Information
                  </h2>
                  <p className="text-xs text-stone-500">
                    Used for phone call links, header/footer support, and customer care.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Primary Contact Number (Call Us) *
                  </label>
                  <input
                    type="text"
                    value={settings.supportPhone}
                    onChange={(e) => updateField("supportPhone", e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                  <p className="mt-1 text-[11px] text-stone-500">
                    Generates: <code>{buildTelHref(settings.supportPhone)}</code>
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Secondary Contact Number (Optional)
                  </label>
                  <input
                    type="text"
                    value={settings.secondaryPhone}
                    onChange={(e) => updateField("secondaryPhone", e.target.value)}
                    placeholder="+91 ..."
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Customer Support Email
                  </label>
                  <input
                    type="email"
                    value={settings.supportEmail}
                    onChange={(e) => updateField("supportEmail", e.target.value)}
                    placeholder="care@calvinaatamaker.com"
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Business Email (Optional)
                  </label>
                  <input
                    type="email"
                    value={settings.businessEmail}
                    onChange={(e) => updateField("businessEmail", e.target.value)}
                    placeholder="business@calvinaatamaker.com"
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Customer Support Hours
                  </label>
                  <input
                    type="text"
                    value={settings.supportHours}
                    onChange={(e) => updateField("supportHours", e.target.value)}
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Business Address (Optional)
                  </label>
                  <input
                    type="text"
                    value={settings.businessAddress}
                    onChange={(e) => updateField("businessAddress", e.target.value)}
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
            </section>

            {/* 2. WhatsApp Settings */}
            <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4">
              <div className="flex items-center gap-2.5 border-b border-stone-100 pb-3">
                <MessageCircle className="h-4 w-4 text-emerald-600" />
                <div>
                  <h2 className="text-sm font-bold text-stone-900">
                    2. WhatsApp Settings
                  </h2>
                  <p className="text-xs text-stone-500">
                    Independent WhatsApp number and default message used across navbar, footer, and product enquiry buttons.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    WhatsApp Number (with country code)
                  </label>
                  <input
                    type="text"
                    value={settings.whatsappNumber}
                    onChange={(e) => updateField("whatsappNumber", e.target.value)}
                    placeholder="919876543210"
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Default WhatsApp Message
                  </label>
                  <input
                    type="text"
                    value={settings.whatsappDefaultMessage}
                    onChange={(e) =>
                      updateField("whatsappDefaultMessage", e.target.value)
                    }
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <p className="text-[11px] text-stone-500 break-all">
                Preview link:{" "}
                <code>
                  {buildWhatsAppHref(
                    settings.whatsappNumber,
                    settings.supportPhone,
                    settings.whatsappDefaultMessage
                  )}
                </code>
              </p>
            </section>

            {/* 3. Social Media */}
            <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4">
              <div className="flex items-center gap-2.5 border-b border-stone-100 pb-3">
                <Share2 className="h-4 w-4 text-stone-700" />
                <div>
                  <h2 className="text-sm font-bold text-stone-900">
                    3. Social Media
                  </h2>
                  <p className="text-xs text-stone-500">
                    Only enabled platforms with valid URLs appear on the storefront.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {SOCIAL_PLATFORMS.map((p) => {
                  const cfg = settings.socialLinks[p.key];
                  return (
                    <div
                      key={p.key}
                      className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border border-stone-200 bg-stone-50/70 p-3"
                    >
                      <label className="inline-flex items-center gap-2 min-w-[130px] text-xs font-semibold text-stone-800 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={cfg.enabled}
                          onChange={(e) =>
                            updateSocial(p.key, { enabled: e.target.checked })
                          }
                          className="rounded border-stone-300"
                        />
                        <span>{p.label}</span>
                      </label>
                      <div className="flex-1 space-y-1">
                        <input
                          type="text"
                          value={cfg.url}
                          onChange={(e) => {
                            updateSocial(p.key, { url: e.target.value });
                            if (socialErrors[p.key]) {
                              setSocialErrors((prev) => ({ ...prev, [p.key]: undefined }));
                            }
                          }}
                          placeholder={p.placeholder}
                          disabled={!cfg.enabled}
                          className="w-full rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs disabled:opacity-50"
                        />
                        {socialErrors[p.key] && (
                          <p className="text-[11px] font-medium text-red-600">
                            {socialErrors[p.key]}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* 4. Shared External Links */}
            <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4">
              <div className="flex items-center gap-2.5 border-b border-stone-100 pb-3">
                <Globe className="h-4 w-4 text-stone-700" />
                <div>
                  <h2 className="text-sm font-bold text-stone-900">
                    4. Shared External Links
                  </h2>
                  <p className="text-xs text-stone-500">
                    Common external URLs shared across product sharing and storefront links.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Official Website URL
                  </label>
                  <input
                    type="url"
                    value={settings.officialWebsiteUrl}
                    onChange={(e) =>
                      updateField("officialWebsiteUrl", e.target.value)
                    }
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Marketplace / Amazon Store URL (Optional)
                  </label>
                  <input
                    type="url"
                    value={settings.amazonStoreUrl}
                    onChange={(e) => updateField("amazonStoreUrl", e.target.value)}
                    placeholder="https://www.amazon.in/..."
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
            </section>

            {/* 5. Business & Brand Information */}
            <section className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4">
              <div className="flex items-center gap-2.5 border-b border-stone-100 pb-3">
                <Store className="h-4 w-4 text-stone-700" />
                <div>
                  <h2 className="text-sm font-bold text-stone-900">
                    5. Business &amp; Brand Information
                  </h2>
                  <p className="text-xs text-stone-500">
                    Reusable brand text displayed in the footer and support areas.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Brand Display Name
                  </label>
                  <input
                    type="text"
                    value={settings.brandName}
                    onChange={(e) => updateField("brandName", e.target.value)}
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Copyright Brand Name
                  </label>
                  <input
                    type="text"
                    value={settings.copyrightBrandName}
                    onChange={(e) =>
                      updateField("copyrightBrandName", e.target.value)
                    }
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Footer Brand Description
                  </label>
                  <textarea
                    rows={2}
                    value={settings.footerBrandDescription}
                    onChange={(e) =>
                      updateField("footerBrandDescription", e.target.value)
                    }
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
            </section>

            {/* Save Bar */}
            <div className="flex items-center justify-between gap-4 pt-2">
              <span className="text-xs text-stone-500">
                {isDirty ? "You have unsaved changes." : "All changes saved."}
              </span>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-6 py-2.5 text-sm font-semibold text-white hover:bg-black disabled:opacity-50 cursor-pointer"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                <span>{saving ? "Saving..." : "Save Global Settings"}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
