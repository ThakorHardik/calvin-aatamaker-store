"use client";

import React from "react";
import { CreditCard, Lock, Smartphone, Building2 } from "lucide-react";

interface HomepageEmiShowcaseProps {
  content?: Record<string, unknown>;
}

export default function HomepageEmiShowcase({
  content,
}: HomepageEmiShowcaseProps) {
  // Hide section unless explicitly enabled with verified merchant configuration
  if (!content || content.isEnabled !== true) {
    return null;
  }

  const headline =
    typeof content?.headline === "string" && content.headline.trim().length > 0
      ? content.headline
      : "Payment Options";

  const subtitle =
    typeof content?.subtitle === "string" && content.subtitle.trim().length > 0
      ? content.subtitle
      : "Multiple secure payment methods accepted at checkout.";

  const paymentMethods = [
    {
      id: "upi",
      name: "UPI",
      desc: "Instant payment via Google Pay, PhonePe, Paytm, or BHIM",
      icon: Smartphone,
    },
    {
      id: "cards",
      name: "Debit & Credit Cards",
      desc: "Visa, Mastercard, RuPay, and American Express",
      icon: CreditCard,
    },
    {
      id: "netbanking",
      name: "Net Banking",
      desc: "Direct transfer from all leading Indian banks",
      icon: Building2,
    },
    {
      id: "secure",
      name: "256-Bit Encryption",
      desc: "PCI-DSS compliant payment processing",
      icon: Lock,
    },
  ];

  return (
    <section
      id="homepage-emi-showcase"
      data-section="emi_showcase"
      className="relative z-10 border-b border-[#EAE3D8] bg-[#FAF7F2] px-5 py-12 sm:py-16"
      aria-labelledby="emi-showcase-heading"
    >
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 text-center">
          <h2
            id="emi-showcase-heading"
            className="font-display text-xl font-bold tracking-tight text-[#141211] sm:text-2xl"
          >
            {headline}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-xs text-[#5E5854]">
            {subtitle}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {paymentMethods.map((m) => {
            const Icon = m.icon;
            return (
              <div
                key={m.id}
                className="flex flex-col items-center rounded-2xl border border-[#EAE3D8] bg-white p-4 text-center shadow-2xs"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FAF7F2] text-[#BD2031] border border-[#EAE3D8]">
                  <Icon size={20} />
                </div>
                <span className="mt-3 text-xs font-bold text-[#141211]">
                  {m.name}
                </span>
                <span className="mt-1 text-[10px] leading-relaxed text-[#8A827D]">
                  {m.desc}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
