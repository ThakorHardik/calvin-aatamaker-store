"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  Globe,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
} from "lucide-react";
import {
  DEFAULT_GLOBAL_SITE_SETTINGS,
  getGlobalSiteSettings,
  type GlobalSiteSettings,
} from "@/lib/support-contact";

const TOC_ITEMS = [
  { id: "sec-01", num: "01", label: "Introduction" },
  { id: "sec-02", num: "02", label: "Interpretation and Definitions" },
  { id: "sec-03", num: "03", label: "Collecting and Using Your Personal Data" },
  { id: "sec-04", num: "04", label: "Tracking Technologies and Cookies" },
  { id: "sec-05", num: "05", label: "Use of Your Personal Data" },
  { id: "sec-06", num: "06", label: "Sharing Your Personal Information" },
  { id: "sec-07", num: "07", label: "Retention of Your Personal Data" },
  { id: "sec-08", num: "08", label: "Transfer of Your Personal Data" },
  { id: "sec-09", num: "09", label: "Delete or Request Correction" },
  { id: "sec-10", num: "10", label: "Disclosure of Your Personal Data" },
  { id: "sec-11", num: "11", label: "Security of Your Personal Data" },
  { id: "sec-12", num: "12", label: "Children's Privacy" },
  { id: "sec-13", num: "13", label: "Links to Other Websites" },
  { id: "sec-14", num: "14", label: "Changes to This Privacy Policy" },
  { id: "sec-15", num: "15", label: "Contact Us" },
];

