"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ProductCardGalleryImage } from "@/components/storefront/product-card-gallery-image";

export interface CategoryCollectionCategory {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
}

export interface CategoryCollectionProduct {
  id: string;
  name: string;
  slug: string;
  price: number;
  compare_at_price?: number | null;
  short_description?: string | null;
  image?: string | null;
  images?: string[];
  gallery_images?: string[];
  category_id?: string | null;
  is_customisable?: boolean;
}

export interface CategoryCollectionConfigItem {
  id: string;
  categoryId: string;
  heading: string;
  subtitle?: string;
  isEnabled: boolean;
  maxProducts: number;
}

interface HomepageCategoryCollectionsProps {
  categories: CategoryCollectionCategory[];
  products: CategoryCollectionProduct[];
  configs?: CategoryCollectionConfigItem[];
}

function formatINR(value: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

function CategoryRow({
  category,
  products,
  alternateBg,
}: {
  category: CategoryCollectionCategory;
  products: CategoryCollectionProduct[];
  alternateBg: boolean;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [hoveredProductId, setHoveredProductId] = useState<string | null>(null);

  const updateScrollState = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateScrollState();
    window.addEventListener("resize", updateScrollState);
    return () => window.removeEventListener("resize", updateScrollState);
  }, [updateScrollState, products.length]);

  const scrollByAmount = (dir: -1 | 1) => {
    scrollerRef.current?.scrollBy({ left: dir * 310, behavior: "smooth" });
  };

  return (
    <section
      className={`py-12 sm:py-16 px-4 sm:px-8 border-t border-[#EAE3D8] ${
        alternateBg ? "bg-white" : "bg-[#FAF7F2]"
      }`}
    >
      <div className="max-w-7xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-10">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#414D43] tracking-tight">
            {category.name}
          </h2>
          {category.description && (
            <p className="mt-2.5 text-xs sm:text-sm text-[#5E5854] leading-relaxed">
              {category.description}
            </p>
          )}
          <div className="mx-auto mt-3.5 h-0.5 w-14 rounded-full bg-[#B18D60]" />
        </div>

        <div className="flex items-center justify-end gap-2 mb-4">
          <button
            type="button"
            onClick={() => scrollByAmount(-1)}
            disabled={!canScrollLeft}
            aria-label={`Scroll ${category.name} left`}
            className="hidden md:inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#DED6CB] bg-white text-[#414D43] shadow-2xs transition-colors hover:border-[#B18D60] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B18D60] disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            onClick={() => scrollByAmount(1)}
            disabled={!canScrollRight}
            aria-label={`Scroll ${category.name} right`}
            className="hidden md:inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#DED6CB] bg-white text-[#414D43] shadow-2xs transition-colors hover:border-[#B18D60] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B18D60] disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <ChevronRight size={18} />
          </button>
        </div>

        <div
          ref={scrollerRef}
          onScroll={updateScrollState}
          className="flex gap-4 sm:gap-6 overflow-x-auto snap-x snap-mandatory pb-2 scrollbar-none"
        >
          {products.map((product) => {
            const images =
              Array.isArray(product.images) && product.images.length > 0
                ? product.images
                : Array.isArray(product.gallery_images) && product.gallery_images.length > 0
                ? product.gallery_images
                : [product.image || "/images/compact-atta-chakki.jpeg"];

            return (
              <Link
                key={product.id}
                href={`/products/${product.slug}`}
                onMouseEnter={() => setHoveredProductId(product.id)}
                onMouseLeave={() => setHoveredProductId((prev) => (prev === product.id ? null : prev))}
                className="group shrink-0 snap-start w-[72vw] max-w-[270px] sm:w-[260px] lg:w-[280px] rounded-2xl border border-[#EAE3D8] bg-white p-4 sm:p-5 shadow-2xs transition-all duration-300 hover:border-[#B18D60] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B18D60] flex flex-col justify-between"
              >
                <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-[#FAF8F5] mb-3.5">
                  <ProductCardGalleryImage
                    images={images}
                    alt={product.name}
                    isCardHovered={hoveredProductId === product.id}
                    className="p-2 transition-transform duration-500 group-hover:scale-105"
                  />
                </div>

                <div className="space-y-1.5">
                  <h3 className="font-display text-sm sm:text-base font-bold text-[#292B28] group-hover:text-[#414D43] line-clamp-1">
                    {product.name}
                  </h3>
                  {product.short_description && (
                    <p className="text-xs text-[#5E5854] line-clamp-2 leading-relaxed">
                      {product.short_description}
                    </p>
                  )}
                  <div className="pt-1.5 flex items-baseline gap-2">
                    <span className="text-base font-bold text-[#292B28]">
                      {formatINR(product.price)}
                    </span>
                    {product.compare_at_price && product.compare_at_price > product.price && (
                      <span className="text-xs text-[#8A827D] line-through">
                        {formatINR(product.compare_at_price)}
                      </span>
                    )}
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

export function HomepageCategoryCollections({
  categories,
  products,
  configs,
}: HomepageCategoryCollectionsProps) {
  const sections =
    Array.isArray(configs) && configs.length > 0
      ? configs
          .filter((cfg) => cfg.isEnabled)
          .map((cfg) => {
            const cat = categories.find((c) => c.id === cfg.categoryId);
            if (!cat) return null;
            const items = products
              .filter((p) => p.category_id === cat.id)
              .slice(0, Math.max(1, cfg.maxProducts || 8));
            if (items.length === 0) return null;
            return {
              key: cfg.id,
              category: {
                ...cat,
                name: cfg.heading || cat.name,
                description: cfg.subtitle ?? cat.description,
              },
              items,
            };
          })
          .filter((entry): entry is NonNullable<typeof entry> => entry !== null)
      : categories
          .map((cat) => ({
            key: cat.id,
            category: cat,
            items: products.filter((p) => p.category_id === cat.id),
          }))
          .filter((entry) => entry.items.length > 0);

  if (sections.length === 0) return null;

  return (
    <>
      {sections.map(({ key, category, items }, idx) => (
        <CategoryRow
          key={key}
          category={category}
          products={items}
          alternateBg={idx % 2 === 1}
        />
      ))}
    </>
  );
}
