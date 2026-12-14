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
      className="relative z-10 border-b border-[#EAE3D8] bg-[#FAF8F4] px-4 sm:px-6 lg:px-8 py-12 sm:py-16"
      aria-labelledby="categories-heading"
    >
      <div className="mx-auto max-w-7xl">
        {/* Section Header */}
        <div className="mb-8 sm:mb-10 text-center max-w-2xl mx-auto">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#C82026]">
            OUR COLLECTIONS
          </p>
          <h2
            id="categories-heading"
            className="mt-2 text-2xl sm:text-4xl font-semibold tracking-tight text-[#1E2420]"
          >
            {heading}
          </h2>
          <p className="mt-2.5 text-sm sm:text-base text-[#5A625C] leading-relaxed">
            {description}
          </p>
        </div>

        {/* Responsive Category Cards Grid */}
        <div className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
          {activeCategories.map((category) => {
            const countLabel =
              category.product_count > 0
                ? `${category.product_count} ${
                    category.product_count === 1 ? "model" : "models"
                  }`
                : "Explore collection";

            return (
              <Link
                key={category.id}
                href={`/categories/${category.slug}`}
                className="group flex flex-col rounded-2xl border border-[#E5E0D8] bg-white overflow-hidden shadow-[0_2px_8px_rgba(20,18,17,0.03)] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#C82026]/40 hover:shadow-[0_12px_28px_rgba(20,18,17,0.07)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C82026]"
              >
                {/* Category Image */}
                <div className="aspect-[4/3] w-full bg-[#FAF8F4] p-4 sm:p-6 flex items-center justify-center overflow-hidden border-b border-[#F3EFE7]">
                  {category.image_url ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={category.image_url}
                      alt={category.name}
                      className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                  ) : (
                    <span className="text-xs font-bold tracking-widest text-[#8E6F4E]">
                      CALVIN
                    </span>
                  )}
                </div>

                {/* Category Name & Count */}
                <div className="flex flex-1 items-center justify-between gap-3 p-4 sm:p-5">
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-semibold text-[#1E2420] group-hover:text-[#C82026] transition-colors leading-snug">
                      {category.name}
                    </h3>
                    <p className="mt-1 text-xs text-[#6D746F]">{countLabel}</p>
                  </div>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#E5E0D8] bg-[#FAF8F4] text-[#1E2420] transition-all group-hover:border-[#C82026] group-hover:bg-[#C82026] group-hover:text-white">
                    <ArrowRight size={14} />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
