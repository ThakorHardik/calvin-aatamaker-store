"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Sparkles, SlidersHorizontal } from "lucide-react";
import type { RealProduct } from "./homepage-product-collection";

interface ProductFinderProps {
  products: RealProduct[];
  content?: Record<string, unknown>;
}

type ChoiceItem = {
  id: string;
  label: string;
  sub: string;
  product_id?: string;
  isEnabled?: boolean;
  is_enabled?: boolean;
};

export default function HomepageProductFinder({
  products,
  content,
}: ProductFinderProps) {
  const badgeText =
    typeof content?.badgeText === "string" && content.badgeText.trim().length > 0
      ? content.badgeText
      : "Smart Product Selector";

  const headline =
    typeof content?.headline === "string" && content.headline.trim().length > 0
      ? content.headline
      : "Find Your Ideal Aatamaker";

  const subtitle =
    typeof content?.subtitle === "string" && content.subtitle.trim().length > 0
      ? content.subtitle
      : "Answer two quick questions to find the perfect machine for your household flour requirements.";

  const recommendationSummary =
    typeof content?.recommendation_summary === "string" &&
    content.recommendation_summary.trim().length > 0
      ? content.recommendation_summary
      : "Engineered with stone-grinding technology, vacuum auto-cleaning, and modular dimensions.";

  const q1Label =
    typeof content?.q1_label === "string" && content.q1_label.trim().length > 0
      ? content.q1_label
      : typeof content?.q1Label === "string" && content.q1Label.trim().length > 0
      ? content.q1Label
      : "1. Daily Household Requirement / Family Size";

  const defaultQ1Choices: ChoiceItem[] = [
    {
      id: "small",
      label: (content?.q1_c1_label as string) || "2 - 4 Members",
      sub: (content?.q1_c1_sub as string) || "1–2 kg / day",
      product_id: (content?.product_mapping_small as string) || "",
    },
    {
      id: "medium",
      label: (content?.q1_c2_label as string) || "4 - 8 Members",
      sub: (content?.q1_c2_sub as string) || "3–5 kg / day",
      product_id: (content?.product_mapping_medium as string) || "",
    },
    {
      id: "large",
      label: (content?.q1_c3_label as string) || "Joint Family",
      sub: (content?.q1_c3_sub as string) || "6+ kg / day",
      product_id: (content?.product_mapping_large as string) || "",
    },
  ];

  const rawQ1Choices = Array.isArray(content?.q1_choices) && content.q1_choices.length > 0
    ? (content.q1_choices as ChoiceItem[])
    : defaultQ1Choices;

  const q1Choices = rawQ1Choices.filter(
    (c) => c.isEnabled !== false && c.is_enabled !== false && Boolean(c?.label?.trim())
  );

  const q2Label =
    typeof content?.q2_label === "string" && content.q2_label.trim().length > 0
      ? content.q2_label
      : typeof content?.q2Label === "string" && content.q2Label.trim().length > 0
      ? content.q2Label
      : "2. Kitchen Priority & Placement";

  const defaultQ2Choices: ChoiceItem[] = [
    {
      id: "compact",
      label: (content?.q2_c1_label as string) || "Slim Profile",
      sub: (content?.q2_c1_sub as string) || "Modular fit",
      product_id: (content?.product_mapping_compact as string) || "",
    },
    {
      id: "custom",
      label: (content?.q2_c2_label as string) || "Bespoke Art",
      sub: (content?.q2_c2_sub as string) || "Custom front",
      product_id: (content?.product_mapping_custom as string) || "",
    },
    {
      id: "performance",
      label: (content?.q2_c3_label as string) || "High Speed",
      sub: (content?.q2_c3_sub as string) || "Multi-grain",
      product_id: (content?.product_mapping_performance as string) || "",
    },
  ];

  const rawQ2Choices = Array.isArray(content?.q2_choices) && content.q2_choices.length > 0
    ? (content.q2_choices as ChoiceItem[])
    : defaultQ2Choices;

  const q2Choices = rawQ2Choices.filter(
    (c) => c.isEnabled !== false && c.is_enabled !== false && Boolean(c?.label?.trim())
  );

  const [familySize, setFamilySize] = useState<string>(
    q1Choices[1]?.id || q1Choices[0]?.id || "medium"
  );
  const [priority, setPriority] = useState<string>(
    q2Choices[0]?.id || "compact"
  );

  // Dynamic Product Mapping based on Selected Choices
  const selectedQ2Choice = q2Choices.find((c) => c.id === priority);
  const selectedQ1Choice = q1Choices.find((c) => c.id === familySize);

  const mappingPriority = selectedQ2Choice?.product_id || (content?.[`product_mapping_${priority}`] as string) || "";
  const mappingFamily = selectedQ1Choice?.product_id || (content?.[`product_mapping_${familySize}`] as string) || "";
  const defaultRecommendedId = (content?.recommended_product_id as string) || "";

  const resolvedId = mappingPriority || mappingFamily || defaultRecommendedId;

  // Always resolve to an existing published product
  const matchedProduct =
    (resolvedId ? products.find((p) => p.id === resolvedId) : null) ||
    (products.length > 0 ? products[0] : null);

  return (
    <section
      id="product-finder"
      className="relative z-10 border-b border-[#EAE3D8] bg-white px-5 py-14 sm:py-20"
      aria-labelledby="finder-heading"
    >
      <div className="mx-auto max-w-6xl">
        <div className="text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#D9B88F] bg-[#FAF7F2] px-3.5 py-1 text-xs font-semibold text-[#8C6D46]">
            <SlidersHorizontal size={13} />
            <span>{badgeText}</span>
          </div>

          <h2
            id="finder-heading"
            className="mt-3 font-display text-2xl font-bold tracking-tight text-[#141211] sm:text-3xl"
          >
            {headline}
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-xs text-[#5E5854] sm:text-sm">
            {subtitle}
          </p>
        </div>

        {/* Finder Interactive Card */}
        <div className="mt-10 grid grid-cols-1 gap-8 rounded-3xl border border-[#EAE3D8] bg-[#FAF7F2] p-6 sm:p-10 lg:grid-cols-2 lg:items-center">
          {/* Left Column: Filter Options */}
          <div className="flex flex-col gap-6">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-[#BD2031]">
                {q1Label}
              </label>
              <div className={`mt-3 grid grid-cols-1 sm:grid-cols-${Math.min(q1Choices.length, 3)} gap-2 sm:gap-3`}>
                {q1Choices.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFamilySize(item.id)}
                    className={`flex flex-col items-center justify-center rounded-2xl border p-3 text-center transition-all ${
                      familySize === item.id
                        ? "border-[#BD2031] bg-white shadow-xs"
                        : "border-[#EAE3D8] bg-white/60 hover:bg-white"
                    }`}
                  >
                    <span className="text-xs font-bold text-[#141211]">
                      {item.label}
                    </span>
                    <span className="mt-0.5 text-[10px] text-[#8A827D]">
                      {item.sub}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-[#BD2031]">
                {q2Label}
              </label>
              <div className={`mt-3 grid grid-cols-1 sm:grid-cols-${Math.min(q2Choices.length, 3)} gap-2 sm:gap-3`}>
                {q2Choices.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPriority(item.id)}
                    className={`flex flex-col items-center justify-center rounded-2xl border p-3 text-center transition-all ${
                      priority === item.id
                        ? "border-[#BD2031] bg-white shadow-xs"
                        : "border-[#EAE3D8] bg-white/60 hover:bg-white"
                    }`}
                  >
                    <span className="text-xs font-bold text-[#141211]">
                      {item.label}
                    </span>
                    <span className="mt-0.5 text-[10px] text-[#8A827D]">
                      {item.sub}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-white p-4 border border-[#EAE3D8] text-xs text-[#5E5854]">
              <span className="font-bold text-[#141211]">Recommendation summary: </span>
              {recommendationSummary}
            </div>
          </div>

          {/* Right Column: Recommended Machine Showcase */}
          <div className="flex flex-col items-center justify-between rounded-2xl border border-[#EAE3D8] bg-white p-6 shadow-sm text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#BD2031] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
              <Sparkles size={12} />
              <span>Recommended Match</span>
            </span>

            <div className="relative my-4 aspect-square w-48 sm:w-56 overflow-hidden rounded-xl bg-[#FAF8F5]">
              <Image
                src={matchedProduct?.image || "/images/compact-atta-chakki.jpeg"}
                alt={matchedProduct?.name || "CALVIN Recommended Aatamaker"}
                fill
                sizes="224px"
                className="object-contain p-4"
              />
            </div>

            <h3 className="font-display text-base font-bold text-[#141211]">
              {matchedProduct?.name || "Compact Domestic Aatamaker"}
            </h3>

            <p className="mt-1 text-xs text-[#5E5854] line-clamp-2">
              {matchedProduct?.short_description ||
                "Space-saving stone-ground domestic flour mill for healthy kitchen living."}
            </p>

            <div className="mt-4 flex items-center justify-center gap-3">
              <Link
                href={matchedProduct ? `/products/${matchedProduct.slug}` : "/products"}
                className="inline-flex items-center gap-2 rounded-full bg-[#BD2031] px-5 py-2.5 text-xs font-bold text-white shadow-2xs hover:bg-[#991B2B]"
              >
                <span>View Specifications</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
