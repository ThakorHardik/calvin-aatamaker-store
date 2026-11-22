"use client";

import Image from "next/image";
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
  // Only display categories configured for homepage
  const activeCategories = categories.filter(
    (c) => c.show_on_homepage !== false
  );

  // If there are no published categories, handle gracefully without breaking
  if (activeCategories.length === 0) {
    return null;
  }

  const heading =
    typeof content?.headline === "string" && content.headline.trim().length > 0
      ? content.headline
      : "Our Categories";

  return (
    <section
      id="homepage-category-showcase"
      data-section="category_showcase"
      className="relative z-10 border-b border-[#EAE3D8] bg-[#FAF7F2] px-5 py-10 sm:py-14"
      aria-labelledby="categories-heading"
    >
      <div className="mx-auto max-w-6xl">
        {/* Section Header with Accent Lines */}
        <div className="mb-8 flex items-center justify-center gap-4 text-center">
          <span className="hidden h-px w-16 bg-[#D9D2C7] sm:block sm:w-24" />
          <h2
            id="categories-heading"
            className="font-display text-2xl font-bold tracking-tight text-[#141211] sm:text-3xl"
          >
            {heading}
          </h2>
          <span className="hidden h-px w-16 bg-[#D9D2C7] sm:block sm:w-24" />
        </div>

        {/* Categories Horizontal Pill Grid */}
        <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
          {activeCategories.map((category) => {
            return (
              <Link
                key={category.id}
                href={`/categories/${category.slug}`}
                className="group flex min-w-[240px] items-center justify-between gap-4 rounded-2xl border border-[#EAE3D8] bg-[#F7F3EB] px-5 py-3.5 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D9B88F] hover:bg-white hover:shadow-md sm:min-w-[280px]"
              >
                {/* Category Thumbnail */}
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-white p-1 border border-[#EAE3D8]/60 shadow-2xs">
                  <Image
                    src={category.image_url || "/images/compact-atta-chakki.jpeg"}
                    alt={category.name}
                    fill
                    sizes="48px"
                    className="object-contain p-1 transition-transform duration-300 group-hover:scale-110"
                  />
                </div>

                {/* Category Name & Count */}
                <div className="flex-1 text-left">
                  <h3 className="font-semibold text-sm text-[#141211] transition-colors group-hover:text-[#BD2031] sm:text-base">
                    {category.name}
                  </h3>
                  <span className="text-[11px] font-medium text-[#8A827D]">
                    {category.product_count === 1
                      ? "1 Model"
                      : `${category.product_count} Models`}
                  </span>
                </div>

                {/* Round Arrow Button */}
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-[#141211] shadow-2xs border border-[#EAE3D8] transition-all duration-200 group-hover:border-[#BD2031] group-hover:bg-[#BD2031] group-hover:text-white">
                  <ArrowRight size={14} />
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
