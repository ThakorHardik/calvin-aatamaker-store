"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";

export type ExploreModelProduct = {
  id: string;
  name: string;
  slug: string;
  price: number;
  short_description?: string | null;
  image?: string | null;
  category_id?: string | null;
  category_name?: string | null;
};

export type ExploreModelsConfig = {
  enabled?: boolean;
  heading?: string;
  description?: string;
  enabledCategorySlugs?: string[];
  categoryOrder?: string[];
  excludedProductIds?: string[];
  productOrder?: string[];
};

const DEFAULT_FLOUR_MILL_CATEGORY_KEYWORDS = [
  "regular flour mill",
  "vacuum flour mill",
  "vaccume flour mill",
  "ai automated flour mill",
  "flour-mill",
  "vaccume-flour-mill",
];

function formatINR(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function HomepageExploreModels({
  products,
  config,
}: {
  products: ExploreModelProduct[];
  config?: ExploreModelsConfig | null;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const dragState = useRef<{ isDown: boolean; startX: number; scrollLeft: number }>({
    isDown: false,
    startX: 0,
    scrollLeft: 0,
  });
  const scrollRaf = useRef<number | null>(null);

  const isEnabled = config?.enabled !== false;
  const heading = config?.heading?.trim() || "EXPLORE OUR MODELS";
  const description =
    config?.description?.trim() || "Discover the perfect flour mill for your home.";

  const orderedProducts = useMemo(() => {
    const enabledSet =
      Array.isArray(config?.enabledCategorySlugs) && config.enabledCategorySlugs.length > 0
        ? new Set(config.enabledCategorySlugs.map((s) => s.toLowerCase()))
        : null;

    const excludedSet = new Set(
      Array.isArray(config?.excludedProductIds) ? config.excludedProductIds : []
    );

    const eligible = products.filter((p) => {
      if (excludedSet.has(p.id)) return false;
      const catName = (p.category_name || "").toLowerCase();
      if (enabledSet) {
        return Array.from(enabledSet).some((key) =>
          catName.includes(key.replace(/-/g, " ")) ||
          catName.includes(key.replace("vaccume", "vacuum")) ||
          catName.includes(key)
        );
      }
      return DEFAULT_FLOUR_MILL_CATEGORY_KEYWORDS.some((kw) => catName.includes(kw));
    });

    const pool = eligible.length > 0 ? eligible : products;

    const byId = new Map<string, ExploreModelProduct>();
    for (const p of pool) {
      if (!byId.has(p.id)) byId.set(p.id, p);
    }

    const customOrder = Array.isArray(config?.productOrder) ? config.productOrder : [];
    if (customOrder.length === 0) {
      return Array.from(byId.values());
    }

    const result: ExploreModelProduct[] = [];
    const seen = new Set<string>();
    for (const id of customOrder) {
      const item = byId.get(id);
      if (item && !seen.has(id)) {
        result.push(item);
        seen.add(id);
      }
    }
    for (const item of byId.values()) {
      if (!seen.has(item.id)) {
        result.push(item);
        seen.add(item.id);
      }
    }
    return result;
  }, [products, config]);

  const scrollToIndex = useCallback(
    (index: number) => {
      const track = trackRef.current;
      if (!track || orderedProducts.length === 0) return;
      const clamped = Math.max(0, Math.min(index, orderedProducts.length - 1));
      const slide = track.querySelector<HTMLElement>(`[data-slide-index="${clamped}"]`);
      if (!slide) return;
      const targetLeft = slide.offsetLeft - (track.clientWidth - slide.clientWidth) / 2;
      track.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
      setActiveIndex(clamped);
    },
    [orderedProducts.length]
  );

  const handleScroll = useCallback(() => {
    if (scrollRaf.current !== null) return;
    scrollRaf.current = window.requestAnimationFrame(() => {
      scrollRaf.current = null;
      const track = trackRef.current;
      if (!track) return;
      const center = track.scrollLeft + track.clientWidth / 2;
      const slides = track.querySelectorAll<HTMLElement>("[data-slide-index]");
      let closestIdx = 0;
      let minDist = Infinity;
      slides.forEach((slide) => {
        const slideCenter = slide.offsetLeft + slide.clientWidth / 2;
        const dist = Math.abs(center - slideCenter);
        if (dist < minDist) {
          minDist = dist;
          closestIdx = Number(slide.dataset.slideIndex || 0);
        }
      });
      setActiveIndex(closestIdx);
    });
  }, []);

  useEffect(() => {
    return () => {
      if (scrollRaf.current !== null) {
        window.cancelAnimationFrame(scrollRaf.current);
      }
    };
  }, []);

  if (!isEnabled || orderedProducts.length === 0) {
    return null;
  }

  const safeIndex = activeIndex >= orderedProducts.length ? 0 : activeIndex;

  const goPrev = () => {
    const prev = (safeIndex - 1 + orderedProducts.length) % orderedProducts.length;
    scrollToIndex(prev);
  };

  const goNext = () => {
    const next = (safeIndex + 1) % orderedProducts.length;
    scrollToIndex(next);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      goPrev();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      goNext();
    }
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const track = trackRef.current;
    if (!track) return;
    dragState.current = {
      isDown: true,
      startX: e.pageX - track.offsetLeft,
      scrollLeft: track.scrollLeft,
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const track = trackRef.current;
    if (!track || !dragState.current.isDown) return;
    e.preventDefault();
    const x = e.pageX - track.offsetLeft;
    const walk = (x - dragState.current.startX) * 1.2;
    track.scrollLeft = dragState.current.scrollLeft - walk;
  };

  const stopDrag = () => {
    dragState.current.isDown = false;
  };

  return (
    <section
      id="explore-our-models"
      aria-label={heading}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className="bg-[#FAF8F4] py-14 sm:py-20 border-t border-[#ECE7DF] overflow-x-hidden focus:outline-none"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8 sm:mb-12">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8E6F4E]">
              CALVIN COLLECTION
            </p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-semibold tracking-tight text-[#1E2420]">
              {heading}
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-[#5A625C] leading-relaxed">
              {description}
            </p>
          </div>

          {orderedProducts.length > 1 && (
            <div className="flex items-center gap-3 self-start sm:self-end">
              <span className="text-xs font-medium tracking-wider text-[#6D746F] tabular-nums">
                {String(safeIndex + 1).padStart(2, "0")} /{" "}
                {String(orderedProducts.length).padStart(2, "0")}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous model"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#DCD5CA] bg-white text-[#1E2420] shadow-sm transition hover:border-[#1E2420] hover:bg-[#1E2420] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1E2420]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next model"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#DCD5CA] bg-white text-[#1E2420] shadow-sm transition hover:border-[#1E2420] hover:bg-[#1E2420] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1E2420]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Horizontal Carousel Track */}
      <div
        ref={trackRef}
        onScroll={handleScroll}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={stopDrag}
        onMouseLeave={stopDrag}
        role="region"
        aria-roledescription="carousel"
        aria-label="Flour mill models"
        className="flex gap-4 sm:gap-6 lg:gap-8 overflow-x-auto snap-x snap-mandatory scroll-smooth px-4 sm:px-8 lg:px-[10%] pb-4 cursor-grab active:cursor-grabbing [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
      >
        {orderedProducts.map((item, idx) => {
          const isActive = idx === safeIndex;
          return (
            <article
              key={item.id}
              data-slide-index={idx}
              aria-hidden={!isActive}
              className={`snap-center shrink-0 w-[86%] sm:w-[82%] lg:w-[78%] max-w-[1040px] rounded-2xl border border-[#E5E0D8] bg-white shadow-[0_14px_40px_rgba(30,36,32,0.06)] overflow-hidden transition-opacity duration-300 ${
                isActive ? "opacity-100" : "opacity-75 hover:opacity-95"
              }`}
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                {/* Large Product Image */}
                <div className="lg:col-span-7 bg-[#F5F2EB] flex items-center justify-center p-6 sm:p-10 lg:p-12 min-h-[240px] sm:min-h-[320px] lg:min-h-[420px]">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.name}
                      draggable={false}
                      className="max-h-[240px] sm:max-h-[300px] lg:max-h-[360px] w-auto object-contain select-none transition-transform duration-500"
                    />
                  ) : (
                    <div className="flex h-48 w-48 items-center justify-center rounded-2xl border border-dashed border-[#D6CFC3] text-xs text-[#7D847E]">
                      Product Image
                    </div>
                  )}
                </div>

                {/* Model Information */}
                <div className="lg:col-span-5 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
                  <div>
                    {item.category_name && (
                      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8E6F4E]">
                        {item.category_name}
                      </p>
                    )}

                    <h3 className="mt-2.5 text-2xl sm:text-3xl font-semibold tracking-tight text-[#1E2420]">
                      {item.name}
                    </h3>

                    {item.short_description && (
                      <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#5A625C] line-clamp-3">
                        {item.short_description}
                      </p>
                    )}

                    <p className="mt-5 text-xl sm:text-2xl font-semibold text-[#1E2420] tabular-nums">
                      {formatINR(item.price)}
                    </p>
                  </div>

                  <div className="pt-2">
                    <Link
                      href={`/products/${item.slug}`}
                      className="inline-flex items-center justify-center gap-2 rounded-full bg-[#1E2420] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#323A35] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1E2420]"
                    >
                      View Details
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Pagination Dots */}
      {orderedProducts.length > 1 && (
        <div
          className="mt-6 flex items-center justify-center gap-2 px-4"
          role="tablist"
          aria-label="Select model slide"
        >
          {orderedProducts.map((item, idx) => {
            const active = idx === safeIndex;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`View ${item.name}`}
                onClick={() => scrollToIndex(idx)}
                className={`h-2 rounded-full transition-all ${
                  active
                    ? "w-7 bg-[#1E2420]"
                    : "w-2 bg-[#CFC8BC] hover:bg-[#9E9689]"
                }`}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
