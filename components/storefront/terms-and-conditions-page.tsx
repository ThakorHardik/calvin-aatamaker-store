"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  FileText,
  Globe,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";
import {
  DEFAULT_GLOBAL_SITE_SETTINGS,
  getGlobalSiteSettings,
  type GlobalSiteSettings,
} from "@/lib/support-contact";

const TOC_ITEMS = [
  { id: "sec-01", num: "01", label: "Interpretation & Definitions" },
  { id: "sec-02", num: "02", label: "Acceptance & Eligibility" },
  { id: "sec-03", num: "03", label: "Website Access & Accounts" },
  { id: "sec-04", num: "04", label: "Products & Availability" },
  { id: "sec-05", num: "05", label: "Pricing, Taxes & Payments" },
  { id: "sec-06", num: "06", label: "Orders & Acceptance" },
  { id: "sec-07", num: "07", label: "Shipping & Delivery" },
  { id: "sec-08", num: "08", label: "Returns & Refunds" },
  { id: "sec-09", num: "09", label: "Warranty & Support" },
  { id: "sec-10", num: "10", label: "Product Customization" },
  { id: "sec-11", num: "11", label: "Intellectual Property" },
  { id: "sec-12", num: "12", label: "Acceptable Use" },
  { id: "sec-13", num: "13", label: "Hyperlinks & iFrames" },
  { id: "sec-14", num: "14", label: "Accuracy & Availability" },
  { id: "sec-15", num: "15", label: "Disclaimers" },
  { id: "sec-16", num: "16", label: "Limitation of Liability" },
  { id: "sec-17", num: "17", label: "Customer Responsibilities" },
  { id: "sec-18", num: "18", label: "Suspension & Termination" },
  { id: "sec-19", num: "19", label: "Governing Law & Disputes" },
  { id: "sec-20", num: "20", label: "Changes to These Terms" },
  { id: "sec-21", num: "21", label: "Contact Us" },
];

