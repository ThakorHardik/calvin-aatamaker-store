"use client";

import { useEffect, useState } from "react";
import { Plus, Minus } from "lucide-react";
import {
  DEFAULT_GLOBAL_SITE_SETTINGS,
  getGlobalSiteSettings,
  type GlobalSiteSettings,
} from "@/lib/support-contact";

interface HomepageFaqProps {
  content?: Record<string, unknown>;
}

type FaqItem = {
  question: string;
  answer: string;
};

const defaultFaqs: FaqItem[] = [
  {
    question: "Can I grind grains other than wheat?",
    answer:
      "Yes! Calvin domestic flour mills grind Wheat, Bajra, Jowar, Maize, Rice, Chana Dal, Besan, and dry spices using dedicated interchangeable sieves.",
  },
  {
    question: "How much electricity does a 1 HP mill consume?",
    answer:
      "Approximately 0.75 units of electricity per hour of operation, costing less than ₹6 for grinding 10 kg of wheat.",
  },
  {
    question: "Is any regular stone sharpening or maintenance required?",
    answer:
      "No regular stone dressing is required. Our emery stones are precision-balanced for thousands of kilograms of reliable grinding.",
  },
  {
    question: "Do you provide doorstep delivery across India?",
    answer:
      "Yes, we provide safe, transit-insured doorstep delivery across India with complete unboxing instructions and included accessories.",
  },
  {
    question: "What is the warranty coverage on the machine?",
    answer:
      "Calvin domestic flour mills are covered by an official manufacturer warranty, including dedicated customer care support.",
  },
  {
    question: "How can I contact customer support?",
    answer:
      "Our support team can be reached Monday to Saturday (9 AM – 7 PM) via phone at +91 98765 43210 or email at care@calvinaatamaker.com.",
  },
];

export default function HomepageFaq({ content }: HomepageFaqProps = {}) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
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

  const heading =
    typeof content?.headline === "string" && content.headline.trim().length > 0
      ? content.headline
      : "Frequently Asked Questions";

  const subtitle =
    typeof content?.subtitle === "string" && content.subtitle.trim().length > 0
      ? content.subtitle
      : "Everything you need to know about Calvin domestic flour mills.";

  // Parse items from CMS content if present
  let items = defaultFaqs;
  if (content && Array.isArray(content.items) && content.items.length > 0) {
    const rawFaqs = content.items as Array<{
      q?: string;
      a?: string;
      isEnabled?: boolean;
      is_enabled?: boolean;
    }>;
    const parsed = rawFaqs.filter(
      (it) => it.isEnabled !== false && it.is_enabled !== false && typeof it?.q === "string" && it.q.trim().length > 0
    );
    if (parsed.length > 0) {
      items = parsed.map((it) => ({
        question: it.q ?? "",
        answer: (it.a ?? "")
          .replace(/\+91\s*98765\s*43210/g, globalSettings.supportPhone)
          .replace(/care@calvinaatamaker\.com/gi, globalSettings.supportEmail),
      }));
    }
  } else {
    items = defaultFaqs.map((it, idx) =>
      idx === defaultFaqs.length - 1
        ? {
            ...it,
            answer: `Our support team can be reached ${globalSettings.supportHours} via phone at ${globalSettings.supportPhone} or email at ${globalSettings.supportEmail}.`,
          }
        : it
    );
  }

  return (
    <section
      id="faq"
      className="relative z-10 border-b border-[#EAE3D8] bg-[#FAF7F2] px-5 py-14 sm:py-20"
      aria-labelledby="faq-heading"
    >
      <div className="mx-auto max-w-5xl">
        {/* Section Heading */}
        <div className="mb-10 text-center">
          <h2
            id="faq-heading"
            className="font-display text-2xl font-bold tracking-tight text-[#141211] sm:text-3xl lg:text-4xl"
          >
            {heading}
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-xs text-[#5E5854] sm:text-sm">
            {subtitle}
          </p>
        </div>

        {/* 2-Column Responsive Accordion Grid */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {items.map((faq, index) => {
            const isOpen = openIndex === index;
            const answerId = `faq-answer-${index}`;

            return (
              <div
                key={faq.question}
                className={`rounded-2xl border transition-all duration-200 ${
                  isOpen
                    ? "border-[#BD2031]/40 bg-white shadow-sm"
                    : "border-[#EAE3D8] bg-white/70 hover:bg-white"
                }`}
              >
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-3 p-5 text-left font-semibold text-sm text-[#141211]"
                  aria-expanded={isOpen}
                  aria-controls={answerId}
                  onClick={() => setOpenIndex(isOpen ? null : index)}
                >
                  <span>{faq.question}</span>
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs transition-colors ${
                      isOpen
                        ? "bg-[#BD2031] text-white"
                        : "bg-[#FAF7F2] text-[#8A827D]"
                    }`}
                  >
                    {isOpen ? <Minus size={13} /> : <Plus size={13} />}
                  </span>
                </button>

                {isOpen && (
                  <div
                    id={answerId}
                    className="border-t border-[#F5EFE6] px-5 pb-5 pt-3 text-xs leading-relaxed text-[#5E5854]"
                  >
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
