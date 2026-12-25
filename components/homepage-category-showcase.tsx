"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

export type CategoryWithCount = {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  image_path?: string | null;
  sort_order: number;
  product_count: number;
  image_url: string;
  show_on_homepage?: boolean;
};

interface HomepageCategoryShowcaseProps {
  categories: CategoryWithCount[];
  content?: Record<string, unknown>;
}

export default function HomepageCategoryShowcase({
  categories,
  content,
}: HomepageCategoryShowcaseProps) {
  const activeCategories = categories.filter(
    (c) => c.show_on_homepage !== false
  );

  if (activeCategories.length === 0) {
    return null;
  }

  const heading =
    typeof content?.headline === "string" && content.headline.trim().length > 0
      ? content.headline
      : "Our Categories";

  const description =
    typeof content?.description === "string" && content.description.trim().length > 0
      ? content.description
      : "Explore our range of flour mills and accessories.";

  return (
    <section
      id="homepage-category-showcase"
      data-section="category_showcase"
      className="relative z-10 border-b border-[#EAE3D8] bg-[#FAF8F4] px-4 sm:px-6 lg:px-8 py-14 sm:py-20"
      aria-labelledby="categories-heading"
    >
      <div className="mx-auto max-w-7xl">
        {/* Section Header */}
        <div className="mb-10 sm:mb-14 text-center max-w-2xl mx-auto">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#C82026]">
            OUR COLLECTIONS
          </p>
          <h2
            id="categories-heading"
            className="mt-2.5 text-2xl sm:text-4xl font-semibold tracking-tight text-[#1E2420]"
          >
            {heading}
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#5A625C] leading-relaxed">
            {description}
          </p>
        </div>

        {/* Centered Two-Column Category Grid */}
        <div className="mx-auto max-w-4xl grid grid-cols-1 min-[360px]:grid-cols-2 gap-3 sm:gap-8 items-stretch">
          {activeCategories.map((category) => {
            const countLabel =
              category.product_count > 0
                ? `${category.product_count} ${
                    category.product_count === 1 ? "Model" : "Models"
                  }`
                : "Explore Collection";

            return (
              <Link
                key={category.id}
                href={`/categories/${category.slug}`}
                className="group min-w-0 flex h-full flex-col overflow-hidden rounded-xl border border-[#EAE3D8] bg-white shadow-xs transition-all duration-300 hover:border-[#B18D60]/70 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C82026]"
              >
                {/* Category Artwork */}
                <div className="relative flex h-44 min-[360px]:h-48 sm:h-64 md:h-72 w-full items-center justify-center bg-[#FAF8F4] p-3 sm:p-5 overflow-hidden border-b border-[#EAE3D8]/70">
                  {category.image_url ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={category.image_url}
                      alt={category.name}
                      className="h-full w-full max-h-full max-w-full object-contain object-center transition-transform duration-300 ease-out"
                      loading="lazy"
                    />
                  ) : (
                    <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8E6F4E]">
                      CALVIN
                    </span>
                  )}
                </div>

                {/* Category Name, Count & Minimal Arrow */}
                <div className="flex flex-1 flex-col items-center justify-center p-4 sm:p-6 text-center">
                  <h3 className="text-sm sm:text-lg font-semibold text-[#1E2420] group-hover:text-[#C82026] transition-colors leading-snug">
                    {category.name}
                  </h3>
                  <div className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#6D746F] group-hover:text-[#C82026] transition-colors">
                    <span>{countLabel}</span>
                    <ArrowRight
                      size={13}
                      className="transition-transform duration-300 group-hover:translate-x-1"
                    />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
