"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ChevronDown,
  Facebook,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Youtube,
} from "lucide-react";
import WelcomeGiftPopup from "@/components/storefront/welcome-gift-popup";
import { supabase } from "@/lib/supabase/client";
import {
  buildTelHref,
  buildWhatsAppHref,
  DEFAULT_GLOBAL_SITE_SETTINGS,
  getGlobalSiteSettings,
  type GlobalSiteSettings,
} from "@/lib/support-contact";

type FooterNavLink = {
  id: string;
  label: string;
  href: string;
  isExternal?: boolean;
  isEnabled?: boolean;
};

type FooterColumn = {
  title: string;
  links: FooterNavLink[];
};

interface StorefrontFooterProps {
  settings?: Record<string, unknown>;
}

const DEFAULT_FOOTER_COLUMNS: FooterColumn[] = [
  {
    title: "Explore",
    links: [
      { id: "f-all", label: "All Products", href: "/products", isEnabled: true },
      { id: "f-domestic", label: "Domestic Aatamaker", href: "/#explore-our-models", isEnabled: true },
      { id: "f-compare", label: "Compare Models", href: "/compare", isEnabled: true },
      { id: "f-blogs", label: "Milling Guide", href: "/blogs", isEnabled: true },
    ],
  },
  {
    title: "Customer Care",
    links: [
      { id: "f-track", label: "Track Your Order", href: "/track-order", isEnabled: true },
      { id: "f-shipping", label: "Shipping Policy", href: "/pages/shipping", isEnabled: true },
      { id: "f-warranty", label: "Support & Warranty", href: "/warranty-registration", isEnabled: true },
      { id: "f-contact", label: "Contact Us", href: "/pages/contact-us", isEnabled: true },
    ],
  },
  {
    title: "Legal & Trust",
    links: [
      { id: "f-privacy", label: "Privacy Policy", href: "/pages/privacy", isEnabled: true },
      { id: "f-terms", label: "Terms of Service", href: "/pages/terms-and-conditions", isEnabled: true },
      { id: "f-about", label: "About CALVIN", href: "/pages/about-us", isEnabled: true },
    ],
  },
];

function isSafeStorefrontHref(href: string) {
  const trimmed = (href || "").trim().toLowerCase();
  return !trimmed.startsWith("/admin") && !trimmed.includes("/admin/");
}

