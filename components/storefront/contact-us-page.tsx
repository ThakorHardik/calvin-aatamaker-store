"use client";

import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Clock,
  HelpCircle,
  Info,
  Mail,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";
import {
  DEFAULT_GLOBAL_SITE_SETTINGS,
  getGlobalSiteSettings,
  type GlobalSiteSettings,
} from "@/lib/support-contact";

const ENQUIRY_TYPES = [
  {
    id: "Product Enquiry",
    description: "Explore Aatamaker models, pricing, and suitability for your home.",
    icon: ShoppingBag,
  },
  {
    id: "Product Information",
    description: "Learn about features, grain compatibility, and everyday operation.",
    icon: Info,
  },
  {
    id: "Order & Delivery",
    description: "Questions about dispatch, shipping, or an existing order.",
    icon: Package,
  },
  {
    id: "Warranty & Service",
    description: "Warranty registration, maintenance guidance, or service support.",
    icon: ShieldCheck,
  },
  {
    id: "Business / Partnership",
    description: "Dealership, institutional, or distribution enquiries.",
    icon: Briefcase,
  },
  {
    id: "General Enquiry",
    description: "Any other question for the CALVIN team.",
    icon: HelpCircle,
  },
] as const;

function isValidIndianPhone(raw: string): boolean {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) return /^[6-9]\d{9}$/.test(digits);
  if (digits.length === 12 && digits.startsWith("91")) {
    return /^[6-9]\d{9}$/.test(digits.slice(2));
  }
  return false;
}

