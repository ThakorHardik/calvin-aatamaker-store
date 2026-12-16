"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, Star, XCircle } from "lucide-react";
import type { ProductStudioConfig } from "@/types/product-studio";
import { getNormalizedWarrantyCoverage } from "@/components/admin/warranty-coverage-editor";
import { ProductIncludedAccessories } from "@/components/product/product-included-accessories";
import { ProductSpecificationsTable } from "@/components/product/product-specifications-table";
import { ProductConfidenceFaq } from "@/components/product/product-confidence-faq";
import { ProductEngineeringHighlights } from "@/components/product/product-engineering-highlights";
import { ProductGrainCapabilities } from "@/components/product/product-grain-capabilities";

type ProductDetailTabsProps = {
  product: {
    id: string;
    name: string;
    slug: string;
    sku?: string | null;
    description: string;
    short_description?: string | null;
    dimensions_cm?: Record<string, string | number | null> | null;
    weight_kg?: number | null;
    is_customisable?: boolean;
  };
  selectedVariantSku?: string | null;
  config: ProductStudioConfig;
};

type TabKey =
  | "description"
  | "specifications"
  | "box"
  | "warranty"
  | "faqs"
  | "reviews";

const TABS: Array<{ id: TabKey; label: string }> = [
  { id: "description", label: "DESCRIPTION" },
  { id: "specifications", label: "TECHNICAL SPECIFICATIONS" },
  { id: "box", label: "IN THE BOX" },
  { id: "warranty", label: "WARRANTY & SERVICE" },
  { id: "faqs", label: "FAQs" },
  { id: "reviews", label: "CUSTOMER REVIEWS" },
];