export default function StorefrontFooter({ settings }: StorefrontFooterProps) {
  const year = new Date().getFullYear();
  const [footerColumns, setFooterColumns] = useState<FooterColumn[] | null>(null);
  const [openAccordion, setOpenAccordion] = useState<string | null>(null);
  const [globalSettings, setGlobalSettings] = useState<GlobalSiteSettings>(
    DEFAULT_GLOBAL_SITE_SETTINGS
  );

  useEffect(() => {
    void getGlobalSiteSettings().then(setGlobalSettings);
    const onSettingsUpdated = () => {
      void getGlobalSiteSettings().then(setGlobalSettings);
    };
    window.addEventListener("calvin-settings-updated", onSettingsUpdated);
    return () => {
      window.removeEventListener("calvin-settings-updated", onSettingsUpdated);
    };
  }, []);

  useEffect(() => {
    function applyNavPayload(parsed: Record<string, unknown> | null) {
      if (!parsed) return;
      if (Array.isArray(parsed.footerColumns) && parsed.footerColumns.length > 0) {
        setFooterColumns(parsed.footerColumns as FooterColumn[]);
      }
    }

    function loadFromLocal() {
      try {
        const rawNav =
          localStorage.getItem("calvin-nav-menus") ||
          localStorage.getItem("calvin-navigation-settings");
        if (rawNav) {
          applyNavPayload(JSON.parse(rawNav));
        }
      } catch {
        // ignore storage errors
      }
    }

    async function loadFromSupabase() {
      try {
        const { data } = await supabase
          .from("store_settings")
          .select("value, setting_value")
          .eq("setting_key", "store_navigation_menus")
          .eq("is_public", true)
          .maybeSingle();
        const payload = (data?.value || data?.setting_value) as Record<string, unknown> | null;
        if (payload) {
          applyNavPayload(payload);
        }
      } catch {
        // ignore network errors
      }
    }

    loadFromLocal();
    void loadFromSupabase();
    window.addEventListener("calvin-nav-updated", loadFromLocal);
    window.addEventListener("storage", loadFromLocal);
    return () => {
      window.removeEventListener("calvin-nav-updated", loadFromLocal);
      window.removeEventListener("storage", loadFromLocal);
    };
  }, []);

  const columns = (
    footerColumns && footerColumns.length > 0 ? footerColumns : DEFAULT_FOOTER_COLUMNS
  ).map((col) => ({
    ...col,
    links: (col.links || []).filter(
      (l) => l.isEnabled !== false && l.label?.trim() && isSafeStorefrontHref(l.href)
    ),
  }));

  const supportPhone = globalSettings.supportPhone;
  const supportEmail = globalSettings.supportEmail;
  const businessAddress = globalSettings.businessAddress || null;
  const whatsappHref = buildWhatsAppHref(
    globalSettings.whatsappNumber,
    globalSettings.supportPhone,
    globalSettings.whatsappDefaultMessage
  );
  const socialLinks = {
    instagram: globalSettings.socialLinks.instagram.enabled
      ? globalSettings.socialLinks.instagram.url
      : "",
    facebook: globalSettings.socialLinks.facebook.enabled
      ? globalSettings.socialLinks.facebook.url
      : "",
    youtube: globalSettings.socialLinks.youtube.enabled
      ? globalSettings.socialLinks.youtube.url
      : "",
    whatsapp: whatsappHref,
  };

  const toggleAccordion = (key: string) => {
    setOpenAccordion((prev) => (prev === key ? null : key));
  };

  return (
    <>
      <WelcomeGiftPopup />
      <footer className="border-t border-[#E6DDD0] bg-[#FFF9F2] text-[#242424]">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8 pt-8 pb-6 md:pt-12 md:pb-8">
          {/* Desktop & Tablet Layout */}
          <div className="hidden md:block">
            {/* Area One: Brand & Contact */}
            <div className="flex items-start justify-between gap-12 pb-9 border-b border-[#E6DDD0]">
              <div className="max-w-sm space-y-3">
                <Link href="/" className="inline-block focus:outline-none">
                  <Image
                    src="/images/calvin-aatamaker-logo.png"
                    alt="CALVIN Aatamaker"
                    width={150}
                    height={50}
                    className="h-10 w-auto object-contain"
                  />
                </Link>
                <p className="text-sm leading-relaxed text-[#5E5854]">
                  Precision-engineered domestic flour mills crafted for fresh, nutritious, stone-ground atta in every Indian kitchen.
                </p>
                <div className="flex items-center gap-2.5 pt-1">
                  {socialLinks.instagram && (
                    <a
                      href={socialLinks.instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="CALVIN on Instagram"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#DFD5C7] bg-white text-[#242424] transition-colors hover:border-[#7A927E] hover:text-[#7A927E]"
                    >
                      <Instagram className="h-3.5 w-3.5" />
                    </a>
                  )}
                  {socialLinks.facebook && (
                    <a
                      href={socialLinks.facebook}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="CALVIN on Facebook"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#DFD5C7] bg-white text-[#242424] transition-colors hover:border-[#7A927E] hover:text-[#7A927E]"
                    >
                      <Facebook className="h-3.5 w-3.5" />
                    </a>
                  )}
                  {socialLinks.youtube && (
                    <a
                      href={socialLinks.youtube}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="CALVIN on YouTube"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#DFD5C7] bg-white text-[#242424] transition-colors hover:border-[#7A927E] hover:text-[#7A927E]"
                    >
                      <Youtube className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>

              {/* Right: Compact Contact List */}
              <div className="space-y-2.5 text-sm">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#C49A50]">
                  Customer Support
                </p>
                <ul className="space-y-2 text-[#242424]">
                  <li>
                    <a
                      href={buildTelHref(supportPhone)}
                      className="inline-flex items-center gap-2 transition-colors hover:text-[#7A927E]"
                    >
                      <Phone className="h-3.5 w-3.5 text-[#7A927E]" />
                      <span>{supportPhone}</span>
                    </a>
                  </li>
                  <li>
                    <a
                      href={`mailto:${supportEmail}`}
                      className="inline-flex items-center gap-2 transition-colors hover:text-[#7A927E]"
                    >
                      <Mail className="h-3.5 w-3.5 text-[#7A927E]" />
                      <span>{supportEmail}</span>
                    </a>
                  </li>
                  <li>
                    <a
                      href={socialLinks.whatsapp}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 transition-colors hover:text-[#7A927E]"
                    >
                      <MessageCircle className="h-3.5 w-3.5 text-[#7A927E]" />
                      <span>WhatsApp Support</span>
                    </a>
                  </li>
                  {businessAddress && (
                    <li className="inline-flex items-start gap-2 text-xs text-[#5E5854] max-w-xs">
                      <MapPin className="h-3.5 w-3.5 text-[#7A927E] shrink-0 mt-0.5" />
                      <span>{businessAddress}</span>
                    </li>
                  )}
                </ul>
              </div>
            </div>

            {/* Area Two: Customer Navigation (3-Column Grid) */}
            <div className="py-9 max-w-4xl grid grid-cols-3 gap-10">
              {columns.slice(0, 3).map((col) => (
                <div key={col.title}>
                  <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#7A927E]">
                    {col.title}
                  </h3>
                  <ul className="mt-3.5 space-y-2">
                    {col.links.map((link) => (
                      <li key={link.id}>
                        {link.isExternal ? (
                          <a
                            href={link.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm text-[#242424]/80 transition-colors hover:text-[#242424]"
                          >
                            {link.label}
                          </a>
                        ) : (
                          <Link
                            href={link.href}
                            className="text-sm text-[#242424]/80 transition-colors hover:text-[#242424]"
                          >
                            {link.label}
                          </Link>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          {/* Mobile Compact Layout */}
          <div className="md:hidden space-y-4">
            <div className="flex items-center justify-between gap-4">
              <Link href="/" className="inline-block">
                <Image
                  src="/images/calvin-aatamaker-logo.png"
                  alt="CALVIN Aatamaker"
                  width={130}
                  height={44}
                  className="h-8 w-auto object-contain"
                />
              </Link>
              <div className="flex items-center gap-2">
                {socialLinks.instagram && (
                  <a
                    href={socialLinks.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="CALVIN on Instagram"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#DFD5C7] bg-white text-[#242424]"
                  >
                    <Instagram className="h-3.5 w-3.5" />
                  </a>
                )}
                {socialLinks.facebook && (
                  <a
                    href={socialLinks.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="CALVIN on Facebook"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#DFD5C7] bg-white text-[#242424]"
                  >
                    <Facebook className="h-3.5 w-3.5" />
                  </a>
                )}
                {socialLinks.youtube && (
                  <a
                    href={socialLinks.youtube}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="CALVIN on YouTube"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#DFD5C7] bg-white text-[#242424]"
                  >
                    <Youtube className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>

            <p className="text-xs leading-relaxed text-[#5E5854]">
              Precision-engineered domestic flour mills for fresh, nutritious atta at home.
            </p>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#242424]">
              <a
                href={buildTelHref(supportPhone)}
                className="inline-flex items-center gap-1.5"
              >
                <Phone className="h-3.5 w-3.5 text-[#7A927E]" />
                <span>{supportPhone}</span>
              </a>
              <a
                href={`mailto:${supportEmail}`}
                className="inline-flex items-center gap-1.5 break-all"
              >
                <Mail className="h-3.5 w-3.5 text-[#7A927E]" />
                <span>{supportEmail}</span>
              </a>
            </div>

            {/* Compact Mobile Accordions (collapsed by default) */}
            <div className="divide-y divide-[#E6DDD0] border-y border-[#E6DDD0]">
              {columns.slice(0, 3).map((col) => {
                const isOpen = openAccordion === col.title;
                return (
                  <div key={col.title}>
                    <button
                      type="button"
                      onClick={() => toggleAccordion(col.title)}
                      aria-expanded={isOpen}
                      className="flex min-h-[44px] w-full items-center justify-between py-2.5 text-left text-xs font-bold uppercase tracking-[0.14em] text-[#242424]"
                    >
                      <span>{col.title}</span>
                      <ChevronDown
                        className={`h-4 w-4 text-[#7A927E] transition-transform duration-200 ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <ul className="pb-3 space-y-2">
                        {col.links.map((link) => (
                          <li key={link.id}>
                            {link.isExternal ? (
                              <a
                                href={link.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block py-1 text-sm text-[#5E5854]"
                              >
                                {link.label}
                              </a>
                            ) : (
                              <Link
                                href={link.href}
                                className="block py-1 text-sm text-[#5E5854]"
                              >
                                {link.label}
                              </Link>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Area Three: Copyright & Agency Credit */}
          <div className="mt-5 md:mt-0 border-t border-[#E6DDD0] pt-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#5E5854] text-center sm:text-left">
            <p>Copyright &copy; {year} CALVIN. All rights reserved.</p>
            <p>
              Developed &amp; Managed by{" "}
              <a
                href="https://techspheretechnology.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[#242424] underline-offset-4 transition-colors hover:text-[#7A927E] hover:underline"
              >
                TechSphere Technology
              </a>
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}