export default function ContactUsPage() {
  const [settings, setSettings] = useState<GlobalSiteSettings>(
    DEFAULT_GLOBAL_SITE_SETTINGS
  );
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [enquiryType, setEnquiryType] = useState<string>("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [preferredContact, setPreferredContact] = useState("Email");
  const [stepError, setStepError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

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

  const availableContactMethods = [
    ...(displayEmail ? ["Email"] : []),
    ...(displayPhone ? ["Phone"] : []),
    ...(cleanWa ? ["WhatsApp"] : []),
  ];

  const handleSelectEnquiry = (type: string) => {
    setEnquiryType(type);
    if (!subject.trim()) {
      setSubject(`${type} — CALVIN Aatamaker`);
    }
    setStepError(null);
  };

  const handleNext = () => {
    setStepError(null);
    if (step === 1) {
      if (!enquiryType) {
        setStepError("Please select an enquiry type to continue.");
        return;
      }
      setStep(2);
      return;
    }
    if (step === 2) {
      if (fullName.trim().length < 2) {
        setStepError("Please enter your full name.");
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        setStepError("Please enter a valid email address.");
        return;
      }
      if (!isValidIndianPhone(phone.trim())) {
        setStepError("Please enter a valid 10-digit Indian phone number.");
        return;
      }
      setStep(3);
      return;
    }
    if (step === 3) {
      if (!subject.trim()) {
        setStepError("Please enter a subject.");
        return;
      }
      if (message.trim().length < 10) {
        setStepError("Please enter a message (at least 10 characters).");
        return;
      }
      setStep(4);
    }
  };

  const handleSubmit = async () => {
    if (submitting) return;
    setStepError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enquiryType,
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          city: city.trim(),
          subject: subject.trim(),
          message: message.trim(),
          preferredContact,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        referenceId?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setStepError(data.error || "Unable to submit your enquiry.");
        return;
      }
      setSubmittedRef(data.referenceId || "CAL-RECEIVED");
    } catch {
      setStepError("Network error while submitting. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const mapQuery = settings.businessAddress
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        settings.businessAddress
      )}`
    : "";

  return (
    <div className="bg-white text-[#242424]">
      {/* Page Introduction */}
      <section className="border-b border-[#EAE3D7] bg-[#FFF9F2] py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#C49A50]">
              WE&apos;RE HERE TO HELP
            </p>
            <h1 className="mt-2 font-display text-3xl sm:text-5xl font-semibold leading-tight text-[#242424]">
              Let&apos;s Start a Conversation.
            </h1>
            <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#5A5A5A]">
              Whether you&apos;re exploring our Aatamaker, need product guidance
              or have a question about your order, our team is here to help.
            </p>
          </div>
        </div>
      </section>

      {/* Main Content: Multi-Step Form + Dynamic Contact Info */}
      <section className="py-12 sm:py-16 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Left: Multi-Step Enquiry Form */}
            <div className="lg:col-span-7 rounded-2xl border border-[#EAE3D7] bg-[#FFF9F2]/50 p-5 sm:p-8">
              {submittedRef ? (
                <div className="py-8 text-center space-y-4">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#7A927E]/15 text-[#7A927E]">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#242424]">
                    Enquiry Received
                  </h2>
                  <p className="text-sm text-[#5A5A5A] max-w-md mx-auto">
                    Thank you, {fullName}. Your enquiry has been recorded under
                    reference{" "}
                    <span className="font-semibold text-[#242424]">
                      {submittedRef}
                    </span>
                    . Our team will reach out via {preferredContact}.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedRef(null);
                      setStep(1);
                      setEnquiryType("");
                      setSubject("");
                      setMessage("");
                    }}
                    className="mt-2 inline-flex items-center gap-2 rounded-full border border-[#D8CFC0] bg-white px-5 py-2.5 text-xs font-semibold text-[#242424] hover:border-[#C49A50]"
                  >
                    Send Another Enquiry
                  </button>
                </div>
              ) : (
                <>
                  {/* Progress Indicator */}
                  <div className="mb-6">
                    <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#8E6F4E] mb-2">
                      <span>Step 0{step} of 04</span>
                      <span>
                        {step === 1 && "How Can We Help?"}
                        {step === 2 && "Your Details"}
                        {step === 3 && "Your Message"}
                        {step === 4 && "Review & Submit"}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EAE3D7]">
                      <div
                        className="h-full rounded-full bg-[#C49A50] transition-all duration-300"
                        style={{ width: `${(step / 4) * 100}%` }}
                      />
                    </div>
                  </div>

                  {stepError && (
                    <div
                      role="alert"
                      className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
                    >
                      {stepError}
                    </div>
                  )}

                  {step === 1 && (
                    <div>
                      <h2 className="font-display text-2xl font-semibold text-[#242424] mb-4">
                        Tell Us What You&apos;re Looking For.
                      </h2>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {ENQUIRY_TYPES.map((item) => {
                          const Icon = item.icon;
                          const selected = enquiryType === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => handleSelectEnquiry(item.id)}
                              className={`flex items-start gap-3 rounded-xl border p-4 text-left transition ${
                                selected
                                  ? "border-[#C49A50] bg-white shadow-sm ring-1 ring-[#C49A50]/30"
                                  : "border-[#EAE3D7] bg-white/80 hover:border-[#C49A50]/50 hover:bg-white"
                              }`}
                            >
                              <span
                                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                                  selected
                                    ? "bg-[#C49A50] text-[#242424]"
                                    : "bg-[#FFF9F2] text-[#7A927E]"
                                }`}
                              >
                                <Icon className="h-4 w-4" strokeWidth={1.7} />
                              </span>
                              <div>
                                <p className="text-sm font-semibold text-[#242424]">
                                  {item.id}
                                </p>
                                <p className="mt-1 text-xs leading-relaxed text-[#5A5A5A]">
                                  {item.description}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {step === 2 && (
                    <div className="space-y-4">
                      <h2 className="font-display text-2xl font-semibold text-[#242424]">
                        A Little About You.
                      </h2>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-[#242424] mb-1.5">
                            Full Name *
                          </label>
                          <input
                            type="text"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder="Your full name"
                            className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#C49A50]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#242424] mb-1.5">
                            Email Address *
                          </label>
                          <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@example.com"
                            className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#C49A50]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#242424] mb-1.5">
                            Phone Number *
                          </label>
                          <input
                            type="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="10-digit mobile number"
                            className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#C49A50]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#242424] mb-1.5">
                            City (Optional)
                          </label>
                          <input
                            type="text"
                            value={city}
                            onChange={(e) => setCity(e.target.value)}
                            placeholder="e.g. Ahmedabad"
                            className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#C49A50]"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {step === 3 && (
                    <div className="space-y-4">
                      <h2 className="font-display text-2xl font-semibold text-[#242424]">
                        Tell Us More.
                      </h2>
                      <div>
                        <label className="block text-xs font-semibold text-[#242424] mb-1.5">
                          Subject *
                        </label>
                        <input
                          type="text"
                          value={subject}
                          onChange={(e) => setSubject(e.target.value)}
                          className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#C49A50]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#242424] mb-1.5">
                          Message *
                        </label>
                        <textarea
                          rows={4}
                          value={message}
                          onChange={(e) => setMessage(e.target.value)}
                          placeholder="Share your requirements or question..."
                          className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#C49A50]"
                        />
                      </div>
                      {availableContactMethods.length > 0 && (
                        <div>
                          <label className="block text-xs font-semibold text-[#242424] mb-2">
                            Preferred Contact Method
                          </label>
                          <div className="flex flex-wrap gap-2">
                            {availableContactMethods.map((method) => (
                              <button
                                key={method}
                                type="button"
                                onClick={() => setPreferredContact(method)}
                                className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
                                  preferredContact === method
                                    ? "border-[#C49A50] bg-[#C49A50] text-[#242424]"
                                    : "border-[#D8CFC0] bg-white text-[#5A5A5A] hover:border-[#C49A50]"
                                }`}
                              >
                                {method}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {step === 4 && (
                    <div className="space-y-4">
                      <h2 className="font-display text-2xl font-semibold text-[#242424]">
                        Review &amp; Submit
                      </h2>
                      <div className="rounded-xl border border-[#EAE3D7] bg-white p-4 space-y-2.5 text-xs sm:text-sm">
                        <div className="flex justify-between gap-4 border-b border-[#F3EFE8] pb-2">
                          <span className="text-[#6D746F]">Enquiry Type</span>
                          <span className="font-semibold text-[#242424]">
                            {enquiryType}
                          </span>
                        </div>
                        <div className="flex justify-between gap-4 border-b border-[#F3EFE8] pb-2">
                          <span className="text-[#6D746F]">Name</span>
                          <span className="font-semibold text-[#242424]">
                            {fullName}
                          </span>
                        </div>
                        <div className="flex justify-between gap-4 border-b border-[#F3EFE8] pb-2">
                          <span className="text-[#6D746F]">Email</span>
                          <span className="font-semibold text-[#242424]">
                            {email}
                          </span>
                        </div>
                        <div className="flex justify-between gap-4 border-b border-[#F3EFE8] pb-2">
                          <span className="text-[#6D746F]">Phone</span>
                          <span className="font-semibold text-[#242424]">
                            {phone}
                          </span>
                        </div>
                        {city && (
                          <div className="flex justify-between gap-4 border-b border-[#F3EFE8] pb-2">
                            <span className="text-[#6D746F]">City</span>
                            <span className="font-semibold text-[#242424]">
                              {city}
                            </span>
                          </div>
                        )}
                        <div className="flex justify-between gap-4 border-b border-[#F3EFE8] pb-2">
                          <span className="text-[#6D746F]">Preferred</span>
                          <span className="font-semibold text-[#242424]">
                            {preferredContact}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#6D746F] block mb-1">
                            Subject &amp; Message
                          </span>
                          <p className="font-semibold text-[#242424]">
                            {subject}
                          </p>
                          <p className="mt-1 text-[#5A5A5A] whitespace-pre-line">
                            {message}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Form Navigation */}
                  <div className="mt-6 flex items-center justify-between gap-3 pt-4 border-t border-[#EAE3D7]">
                    {step > 1 ? (
                      <button
                        type="button"
                        onClick={() => {
                          setStepError(null);
                          setStep((prev) => (prev - 1) as 1 | 2 | 3 | 4);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#D8CFC0] bg-white px-5 py-2.5 text-xs font-semibold text-[#242424] hover:border-[#C49A50]"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        <span>Back</span>
                      </button>
                    ) : (
                      <div />
                    )}

                    {step < 4 ? (
                      <button
                        type="button"
                        onClick={handleNext}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#C49A50] px-6 py-2.5 text-xs font-semibold text-[#242424] shadow-sm transition hover:bg-[#d4ab62]"
                      >
                        <span>Continue</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={handleSubmit}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#C49A50] px-6 py-2.5 text-xs font-semibold text-[#242424] shadow-sm transition hover:bg-[#d4ab62] disabled:opacity-60"
                      >
                        <span>
                          {submitting ? "Submitting..." : "Submit Enquiry"}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Right: Dynamic Contact Information */}
            <div className="lg:col-span-5 space-y-5">
              <div className="rounded-2xl border border-[#EAE3D7] bg-white p-6 space-y-5">
                <h2 className="font-display text-2xl font-semibold text-[#242424]">
                  Direct Contact
                </h2>

                {displayEmail && (
                  <div className="flex items-start gap-3">
                    <Mail className="h-5 w-5 text-[#7A927E] mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-[#8E6F4E]">
                        Email Support
                      </p>
                      <a
                        href={`mailto:${displayEmail}`}
                        className="mt-0.5 block text-sm font-semibold text-[#242424] hover:text-[#C49A50]"
                      >
                        {displayEmail}
                      </a>
                    </div>
                  </div>
                )}

                {displayPhone && (
                  <div className="flex items-start gap-3">
                    <Phone className="h-5 w-5 text-[#7A927E] mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-[#8E6F4E]">
                        Phone Support
                      </p>
                      <a
                        href={`tel:${displayPhone.replace(/\s+/g, "")}`}
                        className="mt-0.5 block text-sm font-semibold text-[#242424] hover:text-[#C49A50]"
                      >
                        {displayPhone}
                      </a>
                    </div>
                  </div>
                )}

                {waHref && (
                  <div className="flex items-start gap-3">
                    <MessageCircle className="h-5 w-5 text-[#25D366] mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-[#8E6F4E]">
                        WhatsApp
                      </p>
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-0.5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#242424] hover:text-[#C49A50]"
                      >
                        Chat with us on WhatsApp →
                      </a>
                    </div>
                  </div>
                )}

                {settings.supportHours && (
                  <div className="flex items-start gap-3">
                    <Clock className="h-5 w-5 text-[#7A927E] mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-[#8E6F4E]">
                        Business Hours
                      </p>
                      <p className="mt-0.5 text-sm text-[#5A5A5A]">
                        {settings.supportHours}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {settings.businessAddress && (
                <div className="rounded-2xl border border-[#EAE3D7] bg-[#FFF9F2] p-6 space-y-3">
                  <div className="flex items-center gap-2 text-[#C49A50]">
                    <MapPin className="h-5 w-5 shrink-0" />
                    <h3 className="font-display text-xl font-semibold text-[#242424]">
                      Find Us
                    </h3>
                  </div>
                  <p className="text-xs text-[#6D746F]">
                    We&apos;d love to connect with you.
                  </p>
                  <p className="text-sm leading-relaxed text-[#4A4A4A] whitespace-pre-line">
                    {settings.businessAddress}
                  </p>
                  {mapQuery && (
                    <a
                      href={mapQuery}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#C49A50] bg-white px-4 py-2 text-xs font-semibold text-[#242424] transition hover:bg-[#C49A50]"
                    >
                      <span>Get Directions</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