export function ProductDetailTabs({ product, selectedVariantSku, config }: ProductDetailTabsProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("description");
  const tabRefs = useRef<Partial<Record<TabKey, HTMLButtonElement | null>>>({});

  const isNatureLuxe = product.slug === "nature-luxe-b887da";

  const handleSelectTab = (tabId: TabKey) => {
    setActiveTab(tabId);
    const btn = tabRefs.current[tabId];
    if (btn) {
      btn.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    const hash = window.location.hash.replace("#", "") as TabKey;
    if (TABS.some((t) => t.id === hash)) {
      setActiveTab(hash);
    }
  }, []);

  const coverage = useMemo(
    () => getNormalizedWarrantyCoverage(config.warrantyCoverage),
    [config.warrantyCoverage]
  );

  return (
    <section
      id="product-details-tabs"
      className="mt-14 pt-8 border-t border-[#E8E2D9] min-w-0 w-full"
      aria-label="Product Information Tabs"
    >
      {/* Centered Single-Row Navigation Bar */}
      <div className="min-w-0 w-full border-b border-[#E8E2D9] bg-white/95">
        <div
          role="tablist"
          aria-label="Product details"
          className="flex items-center justify-start lg:justify-center gap-6 sm:gap-8 overflow-x-auto no-scrollbar px-1"
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[tab.id] = el;
                }}
                type="button"
                role="tab"
                id={`tab-${tab.id}`}
                aria-selected={isActive}
                aria-controls={`panel-${tab.id}`}
                onClick={() => handleSelectTab(tab.id)}
                className={`relative shrink-0 whitespace-nowrap py-3.5 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.14em] transition-colors focus:outline-hidden ${
                  isActive
                    ? "text-[#C82026]"
                    : "text-[#242424]/70 hover:text-[#242424]"
                }`}
              >
                {tab.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#C82026]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content Area */}
      <div
        role="tabpanel"
        id={`panel-${activeTab}`}
        aria-labelledby={`tab-${activeTab}`}
        className="pt-8 sm:pt-10"
      >
        {activeTab === "description" && (() => {
          const studioDesc = config.descriptionContent;
          const hasStudioDesc = Boolean(
            studioDesc?.title?.trim() || studioDesc?.introduction?.trim()
          );
          const activeSubsections = (studioDesc?.subsections ?? [])
            .filter((s) => s.isEnabled && (s.heading.trim() || s.body.trim()))
            .sort((a, b) => a.sortOrder - b.sortOrder);

          const hasHighlights =
            config.sections.highlights.isEnabled &&
            config.highlights.some((h) => h.isActive);
          const hasCapabilities =
            config.sections.capabilities.isEnabled &&
            config.capabilities.some((c) => c.isActive);

          return (
            <div className="max-w-4xl mx-auto space-y-10">
              {hasStudioDesc ? (
                <div className="space-y-6">
                  <div className="space-y-2">
                    {studioDesc?.title?.trim() && (
                      <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#242424]">
                        {studioDesc.title}
                      </h2>
                    )}
                    {studioDesc?.introduction?.trim() && (
                      <p className="text-sm sm:text-base text-[#5E5854] leading-relaxed whitespace-pre-line">
                        {studioDesc.introduction}
                      </p>
                    )}
                  </div>

                  {activeSubsections.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-[#E8E2D9]">
                      {activeSubsections.map((sub) => (
                        <div key={sub.id} className="space-y-1.5">
                          <h3 className="font-display text-base font-bold text-[#242424]">
                            {sub.heading}
                          </h3>
                          <p className="text-sm text-[#5E5854] leading-relaxed">
                            {sub.body}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : product.description?.trim() ? (
                <div className="space-y-3">
                  <h2 className="font-display text-2xl font-bold text-[#242424]">
                    {product.name}
                  </h2>
                  <p className="text-sm sm:text-base text-[#5E5854] leading-relaxed whitespace-pre-line">
                    {product.description}
                  </p>
                </div>
              ) : product.short_description?.trim() ? (
                <div className="space-y-3">
                  <h2 className="font-display text-2xl font-bold text-[#242424]">
                    {product.name}
                  </h2>
                  <p className="text-sm sm:text-base text-[#5E5854] leading-relaxed whitespace-pre-line">
                    {product.short_description}
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-[#E8E2D9] bg-[#FBF8F4] px-5 py-6 text-sm text-[#77716B]">
                  Product description is being updated.
                </div>
              )}

              {hasHighlights && (
                <ProductEngineeringHighlights
                  title={config.sections.highlights.title}
                  subtitle={config.sections.highlights.subtitle}
                  highlights={config.highlights}
                />
              )}

              {hasCapabilities && (
                <ProductGrainCapabilities
                  title={config.sections.capabilities.title}
                  subtitle={config.sections.capabilities.subtitle}
                  capabilities={config.capabilities}
                />
              )}
            </div>
          );
        })()}

        {activeTab === "specifications" && (
          <ProductSpecificationsTable
            title={config.sections.specifications.title}
            subtitle={config.sections.specifications.subtitle}
            dimensions={(product.dimensions_cm ?? undefined) as { height?: string | null; width?: string | null; depth?: string | null } | undefined}
            weightKg={product.weight_kg ?? null}
            sku={selectedVariantSku ?? product.sku ?? null}
            customSpecs={config.customSpecs}
          />
        )}

        {activeTab === "box" && (
          <div className="max-w-4xl mx-auto">
            <ProductIncludedAccessories
              title={config.sections.accessories.title}
              subtitle={config.sections.accessories.subtitle}
              accessories={config.accessories}
            />
          </div>
        )}

        {activeTab === "warranty" && (() => {
          const covered = coverage.coveredItems
            .filter((item) => item.isEnabled && item.name.trim())
            .sort((a, b) => a.sortOrder - b.sortOrder);
          const excluded = coverage.excludedItems
            .filter((item) => item.isEnabled && item.name.trim())
            .sort((a, b) => a.sortOrder - b.sortOrder);
          const notes = coverage.additionalNotes
            .filter((note) => note.isEnabled && note.text.trim())
            .sort((a, b) => a.sortOrder - b.sortOrder);

          return (
            <div className="max-w-4xl mx-auto space-y-6">
              <h2 className="text-center font-display text-2xl font-bold text-[#242424]">
                WARRANTY &amp; SERVICE
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                {/* What's Covered */}
                <div className="rounded-2xl border border-[#D1EEDB] bg-[#F2FBF5] p-5 sm:p-6">
                  <h3 className="text-base font-bold text-[#14532D] mb-4">
                    What&apos;s covered
                  </h3>
                  <ul className="space-y-3">
                    {covered.map((item) => (
                      <li key={item.id} className="flex items-start gap-2.5 text-sm text-[#242424]">
                        <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[#15803D]" />
                        <div>
                          <span className="font-semibold">{item.name}</span>
                          {item.duration && (
                            <span className="text-[#5E5854]"> — {item.duration}</span>
                          )}
                          {item.description && (
                            <p className="text-xs text-[#77716B] mt-0.5">{item.description}</p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* What's Not Covered */}
                <div className="rounded-2xl border border-[#F6D5D7] bg-[#FDF3F3] p-5 sm:p-6">
                  <h3 className="text-base font-bold text-[#991B1B] mb-4">
                    Not covered
                  </h3>
                  <ul className="space-y-3">
                    {excluded.map((item) => (
                      <li key={item.id} className="flex items-start gap-2.5 text-sm text-[#242424]">
                        <XCircle size={18} className="mt-0.5 shrink-0 text-[#C82026]" />
                        <div>
                          <span className="font-medium">{item.name}</span>
                          {item.explanation && (
                            <p className="text-xs text-[#77716B] mt-0.5">{item.explanation}</p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Please Note — Centered below both coverage panels */}
              {notes.length > 0 && (
                <div className="rounded-xl border border-[#E8E2D9] border-l-4 border-l-[#C82026] bg-[#FBF8F4] p-5 sm:p-6">
                  <h4 className="text-sm font-bold uppercase tracking-wider text-[#242424] mb-3">
                    PLEASE NOTE
                  </h4>
                  <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-[#5E5854] leading-relaxed">
                    {notes.map((note) => (
                      <li key={note.id}>{note.text}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="text-center text-xs sm:text-sm text-[#5E5854]">
                Need service? Register through our{" "}
                <a
                  href={coverage.serviceRequestUrl || "https://forms.gle/Kcp5rPxwfji44SWNA"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-[#C82026] hover:underline"
                >
                  Service Request form
                </a>
                .{" "}
                {coverage.proofOfPurchaseRequired !== false &&
                  "The purchase invoice is required as proof of purchase for any service."}
              </div>
            </div>
          );
        })()}

        {activeTab === "faqs" && (
          <div className="max-w-4xl mx-auto">
            <ProductConfidenceFaq
              confidenceItems={[]}
              faqs={config.faqs}
            />
          </div>
        )}

        {activeTab === "reviews" && (
          <div className="max-w-2xl mx-auto rounded-2xl border border-[#EAE3D8] bg-[#FBF8F4] p-6 sm:p-8 text-center space-y-2">
            <Star size={24} className="mx-auto text-[#B18D60]" />
            <h3 className="font-display text-lg font-bold text-[#242424]">
              Customer Reviews
            </h3>
            <p className="text-xs sm:text-sm text-[#5E5854]">
              No customer reviews have been published for this model yet.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
