"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Clock,
  Globe,
  Mail,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  ShieldAlert,
  Truck,
} from "lucide-react";
import {
  DEFAULT_GLOBAL_SITE_SETTINGS,
  getGlobalSiteSettings,
  type GlobalSiteSettings,
} from "@/lib/support-contact";

const SHIPPING_SECTIONS = [
  {
    num: "01",
    title: "Introduction",
    icon: Package,
    body: "Thank you for choosing CALVIN AATAMAKER. We strive to provide a smooth and dependable delivery experience. Please review our shipping policy to understand how your orders are processed, dispatched and delivered.",
  },
  {
    num: "02",
    title: "Preferred Shipping Partners",
    icon: Truck,
    body: "We work with reliable logistics and courier services to deliver your orders safely. Carrier selection depends on destination serviceability, consignment weight, and operational availability.",
  },
  {
    num: "03",
    title: "Shipping Time",
    icon: Clock,
    body: "Orders are processed and prepared for dispatch after successful order confirmation. Dispatch timelines may vary depending on product availability, order confirmation, and operational requirements.",
  },
  {
    num: "04",
    title: "Tracking Your Order",
    icon: ArrowRight,
    body: "Once your order is dispatched, tracking information will be shared through the available order communication channels. You can also check your shipment status anytime using our dedicated Track Your Order page.",
    cta: { label: "Track Your Order", href: "/track-order" },
  },
  {
    num: "05",
    title: "Shipping Charges",
    icon: Package,
    body: "Shipping charges, if applicable, are calculated according to the order and delivery destination. You can review all applicable charges during checkout before completing your purchase.",
  },
  {
    num: "06",
    title: "Delivery Area",
    icon: MapPin,
    body: "CALVIN AATAMAKER serves customers across India, subject to serviceability at the delivery PIN code.",
  },
  {
    num: "07",
    title: "Delivery Delays",
    icon: AlertCircle,
    body: "Although we make every effort to deliver orders within the expected timeframe, unforeseen circumstances such as extreme weather, public holidays, transportation disruptions, or logistical issues may cause delays. Please contact our support team for assistance.",
  },
  {
    num: "08",
    title: "Shipping Restrictions",
    icon: ShieldAlert,
    body: "Certain locations or products may have delivery restrictions depending on courier availability, operational limitations, or applicable regulations. Any relevant restrictions are communicated before order completion wherever possible.",
  },
];

