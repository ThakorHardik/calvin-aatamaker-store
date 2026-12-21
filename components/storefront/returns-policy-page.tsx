"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Globe,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import {
  DEFAULT_GLOBAL_SITE_SETTINGS,
  getGlobalSiteSettings,
  type GlobalSiteSettings,
} from "@/lib/support-contact";

const RETURN_CONDITIONS = [
  {
    num: "01",
    title: "Product Defect or Physical Damage",
    body: "If your product arrives damaged, has a manufacturing defect, or is materially different from what you ordered, contact our support team promptly.",
  },
  {
    num: "02",
    title: "Product Not Working Properly",
    body: "For mechanical or electrical issues, contact our support team within 07 days of delivery. Our team may request photographs, videos, or other information to understand the issue and determine the appropriate resolution.",
  },
  {
    num: "03",
    title: "Incorrect Product Received",
    body: "If you receive an item different from your confirmed order, report the issue within 07 days of delivery with supporting photographs.",
  },
];

const RETURN_STEPS = [
  "Log in to your CALVIN AATAMAKER account.",
  "Open your account's order history.",
  "Select the relevant order.",
  "Use the available return or support-request option, if enabled for that order.",
  "Submit the reason for your request and the required supporting information.",
];

export default function ReturnsPolicyPage() {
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
      {/* Hero Section */}
      <section className="border-b border-[#EAE3D7] bg-[#FFF9F2] py-12 sm:py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#C49A50]">
            CALVIN AATAMAKER · RETURNS &amp; REFUNDS
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-5xl font-semibold leading-tight text-[#242424]">
            Returns &amp; Refund Policy
          </h1>
          <p className="mt-3 text-base sm:text-lg font-medium text-[#242424]">
            Your satisfaction matters. We&apos;re here to make things right.
          </p>
          <p className="mt-1.5 text-sm sm:text-base text-[#5A5A5A] max-w-2xl leading-relaxed">
            A transparent and customer-first approach to returns, replacements
            and refunds.
          </p>
        </div>
      </section>

      {/* Main Editorial Content */}
      <section className="py-12 sm:py-16 bg-white">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-10">
          {/* 07-Day Return Window Highlight */}
          <div className="rounded-2xl border border-[#C49A50]/40 bg-[#FFF9F2] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center gap-6">
            <div className="shrink-0 flex h-20 w-24 flex-col items-center justify-center rounded-xl border border-[#C49A50]/40 bg-white text-center">
              <span className="font-display text-2xl font-bold text-[#C49A50] leading-none">
                07
              </span>
              <span className="mt-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#242424]">
                DAYS
              </span>
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#242424]">
                Returns within 07 days of delivery
              </h2>
              <p className="mt-2 text-sm sm:text-base text-[#4A4A4A] leading-relaxed">
                If you are not satisfied with your purchase because of a product
                defect, physical damage, an incorrect item, or a functional
                issue, you may request a return within{" "}
                <strong className="text-[#242424]">
                  07 days from the date of delivery
                </strong>
                .
              </p>
              <ul className="mt-3 space-y-1.5 text-xs sm:text-sm text-[#5A5A5A]">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#7A927E] shrink-0 mt-0.5" />
                  <span>
                    Keep the original packaging, invoice and included
                    accessories wherever possible.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#7A927E] shrink-0 mt-0.5" />
                  <span>
                    Retain the product in its original condition, subject to
                    reasonable inspection or testing needed to identify a
                    reported defect.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#7A927E] shrink-0 mt-0.5" />
                  <span>
                    Share clear photographs or videos when reporting damage,
                    defects or functional problems.
                  </span>
                </li>
              </ul>
            </div>
          </div>

          {/* Introduction */}
          <div className="space-y-3 border-b border-[#EAE3D7] pb-8">
            <h2 className="font-display text-2xl font-semibold text-[#242424]">
              Introduction
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#4A4A4A]">
              Thank you for choosing CALVIN AATAMAKER. We want you to have a
              dependable and satisfying experience with every purchase. If your
              product arrives damaged, has a manufacturing defect, or does not
              function correctly, our team is here to help.
            </p>
            <p className="text-sm sm:text-base leading-relaxed text-[#4A4A4A]">
              Please review the following policy to understand return
              eligibility and the process for requesting assistance.
            </p>
          </div>

          {/* Conditions for Return */}
          <div className="space-y-5 border-b border-[#EAE3D7] pb-8">
            <h2 className="font-display text-2xl font-semibold text-[#242424]">
              Conditions for Return
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {RETURN_CONDITIONS.map((cond) => (
                <div
                  key={cond.num}
                  className="rounded-xl border border-[#EAE3D7] bg-[#FFF9F2]/50 p-5"
                >
                  <span className="text-[11px] font-bold tracking-[0.16em] text-[#C49A50]">
                    {cond.num}
                  </span>
                  <h3 className="mt-1.5 text-base font-semibold text-[#242424]">
                    {cond.title}
                  </h3>
                  <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#5A5A5A]">
                    {cond.body}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* How to Initiate a Return */}
          <div className="space-y-5 border-b border-[#EAE3D7] pb-8">
            <div className="flex items-center gap-2.5">
              <RotateCcw className="h-5 w-5 text-[#C49A50]" />
              <h2 className="font-display text-2xl font-semibold text-[#242424]">
                How to Initiate a Return
              </h2>
            </div>
            <ol className="space-y-3">
              {RETURN_STEPS.map((stepText, idx) => (
                <li
                  key={stepText}
                  className="flex items-start gap-3 rounded-xl border border-[#EAE3D7] bg-white px-4 py-3 text-sm text-[#4A4A4A]"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FFF9F2] border border-[#C49A50]/40 text-xs font-bold text-[#C49A50]">
                    {idx + 1}
                  </span>
                  <span className="pt-0.5">{stepText}</span>
                </li>
              ))}
            </ol>
            <div className="pt-2">
              <Link
                href="/account/orders"
                className="inline-flex items-center gap-2 rounded-full bg-[#C49A50] px-6 py-2.5 text-xs sm:text-sm font-semibold text-[#242424] shadow-sm transition hover:bg-[#d4ab62]"
              >
                <span>Start a Return / View My Orders</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Reporting Damaged or Incorrect Products */}
          <div className="space-y-3 border-b border-[#EAE3D7] pb-8">
            <h2 className="font-display text-2xl font-semibold text-[#242424]">
              Reporting Damaged or Incorrect Products
            </h2>
            <p className="text-sm sm:text-base text-[#4A4A4A]">
              Please raise a query within 07 days of receiving the product and
              include:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-sm text-[#5A5A5A]">
              <li>Your order number.</li>
              <li>A brief description of the issue.</li>
              <li>
                Clear photographs of physical damage or incorrect products.
              </li>
              <li>
                A short video demonstrating a functional problem, wherever
                relevant.
              </li>
            </ul>
          </div>

          {/* Refund Process */}
          <div className="space-y-3 border-b border-[#EAE3D7] pb-8">
            <div className="flex items-center gap-2.5">
              <Clock className="h-5 w-5 text-[#C49A50]" />
              <h2 className="font-display text-2xl font-semibold text-[#242424]">
                Refund Process
              </h2>
            </div>
            <p className="text-sm sm:text-base leading-relaxed text-[#4A4A4A]">
              After the returned product is received and inspected, we will
              inform you whether the refund request is approved or declined.
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-sm text-[#5A5A5A]">
              <li>
                Approved refunds are initiated through the original payment
                method wherever supported.
              </li>
              <li>
                The time taken for the amount to appear in your account may
                depend on the payment provider or banking institution.
              </li>
              <li>
                Our support team can assist with refund-status queries at any
                time.
              </li>
            </ul>
          </div>

          {/* Exclusions and Special Conditions */}
          <div className="space-y-3 border-b border-[#EAE3D7] pb-8">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 text-[#7A927E]" />
              <h2 className="font-display text-2xl font-semibold text-[#242424]">
                Exclusions and Special Conditions
              </h2>
            </div>
            <p className="text-sm sm:text-base leading-relaxed text-[#4A4A4A]">
              Some products may be non-returnable or subject to specific return
              conditions due to their nature, customization, or other applicable
              restrictions. Any such restrictions are clearly communicated on
              the relevant product page before purchase. Nothing in this section
              removes your applicable rights regarding defective, damaged, or
              incorrectly supplied products.
            </p>
          </div>

          {/* Need Help? (Dynamic Global Website Settings) */}
          <div className="rounded-2xl border border-[#EAE3D7] bg-[#FFF9F2] p-6 sm:p-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C49A50]">
              NEED HELP?
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-[#242424]">
              Customer Support
            </h2>
            <p className="mt-2 text-sm text-[#5A5A5A]">
              Our {settings.brandName || "CALVIN AATAMAKER"} customer support
              team is here to help with return requests, damaged products, order
              issues, and refund queries.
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

            <p className="mt-6 pt-5 border-t border-[#EAE3D7] text-xs sm:text-sm italic text-[#5A5A5A]">
              Thank you for choosing CALVIN AATAMAKER. We value your trust and
              remain committed to making your shopping experience dependable and
              reassuring.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