export default function PrivacyPolicyPage() {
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
          <span className="font-semibold text-[#242424]">Privacy Policy</span>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="border-b border-[#EAE3D7] bg-[#FFF9F2] py-12 sm:py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#C49A50]">
            CALVIN AATAMAKER · PRIVACY
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-5xl font-semibold leading-tight text-[#242424]">
            Privacy Policy
          </h1>
          <p className="mt-3 text-base sm:text-lg font-medium text-[#242424]">
            Your data matters. Your trust comes first.
          </p>
          <p className="mt-1.5 text-sm sm:text-base text-[#5A5A5A] max-w-2xl leading-relaxed">
            Learn how {brandName} collects, uses, protects and manages your
            personal information when you use our website and services.
          </p>
          <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#EAE3D7] bg-white px-3.5 py-1 text-xs font-medium text-[#5A5A5A]">
            <Lock className="h-3.5 w-3.5 text-[#C49A50]" />
            <span>Last Updated: 21 December 2026</span>
          </p>
        </div>
      </section>

      {/* Main Policy Document */}
      <section className="py-12 sm:py-16 bg-white">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-10">
          {/* Contents Navigation */}
          <nav
            aria-label="Privacy Policy Contents"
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

          {/* 01 — Introduction */}
          <section id="sec-01" className="space-y-3 border-b border-[#EAE3D7] pb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C49A50]">
              01
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#242424]">
              Introduction
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#4A4A4A]">
              This Privacy Policy describes {brandName}&apos;s policies and
              procedures regarding the collection, use, storage, disclosure, and
              protection of personal information when you access our website or
              use our services.
            </p>
            <p className="text-sm sm:text-base leading-relaxed text-[#4A4A4A]">
              Personal information is used to provide, maintain, and improve your
              shopping experience, fulfil orders, and deliver responsive
              customer support. Please review this policy carefully to
              understand your privacy choices and applicable rights under Indian
              law, including the Digital Personal Data Protection Act, 2023 and
              applicable rules as commenced.
            </p>
          </section>

          {/* 02 — Interpretation and Definitions */}
          <section id="sec-02" className="space-y-3 border-b border-[#EAE3D7] pb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C49A50]">
              02
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#242424]">
              Interpretation and Definitions
            </h2>
            <ul className="space-y-2 text-sm text-[#4A4A4A] leading-relaxed">
              <li>
                <strong className="text-[#242424]">Account:</strong> A unique
                registered account created for you to access order history,
                saved addresses, and warranty features on our Service.
              </li>
              <li>
                <strong className="text-[#242424]">Company:</strong> {brandName}
                .
              </li>
              <li>
                <strong className="text-[#242424]">Cookies:</strong> Small files
                and browser storage placed on your device to support essential
                session, cart, and preference functionality.
              </li>
              <li>
                <strong className="text-[#242424]">Country:</strong> India.
              </li>
              <li>
                <strong className="text-[#242424]">Device:</strong> Any
                computer, mobile phone, tablet, or other device used to access
                the Service.
              </li>
              <li>
                <strong className="text-[#242424]">Personal Data:</strong> Any
                information relating to an identified or identifiable
                individual.
              </li>
              <li>
                <strong className="text-[#242424]">Service:</strong> The{" "}
                {brandName} website, ecommerce storefront, and related customer
                services.
              </li>
              <li>
                <strong className="text-[#242424]">Service Provider:</strong>{" "}
                Any third-party entity that processes data on our behalf to
                operate hosting, database, authentication, payment, or delivery
                services.
              </li>
              <li>
                <strong className="text-[#242424]">Usage Data:</strong>{" "}
                Technical and diagnostic information collected automatically
                when using the Service.
              </li>
              <li>
                <strong className="text-[#242424]">Website:</strong> The
                official {brandName} storefront
                {settings.officialWebsiteUrl
                  ? ` (${settings.officialWebsiteUrl})`
                  : ""}
                .
              </li>
              <li>
                <strong className="text-[#242424]">You:</strong> The individual
                accessing or using the Service.
              </li>
            </ul>
          </section>

          {/* 03 — Collecting and Using Your Personal Data */}
          <section id="sec-03" className="space-y-4 border-b border-[#EAE3D7] pb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C49A50]">
              03
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#242424]">
              Collecting and Using Your Personal Data
            </h2>
            <div className="space-y-4 text-sm text-[#4A4A4A] leading-relaxed">
              <div>
                <h3 className="font-semibold text-[#242424]">
                  Personal Information
                </h3>
                <p className="mt-1">
                  First and last name, email address, phone number, billing
                  address, shipping address, city, state, PIN code, and
                  account-related information.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-[#242424]">
                  Order and Transaction Information
                </h3>
                <p className="mt-1">
                  Purchased products, customization selections, order
                  references, payment status, and delivery records. Online
                  payments are processed through Razorpay; {brandName} does not
                  store complete card numbers, CVV codes, or banking passwords.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-[#242424]">
                  Customer Support Information
                </h3>
                <p className="mt-1">
                  Information you voluntarily share through our Contact Us form,
                  warranty registration, return/refund enquiries, or support
                  channels.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-[#242424]">Usage Data</h3>
                <p className="mt-1">
                  Technical and security information such as IP address (used for
                  rate limiting and abuse prevention), browser type and version,
                  device/operating-system details, pages visited, and access
                  timestamps on desktop and mobile devices.
                </p>
              </div>
            </div>
          </section>

          {/* 04 — Tracking Technologies and Cookies */}
          <section id="sec-04" className="space-y-4 border-b border-[#EAE3D7] pb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C49A50]">
              04
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#242424]">
              Tracking Technologies and Cookies
            </h2>
            <div className="space-y-3 text-sm text-[#4A4A4A] leading-relaxed">
              <div>
                <h3 className="font-semibold text-[#242424]">
                  Necessary / Essential Cookies
                </h3>
                <p className="mt-1">
                  Essential session and authentication cookies (via Supabase
                  Auth) required to sign in, keep your account secure, and
                  prevent unauthorized access.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-[#242424]">
                  Functionality Storage
                </h3>
                <p className="mt-1">
                  Browser local storage used to preserve your shopping cart,
                  product comparison list, and storefront settings cache.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-[#242424]">
                  Session and Persistent Cookies
                </h3>
                <p className="mt-1">
                  Session cookies expire when you close your browser, whereas
                  persistent cookies/storage remain until they expire or you
                  clear them. You can control cookies via your browser settings,
                  though blocking essential cookies may affect login or cart
                  functionality.
                </p>
              </div>
            </div>
          </section>

          {/* 05 — Use of Your Personal Data */}
          <section id="sec-05" className="space-y-3 border-b border-[#EAE3D7] pb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C49A50]">
              05
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#242424]">
              Use of Your Personal Data
            </h2>
            <ol className="list-decimal pl-5 space-y-1.5 text-sm text-[#4A4A4A]">
              <li>Providing and maintaining the website and services.</li>
              <li>Managing customer accounts.</li>
              <li>Processing and fulfilling product orders.</li>
              <li>Performing purchase and service-related contracts.</li>
              <li>
                Processing payment transactions through integrated payment
                providers.
              </li>
              <li>Arranging shipping and delivery.</li>
              <li>Sending order confirmations and status updates.</li>
              <li>Providing customer service and handling enquiries.</li>
              <li>
                Managing eligible return, replacement, and refund requests.
              </li>
              <li>Maintaining website security and preventing fraud.</li>
              <li>Analysing website performance where applicable.</li>
              <li>Improving products, services, and customer experience.</li>
              <li>
                Sending promotional communications only where permitted and
                appropriately consented to.
              </li>
              <li>
                Meeting applicable legal, tax, and accounting obligations.
              </li>
            </ol>
          </section>

          {/* 06 — Sharing Your Personal Information */}
          <section id="sec-06" className="space-y-3 border-b border-[#EAE3D7] pb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C49A50]">
              06
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#242424]">
              Sharing Your Personal Information
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#4A4A4A]">
              We do not sell or rent your personal information. We share
              information only with verified service providers necessary to
              operate our storefront—including Supabase (database,
              authentication, and media storage), Razorpay (payment processing),
              and shipping/logistics partners for order delivery—as well as
              legal/regulatory authorities when required by law, during business
              transfers, or with your consent.
            </p>
          </section>

          {/* 07 — Retention of Your Personal Data */}
          <section id="sec-07" className="space-y-3 border-b border-[#EAE3D7] pb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C49A50]">
              07
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#242424]">
              Retention of Your Personal Data
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#4A4A4A]">
              We retain account information, order and transaction records,
              customer support records, and technical/security logs only for as
              long as necessary for the purposes described in this policy and to
              comply with applicable legal, tax, accounting, dispute-resolution,
              and agreement-enforcement obligations.
            </p>
          </section>

          {/* 08 — Transfer of Your Personal Data */}
          <section id="sec-08" className="space-y-3 border-b border-[#EAE3D7] pb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C49A50]">
              08
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#242424]">
              Transfer of Your Personal Data
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#4A4A4A]">
              Your information may be processed at {brandName}&apos;s business
              locations and by our cloud/infrastructure service providers in
              regions outside your state or country where their servers operate.
            </p>
          </section>

          {/* 09 — Delete or Request Correction */}
          <section id="sec-09" className="space-y-4 border-b border-[#EAE3D7] pb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C49A50]">
              09
            </p>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 text-[#7A927E]" />
              <h2 className="font-display text-2xl font-semibold text-[#242424]">
                Delete or Request Correction of Your Personal Data
              </h2>
            </div>
            <p className="text-sm sm:text-base leading-relaxed text-[#4A4A4A]">
              You may request access to, correction of, or updates to your
              personal information, withdraw applicable consent, or request
              deletion where legally permissible (subject to records we must
              retain for legal or regulatory obligations).
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/account"
                className="inline-flex items-center gap-2 rounded-full bg-[#C49A50] px-5 py-2.5 text-xs font-semibold text-[#242424] transition hover:bg-[#d4ab62]"
              >
                <span>Manage My Account</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/pages/contact"
                className="inline-flex items-center gap-2 rounded-full border border-[#D8CFC0] bg-white px-5 py-2.5 text-xs font-semibold text-[#242424] transition hover:border-[#C49A50]"
              >
                <span>Contact Support</span>
              </Link>
            </div>
          </section>

          {/* 10 — Disclosure of Your Personal Data */}
          <section id="sec-10" className="space-y-3 border-b border-[#EAE3D7] pb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C49A50]">
              10
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#242424]">
              Disclosure of Your Personal Data
            </h2>
            <div className="space-y-3 text-sm text-[#4A4A4A] leading-relaxed">
              <div>
                <h3 className="font-semibold text-[#242424]">
                  Business Transactions
                </h3>
                <p className="mt-1">
                  Relevant information may be transferred in connection with a
                  merger, acquisition, or asset transfer.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-[#242424]">
                  Law Enforcement &amp; Other Legal Requirements
                </h3>
                <p className="mt-1">
                  We may disclose Personal Data in response to valid legal
                  requests by public authorities, or when necessary to comply
                  with legal obligations, protect business rights and property,
                  investigate possible wrongdoing, protect customer/public
                  safety, or defend against legal claims.
                </p>
              </div>
            </div>
          </section>

          {/* 11 — Security of Your Personal Data */}
          <section id="sec-11" className="space-y-3 border-b border-[#EAE3D7] pb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C49A50]">
              11
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#242424]">
              Security of Your Personal Data
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#4A4A4A]">
              We use technical and organizational measures—including HTTPS
              encryption and database row-level security—to help protect
              Personal Data. However, no method of internet transmission or
              electronic storage is 100% secure, and we cannot guarantee
              absolute security.
            </p>
          </section>

          {/* 12 — Children's Privacy */}
          <section id="sec-12" className="space-y-3 border-b border-[#EAE3D7] pb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C49A50]">
              12
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#242424]">
              Children&apos;s Privacy
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#4A4A4A]">
              Our Service is intended for adult customers purchasing domestic
              appliances. In accordance with applicable Indian law, we do not
              knowingly collect personal data from children without required
              parental/guardian consent.
            </p>
          </section>

          {/* 13 — Links to Other Websites */}
          <section id="sec-13" className="space-y-3 border-b border-[#EAE3D7] pb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C49A50]">
              13
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#242424]">
              Links to Other Websites
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#4A4A4A]">
              Our website may contain links to third-party websites or services.
              We do not control their privacy practices and encourage you to
              review the privacy policy of every external site you visit.
            </p>
          </section>

          {/* 14 — Changes to This Privacy Policy */}
          <section id="sec-14" className="space-y-3 border-b border-[#EAE3D7] pb-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#C49A50]">
              14
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#242424]">
              Changes to This Privacy Policy
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#4A4A4A]">
              We may update this Privacy Policy from time to time due to changes
              in our practices, website functionality, or applicable law. The
              latest version and updated date will always be published on this
              page.
            </p>
          </section>

          {/* 15 — Contact Us */}
          <section
            id="sec-15"
            className="rounded-2xl border border-[#EAE3D7] bg-[#FFF9F2] p-6 sm:p-8"
          >
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C49A50]">
              15 · CONTACT US
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-[#242424]">
              Privacy Enquiries &amp; Requests
            </h2>
            <p className="mt-2 text-sm text-[#5A5A5A]">
              If you have questions about this Privacy Policy or wish to submit
              a personal-information request, please contact {brandName}:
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