export default function ShippingPolicyPage() {
  const [settings, setSettings] = useState<GlobalSiteSettings>(
    DEFAULT_GLOBAL_SITE_SETTINGS
  );

  useEffect(() => {
    let active = true;
    const load = async () => {
      const s = await getGlobalSiteSettings();
      if (active) setSettings(s);
    };
    load();
    const onUpdate = () => load();
    window.addEventListener("calvin-settings-updated", onUpdate);
    return () => {
      active = false;
      window.removeEventListener("calvin-settings-updated", onUpdate);
    };
  }, []);

  const displayEmail = settings.supportEmail || settings.businessEmail;
  const displayPhone = settings.supportPhone;
  const cleanWa = settings.whatsappNumber.replace(/\D/g, "");
  const waHref = cleanWa
    ? `https://wa.me/${cleanWa}?text=${encodeURIComponent(
        settings.whatsappDefaultMessage || "Hello CALVIN, I need assistance."
      )}`
    : "";

  return (
    <div className="bg-white text-[#242424]">
      {/* Header Banner */}
      <section className="border-b border-[#EAE3D7] bg-[#FFF9F2] py-12 sm:py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#C49A50]">
            CALVIN AATAMAKER · SHIPPING
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-5xl font-semibold leading-tight text-[#242424]">
            Shipping Policy
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#5A5A5A] max-w-2xl leading-relaxed">
            Fast, reliable delivery. Carefully handled, from our home to yours.
          </p>
        </div>
      </section>

      {/* Policy Sections */}
      <section className="py-12 sm:py-16 bg-white">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-6">
          {SHIPPING_SECTIONS.map((sec) => {
            const Icon = sec.icon;
            return (
              <div
                key={sec.num}
                className="rounded-2xl border border-[#EAE3D7] bg-[#FFF9F2]/40 p-6 sm:p-7"
              >
                <div className="flex items-center gap-3 mb-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#EAE3D7] bg-white text-[#C49A50]">
                    <Icon className="h-4 w-4" strokeWidth={1.7} />
                  </span>
                  <span className="text-[11px] font-bold tracking-[0.16em] text-[#C49A50]">
                    {sec.num}
                  </span>
                  <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#242424]">
                    {sec.title}
                  </h2>
                </div>
                <p className="text-sm sm:text-base leading-relaxed text-[#4A4A4A]">
                  {sec.body}
                </p>
                {sec.cta && (
                  <div className="mt-4">
                    <Link
                      href={sec.cta.href}
                      className="inline-flex items-center gap-2 rounded-full bg-[#C49A50] px-5 py-2 text-xs font-semibold text-[#242424] transition hover:bg-[#d4ab62]"
                    >
                      <span>{sec.cta.label}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                )}
              </div>
            );
          })}

          {/* Contact & Support (Dynamic Global Website Settings) */}
          <div className="rounded-2xl border border-[#EAE3D7] bg-[#FFF9F2] p-6 sm:p-8 mt-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C49A50]">
              CONTACT &amp; SUPPORT
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-[#242424]">
              Questions About Shipping or Delivery?
            </h2>
            <p className="mt-2 text-sm text-[#5A5A5A]">
              Our {settings.brandName || "CALVIN AATAMAKER"} support team is
              available to assist you.
            </p>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              {displayEmail && (
                <a
                  href={`mailto:${displayEmail}`}
                  className="flex items-center gap-3 rounded-xl border border-[#EAE3D7] bg-white p-4 transition hover:border-[#C49A50]"
                >
                  <Mail className="h-4 w-4 text-[#7A927E] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#8E6F4E]">
                      Email Support
                    </p>
                    <p className="font-semibold text-[#242424] truncate">
                      {displayEmail}
                    </p>
                  </div>
                </a>
              )}

              {displayPhone && (
                <a
                  href={`tel:${displayPhone.replace(/\s+/g, "")}`}
                  className="flex items-center gap-3 rounded-xl border border-[#EAE3D7] bg-white p-4 transition hover:border-[#C49A50]"
                >
                  <Phone className="h-4 w-4 text-[#7A927E] shrink-0" />
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#8E6F4E]">
                      Phone Support
                    </p>
                    <p className="font-semibold text-[#242424]">
                      {displayPhone}
                    </p>
                  </div>
                </a>
              )}

              {waHref && (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 rounded-xl border border-[#EAE3D7] bg-white p-4 transition hover:border-[#C49A50]"
                >
                  <MessageCircle className="h-4 w-4 text-[#25D366] shrink-0" />
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#8E6F4E]">
                      WhatsApp
                    </p>
                    <p className="font-semibold text-[#242424]">
                      Chat with Support →
                    </p>
                  </div>
                </a>
              )}

              {settings.officialWebsiteUrl && (
                <a
                  href={settings.officialWebsiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 rounded-xl border border-[#EAE3D7] bg-white p-4 transition hover:border-[#C49A50]"
                >
                  <Globe className="h-4 w-4 text-[#7A927E] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#8E6F4E]">
                      Official Website
                    </p>
                    <p className="font-semibold text-[#242424] truncate">
                      {settings.officialWebsiteUrl}
                    </p>
                  </div>
                </a>
              )}
            </div>

            {settings.businessAddress && (
              <div className="mt-4 flex items-start gap-2.5 text-xs text-[#5A5A5A]">
                <MapPin className="h-4 w-4 text-[#C49A50] shrink-0 mt-0.5" />
                <span className="whitespace-pre-line">
                  {settings.businessAddress}
                </span>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