export default function TermsAndConditionsPage() {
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

  const brandName = settings.brandName || "CALVIN AATAMAKER";
  const websiteUrl = settings.officialWebsiteUrl || "https://www.calvinhome.in";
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
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="border-b border-[#EAE3D7] bg-[#FFF9F2] px-4 py-3 sm:px-6 lg:px-8"
      >
        <div className="mx-auto flex max-w-4xl items-center gap-2 text-xs text-[#6D746F]">
          <Link href="/" className="hover:text-[#242424] transition-colors">
            Home
          </Link>
          <ChevronRight size={13} />
          <span className="font-semibold text-[#242424]">
            Terms and Conditions
          </span>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="border-b border-[#EAE3D7] bg-[#FFF9F2] py-12 sm:py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#C49A50]">
            {brandName} · TERMS OF SERVICE
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-5xl font-semibold leading-tight text-[#242424]">
            Terms and Conditions
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#5A5A5A] max-w-2xl leading-relaxed">
            These Terms and Conditions govern your access to and use of the{" "}
            {brandName} website ({websiteUrl}) and our products and services. By
            accessing or using this website, you agree to these terms; if you do
            not agree, please discontinue use.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#EAE3D7] bg-white px-3.5 py-1 text-xs font-medium text-[#5A5A5A]">
              <FileText className="h-3.5 w-3.5 text-[#C49A50]" />
              <span>Legal Agreement · Last Updated: 21 December 2026</span>
            </span>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-12 sm:py-16 bg-white">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-10">
          {/* Contents Navigation */}
          <nav
            aria-label="Terms and Conditions Contents"
            className="rounded-2xl border border-[#EAE3D7] bg-[#FFF9F2]/60 p-5 sm:p-6"
          >
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C49A50] mb-3">
              Contents
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-xs sm:text-sm">
              {TOC_ITEMS.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className="text-[#4A4A4A] hover:text-[#C49A50] font-medium transition-colors"
                >
                  <span className="text-[#C49A50] font-semibold mr-1.5">
                    {item.num}
                  </span>
                  {item.label}
                </a>
              ))}
            </div>
          </nav>

          {/* 01 */}
          <section id="sec-01" className="space-y-3 border-b border-[#EAE3D7] pb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C49A50]">01</p>
            <h2 className="font-display text-2xl font-semibold text-[#242424]">
              Interpretation and Definitions
            </h2>
            <ul className="space-y-2 text-sm text-[#4A4A4A] leading-relaxed">
              <li><strong className="text-[#242424]">Company / CALVIN / We / Us / Our:</strong> {brandName}.</li>
              <li><strong className="text-[#242424]">Website:</strong> The official {brandName} storefront at {websiteUrl}.</li>
              <li><strong className="text-[#242424]">Customer / You / Your:</strong> Any individual accessing or placing an order on the Website.</li>
              <li><strong className="text-[#242424]">Account:</strong> A registered customer account on the Website.</li>
              <li><strong className="text-[#242424]">Products:</strong> Domestic flour mills (Aatamakers), accessories, and related items offered on the Website.</li>
              <li><strong className="text-[#242424]">Services:</strong> Storefront browsing, order placement, customization, warranty registration, and customer support.</li>
              <li><strong className="text-[#242424]">Order:</strong> A purchase request submitted by you through the Website checkout.</li>
              <li><strong className="text-[#242424]">Content:</strong> Text, product imagery, graphics, logos, 3D previews, and materials displayed on the Website.</li>
              <li><strong className="text-[#242424]">Service Providers:</strong> Third-party providers supporting hosting, database/authentication, payment processing, and logistics.</li>
            </ul>
          </section>

          {/* 02 */}
          <section id="sec-02" className="space-y-3 border-b border-[#EAE3D7] pb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C49A50]">02</p>
            <h2 className="font-display text-2xl font-semibold text-[#242424]">
              Acceptance and Eligibility
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#4A4A4A]">
              By accessing the Website or placing an Order, you agree to be bound by these Terms and Conditions and our{" "}
              <Link href="/pages/privacy" className="text-[#C49A50] underline underline-offset-2">
                Privacy Policy
              </Link>
              . You agree to use the Website only for lawful purposes and to provide accurate contact, billing, and delivery information when creating an Account or placing an Order.
            </p>
          </section>

          {/* 03 */}
          <section id="sec-03" className="space-y-3 border-b border-[#EAE3D7] pb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C49A50]">03</p>
            <h2 className="font-display text-2xl font-semibold text-[#242424]">
              Website Access and Customer Accounts
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#4A4A4A]">
              You may browse and place orders as a guest or through a registered{" "}
              <Link href="/account" className="text-[#C49A50] underline underline-offset-2">
                Customer Account
              </Link>
              . You are responsible for maintaining the confidentiality of your login credentials, keeping your contact and delivery details accurate, and for activity conducted through your Account. If you suspect unauthorized access, please contact our support team immediately.
            </p>
          </section>

          {/* 04 */}
          <section id="sec-04" className="space-y-3 border-b border-[#EAE3D7] pb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C49A50]">04</p>
            <h2 className="font-display text-2xl font-semibold text-[#242424]">
              Products, Descriptions and Availability
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#4A4A4A]">
              We strive to present accurate product descriptions, dimensions, finishes, and photography. Minor variations in colour or finish may occur due to screen calibration and lighting. Product availability and stock quantities are subject to change, and we reserve the right to correct listing errors and communicate any material order changes to you.
            </p>
          </section>

          {/* 05 */}
          <section id="sec-05" className="space-y-3 border-b border-[#EAE3D7] pb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C49A50]">05</p>
            <h2 className="font-display text-2xl font-semibold text-[#242424]">
              Pricing, Taxes and Payments
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#4A4A4A]">
              All prices are displayed in Indian Rupees (INR), and applicable taxes or shipping charges are shown at checkout before order confirmation. The final payable amount is the total displayed at checkout. Online payments are processed via Razorpay; if you experience a payment failure or duplicate charge concern, please contact our support team with your order reference.
            </p>
          </section>

          {/* 06 */}
          <section id="sec-06" className="space-y-3 border-b border-[#EAE3D7] pb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C49A50]">06</p>
            <h2 className="font-display text-2xl font-semibold text-[#242424]">
              Orders and Order Acceptance
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#4A4A4A]">
              Placing an Order constitutes an offer to purchase. Order confirmation is subject to verification, payment confirmation (where applicable), and stock availability. If an item is unavailable or a pricing/listing error occurs, we may contact you or cancel the affected Order with an appropriate refund in accordance with our policies.
            </p>
          </section>

          {/* 07 */}
          <section id="sec-07" className="space-y-3 border-b border-[#EAE3D7] pb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C49A50]">07</p>
            <h2 className="font-display text-2xl font-semibold text-[#242424]">
              Shipping and Delivery
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#4A4A4A]">
              Dispatch and delivery are governed by our{" "}
              <Link href="/pages/shipping" className="text-[#C49A50] underline underline-offset-2">
                Shipping Policy
              </Link>
              . Delivery timelines are indicative and may be affected by logistics, weather, or operational conditions. You are responsible for providing accurate delivery details and can monitor shipment status on our{" "}
              <Link href="/track-order" className="text-[#C49A50] underline underline-offset-2">
                Track Your Order
              </Link>{" "}
              page.
            </p>
          </section>

          {/* 08 */}
          <section id="sec-08" className="space-y-3 border-b border-[#EAE3D7] pb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C49A50]">08</p>
            <h2 className="font-display text-2xl font-semibold text-[#242424]">
              Returns, Refunds and Replacements
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#4A4A4A]">
              Return eligibility, reporting of damaged, defective, or incorrect products, inspection, and refund processing are governed by our{" "}
              <Link href="/pages/returns" className="text-[#C49A50] underline underline-offset-2">
                Returns &amp; Refund Policy
              </Link>
              .
            </p>
          </section>

          {/* 09 */}
          <section id="sec-09" className="space-y-3 border-b border-[#EAE3D7] pb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C49A50]">09</p>
            <h2 className="font-display text-2xl font-semibold text-[#242424]">
              Product Warranty and After-Sales Support
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#4A4A4A]">
              Applicable domestic warranty coverage, exclusions, and after-sales support are governed by the product&apos;s warranty terms. You can register your product purchase on our{" "}
              <Link href="/warranty-registration" className="text-[#C49A50] underline underline-offset-2">
                Warranty Registration
              </Link>{" "}
              page.
            </p>
          </section>

          {/* 10 */}
          <section id="sec-10" className="space-y-3 border-b border-[#EAE3D7] pb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C49A50]">10</p>
            <h2 className="font-display text-2xl font-semibold text-[#242424]">
              Product Customization
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#4A4A4A]">
              Where you use our product customization studio, you are responsible for reviewing your selected door design, finish, and configuration before placing an Order. Digital 2D and 3D previews are representative, and physical finishes may show reasonable variations. Customization options are subject to the constraints available in the configurator.
            </p>
          </section>

          {/* 11 */}
          <section id="sec-11" className="space-y-3 border-b border-[#EAE3D7] pb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C49A50]">11</p>
            <h2 className="font-display text-2xl font-semibold text-[#242424]">
              Intellectual Property and License
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#4A4A4A]">
              Unless otherwise stated, all Content on the Website—including {brandName} trademarks, logos, product imagery, text, graphics, and design—is owned by {brandName} or its licensors. You may access the Website for personal, non-commercial use only, and must not republish, sell, rent, sublicense, reproduce, or commercially exploit our Content without prior written permission.
            </p>
          </section>

          {/* 12 */}
          <section id="sec-12" className="space-y-3 border-b border-[#EAE3D7] pb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C49A50]">12</p>
            <h2 className="font-display text-2xl font-semibold text-[#242424]">
              Acceptable Website Use
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#4A4A4A]">
              You must not use the Website for unlawful or fraudulent purposes, attempt unauthorized access to our systems, introduce malware, use automated scraping or abuse tools that disrupt operations, or infringe third-party rights.
            </p>
          </section>

          {/* 13 */}
          <section id="sec-13" className="space-y-3 border-b border-[#EAE3D7] pb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C49A50]">13</p>
            <h2 className="font-display text-2xl font-semibold text-[#242424]">
              Hyperlinks, Third-Party Websites and iFrames
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#4A4A4A]">
              External websites may link to our Website provided the link is not deceptive and does not falsely imply sponsorship or endorsement. Unauthorized framing that alters the visual presentation of the Website is not permitted, and we may request removal of misleading links. External links are provided for convenience; we do not control third-party websites.
            </p>
          </section>

          {/* 14 */}
          <section id="sec-14" className="space-y-3 border-b border-[#EAE3D7] pb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C49A50]">14</p>
            <h2 className="font-display text-2xl font-semibold text-[#242424]">
              Content Accuracy and Website Availability
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#4A4A4A]">
              We make reasonable efforts to keep Website information accurate and available, though occasional corrections or interruptions due to maintenance or external service disruptions may occur. Nothing in these Terms removes your statutory rights under applicable law.
            </p>
          </section>

          {/* 15 */}
          <section id="sec-15" className="space-y-3 border-b border-[#EAE3D7] pb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C49A50]">15</p>
            <h2 className="font-display text-2xl font-semibold text-[#242424]">
              Disclaimers
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#4A4A4A]">
              To the extent permitted by applicable law, the Website and its informational content are provided on an &quot;as available&quot; basis without implied warranties beyond those expressly stated for our Products or required under Indian consumer protection law.
            </p>
          </section>

          {/* 16 */}
          <section id="sec-16" className="space-y-3 border-b border-[#EAE3D7] pb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C49A50]">16</p>
            <h2 className="font-display text-2xl font-semibold text-[#242424]">
              Limitation of Liability
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#4A4A4A]">
              To the extent permitted by applicable law, {brandName} is not liable for indirect or consequential losses arising from Website use. Nothing in these Terms excludes or limits liability where such exclusion or limitation is prohibited by applicable Indian law.
            </p>
          </section>

          {/* 17 */}
          <section id="sec-17" className="space-y-3 border-b border-[#EAE3D7] pb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C49A50]">17</p>
            <h2 className="font-display text-2xl font-semibold text-[#242424]">
              Customer Responsibilities and Indemnity
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#4A4A4A]">
              You are responsible for unlawful misuse of the Website or infringement of third-party rights caused by your actions, and agree to indemnify {brandName} proportionately to the extent permitted by applicable law.
            </p>
          </section>

          {/* 18 */}
          <section id="sec-18" className="space-y-3 border-b border-[#EAE3D7] pb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C49A50]">18</p>
            <h2 className="font-display text-2xl font-semibold text-[#242424]">
              Suspension and Termination
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#4A4A4A]">
              We may restrict or suspend Website or Account access in cases of fraud, security risk, misuse, or legal requirement, without affecting legitimate existing customer orders or statutory rights.
            </p>
          </section>

          {/* 19 */}
          <section id="sec-19" className="space-y-3 border-b border-[#EAE3D7] pb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C49A50]">19</p>
            <h2 className="font-display text-2xl font-semibold text-[#242424]">
              Governing Law and Disputes
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#4A4A4A]">
              These Terms and Conditions are governed by the laws of India, and disputes are subject to the jurisdiction of competent courts under applicable law. Nothing in these Terms limits your rights under applicable Indian consumer protection laws.
            </p>
          </section>

          {/* 20 */}
          <section id="sec-20" className="space-y-3 border-b border-[#EAE3D7] pb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C49A50]">20</p>
            <h2 className="font-display text-2xl font-semibold text-[#242424]">
              Changes to These Terms
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#4A4A4A]">
              We may update these Terms and Conditions from time to time. The latest revision date will always be displayed at the top of this page. Continued use of the Website after updates indicates acceptance where legally valid.
            </p>
          </section>

          {/* 21 */}
          <section
            id="sec-21"
            className="rounded-2xl border border-[#EAE3D7] bg-[#FFF9F2] p-6 sm:p-8"
          >
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C49A50]">
              21 · CONTACT US
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-[#242424]">
              Questions About These Terms?
            </h2>
            <p className="mt-2 text-sm text-[#5A5A5A]">
              If you have any questions regarding these Terms and Conditions,
              please contact {brandName}:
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
                      Support Email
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
                      Phone Number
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

              <a
                href={websiteUrl}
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
                    {websiteUrl}
                  </p>
                </div>
              </a>
            </div>

            {settings.businessAddress && (
              <div className="mt-4 flex items-start gap-2.5 text-xs text-[#5A5A5A]">
                <MapPin className="h-4 w-4 text-[#C49A50] shrink-0 mt-0.5" />
                <span className="whitespace-pre-line">
                  {settings.businessAddress}
                </span>
              </div>
            )}

            <div className="mt-5">
              <Link
                href="/pages/contact"
                className="inline-flex items-center gap-2 rounded-full border border-[#C49A50] bg-white px-5 py-2 text-xs font-semibold text-[#242424] transition hover:bg-[#C49A50]"
              >
                <span>Open Contact Us Page</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </section>
        </div>
      </section>
    </div>
  );
}
