"use client";

import { useState } from "react";
import {
  ChevronDown,
  Headphones,
  ShieldCheck,
  Truck,
} from "lucide-react";
import type { ConfidenceItem, ProductFaqItem } from "@/types/product-studio";

interface ProductConfidenceFaqProps {
  confidenceItems?: ConfidenceItem[];
  faqs?: ProductFaqItem[];
  warrantyNotice?: string;
  shippingNotice?: string;
}

export function ProductConfidenceFaq({
  confidenceItems = [],
  faqs = [],
  warrantyNotice,
  shippingNotice,
}: ProductConfidenceFaqProps) {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const activeConfidence = confidenceItems
    .filter((c) => c.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const activeFaqs = faqs
    .filter((f) => f.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <section className="mt-14 pt-10 border-t border-[#EAE3D8]">
      {/* Confidence & Guarantees Row */}
      {activeConfidence.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {activeConfidence.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-[#EAE3D8] bg-white p-6 shadow-xs flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-700 border border-red-100">
                    {item.iconName === "Truck" ? (
                      <Truck size={20} />
                    ) : item.iconName === "Headphones" ? (
                      <Headphones size={20} />
                    ) : (
                      <ShieldCheck size={20} />
                    )}
                  </div>

                  {item.badge && (
                    <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[10px] font-bold text-stone-700">
                      {item.badge}
                    </span>
                  )}
                </div>

                <h3 className="mt-4 text-base font-bold text-stone-900">
                  {item.title}
                </h3>

                <p className="mt-2 text-xs leading-relaxed text-stone-600 sm:text-sm">
                  {item.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Verified Policy Notices */}
      {(warrantyNotice || shippingNotice) && (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4">
          {warrantyNotice && (
            <div className="rounded-2xl border border-stone-200 bg-[#FAF7F2] p-5 text-xs text-stone-700 leading-relaxed">
              <strong className="block text-stone-900 font-bold mb-1">
                Manufacturer Warranty Assurance:
              </strong>
              {warrantyNotice}
            </div>
          )}

          {shippingNotice && (
            <div className="rounded-2xl border border-stone-200 bg-[#FAF7F2] p-5 text-xs text-stone-700 leading-relaxed">
              <strong className="block text-stone-900 font-bold mb-1">
                Shipping &amp; Transit Protection:
              </strong>
              {shippingNotice}
            </div>
          )}
        </div>
      )}

      {/* Frequently Asked Questions Accordion */}
      {activeFaqs.length > 0 && (
        <div className="mt-14 max-w-3xl mx-auto">
          <div className="text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-red-700">
              COMMONLY ASKED
            </span>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl">
              Frequently Asked Questions
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-stone-600">
              Clear answers regarding grain hardness, mesh selection, cleaning, and maintenance.
            </p>
          </div>

          <div className="mt-8 space-y-3">
            {activeFaqs.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={faq.id}
                  className="rounded-2xl border border-[#EAE3D8] bg-white overflow-hidden shadow-xs transition"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between p-4 sm:p-5 text-left font-bold text-xs sm:text-sm text-stone-900 hover:text-red-700 transition"
                  >
                    <span className="pr-4">{faq.question}</span>
                    <ChevronDown
                      size={18}
                      className={`shrink-0 text-stone-400 transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-red-700" : ""
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="px-5 pb-5 text-xs sm:text-sm text-stone-600 leading-relaxed border-t border-stone-100 pt-3 bg-[#FAF7F2]/40">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
